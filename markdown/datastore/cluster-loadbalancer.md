---
title: 集群负载均衡器
---


本节介绍如何在高可用性（HA）K3s集群的服务器节点前安装外部负载均衡器。这里提供了两个示例：Nginx和HAProxy。

:::tip
请勿将外部负载均衡器与内嵌的ServiceLB混淆。ServiceLB是一个内嵌控制器，允许在不部署第三方负载均衡器控制器的情况下使用Kubernetes LoadBalancer服务。有关详细信息，请参阅[服务负载均衡器](../networking/networking-services.md#service-load-balancer)。 

外部负载均衡器可用于提供节点注册所需的固定注册地址，或供外部访问Kubernetes API服务器。要暴露LoadBalancer服务，可以将外部负载均衡器与ServiceLB配合使用，或用其替代ServiceLB，但在大多数情况下，MetalLB或Kube-VIP等替代性负载均衡器控制器是更好的选择。
:::

## 前提条件

本示例中的所有节点均运行Ubuntu 20.04。

在这两个示例中，均假定已在3个节点上安装了[使用嵌入式etcd的高可用K3s集群](../datastore/ha-embedded.md)。

每个k3s服务器均采用以下配置：
```yaml
# /etc/rancher/k3s/config.yaml
token: lb-cluster-gd
tls-san: 10.10.10.100
```

各节点的主机名和IP如下： 
* server-1: `10.10.10.50`
* server-2: `10.10.10.51`
* server-3: `10.10.10.52`


另外两个用于负载均衡的节点配置了以下主机名和IP：
* lb-1: `10.10.10.98`
* lb-2: `10.10.10.99`

另外还有三个节点，其主机名和IP如下：
* agent-1: `10.10.10.101`
* agent-2: `10.10.10.102`
* agent-3: `10.10.10.103`

## 设置负载均衡器
<Tabs queryString="ext-load-balancer">
<TabItem value="HAProxy" default>

[HAProxy](http://www.haproxy.org/)是一种提供TCP负载均衡器的开源方案。它还支持负载均衡器本身的高可用性，确保各个层面都具备冗余能力。有关详细信息，请参阅[HAProxy文档](http://docs.haproxy.org/2.8/intro.html)。

此外，我们将使用KeepAlived生成一个用于访问集群的虚拟IP（VIP）。有关详细信息，请参阅[KeepAlived文档](https://www.keepalived.org/documentation/)。



1) 安装HAProxy和KeepAlived：

```bash
sudo apt-get install haproxy keepalived
```

2) 在lb-1和lb-2上，将以下内容添加到`/etc/haproxy/haproxy.cfg`：

```
frontend k3s-frontend
    bind *:6443
    mode tcp
    option tcplog
    default_backend k3s-backend

backend k3s-backend
    mode tcp
    option tcp-check
    balance roundrobin
    default-server inter 10s downinter 5s
    server server-1 10.10.10.50:6443 check
    server server-2 10.10.10.51:6443 check
    server server-3 10.10.10.52:6443 check
```
3) 在lb-1和lb-2上，将以下内容添加到`/etc/keepalived/keepalived.conf`：

```
global_defs {
  enable_script_security
  script_user root
}

vrrp_script chk_haproxy {
    script 'killall -0 haproxy' # faster than pidof
    interval 2
}

vrrp_instance haproxy-vip {
    interface eth1
    state <STATE> # MASTER on lb-1, BACKUP on lb-2
    priority <PRIORITY> # 200 on lb-1, 100 on lb-2

    virtual_router_id 51

    virtual_ipaddress {
        10.10.10.100/24
    }

    track_script {
        chk_haproxy
    }
}
```

4) 在lb-1和lb-2上重启HAProxy和KeepAlived：

```bash
systemctl restart haproxy
systemctl restart keepalived
```

5) 在agent-1、agent-2和agent-3上，运行以下命令安装k3s并加入集群：

```bash
curl -sfL https://get.k3s.io | K3S_TOKEN=lb-cluster-gd sh -s - agent --server https://10.10.10.100:6443
```

现在，你可以在服务器节点上使用`kubectl`与集群交互。
```bash
root@server-1 $ k3s kubectl get nodes -A
NAME       STATUS   ROLES                       AGE     VERSION
agent-1    Ready    <none>                      32s     v1.27.3+k3s1
agent-2    Ready    <none>                      20s     v1.27.3+k3s1
agent-3    Ready    <none>                      9s      v1.27.3+k3s1
server-1   Ready    control-plane,etcd,master   4m22s   v1.27.3+k3s1
server-2   Ready    control-plane,etcd,master   3m58s   v1.27.3+k3s1
server-3   Ready    control-plane,etcd,master   3m12s   v1.27.3+k3s1
```

</TabItem>

<TabItem value="Nginx">

## Nginx负载均衡器

:::danger
Nginx本身不支持高可用性（HA）配置。如果要搭建高可用集群，在K3s前仅部署一个负载均衡器将重新引入单点故障。
:::

[Nginx开源版](http://nginx.org/)提供了TCP负载均衡器。有关详细信息，请参阅[将nginx用作HTTP负载均衡器](https://nginx.org/en/docs/http/load_balancing.html)。

1) 在lb-1上创建一个`nginx.conf`文件，内容如下：

```
events {}

stream {
  upstream k3s_servers {
    server 10.10.10.50:6443;
    server 10.10.10.51:6443;
    server 10.10.10.52:6443;
  }

  server {
    listen 6443;
    proxy_pass k3s_servers;
  }
}
```

2) 在lb-1上运行Nginx负载均衡器：

使用docker：

```bash
docker run -d --restart unless-stopped \
    -v ${PWD}/nginx.conf:/etc/nginx/nginx.conf \
    -p 6443:6443 \
    nginx:stable
```

或者[安装nginx](https://docs.nginx.com/nginx/admin-guide/installing-nginx/installing-nginx-open-source/)，然后运行：

```bash
cp nginx.conf /etc/nginx/nginx.conf
systemctl start nginx
```

3) 在agent-1、agent-2和agent-3上，运行以下命令安装k3s并加入集群：

```bash
curl -sfL https://get.k3s.io | K3S_TOKEN=lb-cluster-gd sh -s - agent --server https://10.10.10.98:6443
```

现在，你可以在服务器节点上使用`kubectl`与集群交互。
```bash
root@server1 $ k3s kubectl get nodes -A
NAME       STATUS   ROLES                       AGE     VERSION
agent-1    Ready    <none>                      30s     v1.27.3+k3s1
agent-2    Ready    <none>                      22s     v1.27.3+k3s1
agent-3    Ready    <none>                      13s     v1.27.3+k3s1
server-1   Ready    control-plane,etcd,master   4m49s   v1.27.3+k3s1
server-2   Ready    control-plane,etcd,master   3m58s   v1.27.3+k3s1
server-3   Ready    control-plane,etcd,master   3m16s   v1.27.3+k3s1
```
</TabItem>
<TabItem value="Kube-VIP">

## Kube-VIP

:::info
本示例将kube-vip配置为ARP（二层）模式，以提供虚拟IP（VIP）和控制平面负载均衡器。下面的清单将kube-vip作为DaemonSet部署到控制平面节点上，并在节点网络上通告VIP。请调整网络接口和子网，以匹配你的环境。
:::

[Kube-VIP](https://kube-vip.io/)为Kubernetes控制平面和LoadBalancer类型的服务提供虚拟IP和负载均衡器。以下说明介绍了如何在K3s控制平面节点上生成和部署daemonset清单。

1) 安装RBAC清单：

```bash
curl -fsSL https://kube-vip.io/manifests/rbac.yaml -o /var/lib/rancher/k3s/server/manifests/kube-vip-rbac.yaml
```

或

```bash
kubectl apply -f https://kube-vip.io/manifests/rbac.yaml
```

2) 部署kube-vip daemonset：

- 应用之前，请更新以下值：
  - vip_interface：每个控制平面主机上的网络接口名称（例如ens160、eth0）。
  - address：VIP（示例：10.10.10.100）。
  - 节点亲和性：确保其与你的控制平面节点标签匹配（node-role.kubernetes.io/control-plane或master）。
- 环境变量列表可在[文档](https://kube-vip.io/docs/installation/flags/#environment-variables)中查看。

使用`kubectl apply -f`命令应用以下清单。

```yaml
apiVersion: apps/v1
kind: DaemonSet
metadata:
  labels:
    app.kubernetes.io/name: kube-vip-ds
    app.kubernetes.io/version: v1.0.4
  name: kube-vip-ds
  namespace: kube-system
spec:
  selector:
    matchLabels:
      app.kubernetes.io/name: kube-vip-ds
  template:
    metadata:
      labels:
        app.kubernetes.io/name: kube-vip-ds
        app.kubernetes.io/version: v1.0.4
    spec:
      affinity:
        nodeAffinity:
          requiredDuringSchedulingIgnoredDuringExecution:
            nodeSelectorTerms:
            - matchExpressions:
              - key: node-role.kubernetes.io/master
                operator: Exists
            - matchExpressions:
              - key: node-role.kubernetes.io/control-plane
                operator: Exists
      containers:
      - args:
        - manager
        env:
        - name: vip_arp
          value: "true"
        - name: port
          value: "6443"
        - name: vip_nodename
          valueFrom:
            fieldRef:
              fieldPath: spec.nodeName
        - name: vip_interface
          value: ens160         # <- CHANGE to your host interface or omit
        - name: vip_subnet
          value: "32"
        - name: cp_enable
          value: "true"
        - name: cp_namespace
          value: kube-system
        - name: vip_ddns
          value: "false"
        - name: vip_leaderelection
          value: "true"
        - name: vip_leaseduration
          value: "5"
        - name: vip_renewdeadline
          value: "3"
        - name: vip_retryperiod
          value: "1"
        - name: address
          value: 10.10.10.100   # <- CHANGE to your VIP
        image: ghcr.io/kube-vip/kube-vip:v1.0.4
        imagePullPolicy: Always
        name: kube-vip
        resources: {}
        securityContext:
          capabilities:
            add:
            - NET_ADMIN
            - NET_RAW
            - SYS_TIME
      hostNetwork: true
      serviceAccountName: kube-vip
      tolerations:
      - effect: NoSchedule
        operator: Exists
      - effect: NoExecute
        operator: Exists
  updateStrategy: {}
```

3) 验证kube-vip和VIP通告

```bash
# check pods
kubectl -n kube-system get pods -l app.kubernetes.io/name=kube-vip-ds

# on a control-plane host, confirm the VIP is in the ARP/neighbor table
ip neigh show | grep 10.10.10.100
```

4) TLS证书说明

如果在将VIP添加到API服务器证书的SAN之前就安装了K3s，kubelet和API客户端将不会信任用于该VIP的服务器证书。要在服务器证书中包含VIP：

```bash
# Stop K3s service
systemctl stop k3s

# Rotate server certificates to include the configured tls-san/VIP
k3s certificate rotate

# Start K3s service
systemctl start k3s
```

- 轮换后，使用VIP验证API访问：kubectl --server=https://10.10.10.100:6443 get nodes

</TabItem>
</Tabs>
