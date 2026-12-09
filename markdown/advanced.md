---
title: 高级选项/配置
---

本节包含高级信息，介绍运行和管理K3s的不同方式，以及为使用K3s而准备主机操作系统所必需的步骤。

## 证书管理

### 证书颁发机构证书

K3s在第一个server节点启动期间生成自签名证书颁发机构（CA）证书。这些CA证书的有效期为10年，并且不会自动续期。

有关使用自定义CA证书或续期自签名CA证书的信息，请参阅[`k3s certificate rotate-ca`命令文档](./cli/certificate.md#certificate-authority-ca-certificates)。

### 客户端和服务器证书

K3s客户端和服务器证书自签发之日起有效期为365天。每次K3s启动时，都会自动续期所有已过期或距离过期不足90天的证书。

有关手动轮换客户端和服务器证书的信息，请参阅[`k3s certificate rotate`命令文档](./cli/certificate.md#client-and-server-certificates)。

## 令牌管理

默认情况下，K3s的server和agent使用同一个静态令牌。集群创建后，可以谨慎地轮换此令牌。
也可以启用第二个静态令牌，它只能用于加入agent；或者创建会自动过期的`kubeadm`风格的临时加入令牌。
有关更多信息，请参阅[`k3s token`命令文档](./cli/token.md#k3s-token-1)。

## 配置DNS解析

### 名称服务器可用性检查

启动时，每个节点都会检查`/etc/resolv.conf`和`/run/systemd/resolve/resolv.conf`文件中是否存在使用环回、多播或链路本地地址的名称服务器。
如果未发现此类条目，则通过`--resolv-conf`标志将Kubelet配置为使用该文件作为其解析器配置文件。
K3s执行这些检查，是因为这些类型的名称服务器地址在[从节点继承名称解析配置](https://kubernetes.io/docs/concepts/services-networking/dns-pod-service/#pod-s-dns-policy)的Pod中无法正常工作。
如果未找到可用的resolv.conf，K3s将在日志中输出警告消息，并生成一个使用`8.8.8.8`和`2001:4860:4860::8888`作为名称服务器的存根解析器配置。

如果你希望向K3s提供替代的解析器配置，而不修改系统配置文件，可以使用`--resolv-conf`选项指定合适文件的路径。
手动指定的解析器配置文件不接受可用性检查。

### CoreDNS自定义配置导入

要自定义CoreDNS配置，可以在`kube-system`命名空间中创建一个名为`coredns-custom`的ConfigMap。
匹配`*.override`的键将被导入到`:.53`服务器块中。
额外的服务器块可以放在匹配`*.server`的键中。
还可以包含其他内容（区域文件等），这些内容将挂载到coredns Pod中的`/etc/coredns/custom`下。

下面是一个ConfigMap示例，它将对`example.com`的查询转发到位于10.0.0.1的名称服务器，并通过符合[RFC 1035](https://datatracker.ietf.org/doc/html/rfc1035#section-5)的文本文件提供`example.net`的解析服务：
```yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: coredns-custom
  namespace: kube-system
data:
  example-com.override: |
    forward example.com 10.0.0.1
  example-net.server: |
    example.net:53 {
      log
      errors
      file /etc/coredns/custom/db.example.net
    }
  db.example.net: |
    $ORIGIN example.net.
    @       3600 IN SOA    sns.dns.icann.org. noc.dns.icann.org. 2017042745 7200 3600 1209600 3600
            3600 IN NS     a.iana-servers.net.
            3600 IN NS     b.iana-servers.net.
    www          IN A      127.0.0.1
                 IN AAAA   ::1
```

## 配置HTTP代理

如果你在只能通过HTTP代理连接外部网络的环境中运行K3s，可以在K3s的systemd服务上配置代理设置。这些代理设置随后将在K3s中使用，并传递给嵌入式containerd和kubelet。请注意，主机的代理配置和其他环境变量不会传入Pod。

K3s安装脚本会自动从当前Shell中获取`HTTP_PROXY`、`HTTPS_PROXY`和`NO_PROXY`变量，以及`CONTAINERD_HTTP_PROXY`、`CONTAINERD_HTTPS_PROXY`和`CONTAINERD_NO_PROXY`变量（如果存在），并将其写入systemd服务的环境文件，通常为：

- `/etc/systemd/system/k3s.service.env`
- `/etc/systemd/system/k3s-agent.service.env`

当然，你也可以通过编辑这些文件来配置代理。

K3s会自动将集群内部的Pod和Service IP范围以及集群DNS域添加到`NO_PROXY`条目列表中。你应确保Kubernetes节点自身使用的IP地址范围（即节点的公有和私有IP）包含在`NO_PROXY`列表中，或者可以通过代理访问这些节点。

```
HTTP_PROXY=http://your-proxy.example.com:8888
HTTPS_PROXY=http://your-proxy.example.com:8888
NO_PROXY=127.0.0.0/8,10.0.0.0/8,172.16.0.0/12,192.168.0.0/16
```

如果你希望配置containerd的代理设置，同时不影响K3s和Kubelet，可以为变量添加`CONTAINERD_`前缀：

```
CONTAINERD_HTTP_PROXY=http://your-proxy.example.com:8888
CONTAINERD_HTTPS_PROXY=http://your-proxy.example.com:8888
CONTAINERD_NO_PROXY=127.0.0.0/8,10.0.0.0/8,172.16.0.0/12,192.168.0.0/16
```

### 使用代理进行agent到server的连接

默认情况下，K3s agent在连接server节点上的K3s supervisor和Kubernetes API服务器时，不会使用已配置的代理，即使设置了`HTTP_PROXY`、`HTTPS_PROXY`和`NO_PROXY`也是如此。通过嵌入式agent负载均衡器建立的连接会直接拨号连接。

要通过代理路由这些连接，除了设置代理变量外，还需将`K3S_AGENT_HTTP_PROXY_ALLOWED`环境变量设置为`true`：

```
K3S_AGENT_HTTP_PROXY_ALLOWED=true
HTTP_PROXY=http://your-proxy.example.com:8888
HTTPS_PROXY=http://your-proxy.example.com:8888
NO_PROXY=127.0.0.0/8,10.0.0.0/8,172.16.0.0/12,192.168.0.0/16
```

标准的`NO_PROXY`规则适用：如果服务器URL匹配某个`NO_PROXY`条目，则直接建立连接。代理URL的协议方案必须为`http`、`https`或`socks5`；其他方案将被拒绝。

## 使用Docker作为容器运行时

K3s包含并默认使用[containerd](https://containerd.io/)，这是一个业界标准的容器运行时。
从Kubernetes 1.24开始，Kubelet不再包含dockershim，该组件原本用于让kubelet与dockerd通信。
K3s 1.24及更高版本包含[cri-dockerd](https://github.com/Mirantis/cri-dockerd)，这允许从早期K3s版本无缝升级，同时继续使用Docker容器运行时。

要使用Docker替代containerd：

1. 在K3s节点上安装Docker。可以使用Rancher提供的某个[Docker安装脚本](https://github.com/rancher/install-docker)来安装Docker：

    ```bash
    curl https://releases.rancher.com/install-docker/20.10.sh | sh
    ```

2. 使用`--docker`选项安装K3s：

    ```bash
    curl -sfL https://get.k3s.io | sh -s - --docker
    ```

3. 确认集群可用：

    ```bash
    $ sudo k3s kubectl get pods --all-namespaces
    NAMESPACE     NAME                                     READY   STATUS      RESTARTS   AGE
    kube-system   local-path-provisioner-6d59f47c7-lncxn   1/1     Running     0          51s
    kube-system   metrics-server-7566d596c8-9tnck          1/1     Running     0          51s
    kube-system   helm-install-traefik-mbkn9               0/1     Completed   1          51s
    kube-system   coredns-8655855d6-rtbnb                  1/1     Running     0          51s
    kube-system   svclb-traefik-jbmvl                      2/2     Running     0          43s
    kube-system   traefik-758cd5fc85-2wz97                 1/1     Running     0          43s
    ```

4. 确认Docker容器正在运行：

    ```bash
    $ sudo docker ps
    CONTAINER ID        IMAGE                     COMMAND                  CREATED              STATUS              PORTS               NAMES
    3e4d34729602        897ce3c5fc8f              "entry"                  About a minute ago   Up About a minute                       k8s_lb-port-443_svclb-traefik-jbmvl_kube-system_d46f10c6-073f-4c7e-8d7a-8e7ac18f9cb0_0
    bffdc9d7a65f        rancher/klipper-lb        "entry"                  About a minute ago   Up About a minute                       k8s_lb-port-80_svclb-traefik-jbmvl_kube-system_d46f10c6-073f-4c7e-8d7a-8e7ac18f9cb0_0
    436b85c5e38d        rancher/library-traefik   "/traefik --configfi…"   About a minute ago   Up About a minute                       k8s_traefik_traefik-758cd5fc85-2wz97_kube-system_07abe831-ffd6-4206-bfa1-7c9ca4fb39e7_0
    de8fded06188        rancher/pause:3.1         "/pause"                 About a minute ago   Up About a minute                       k8s_POD_svclb-traefik-jbmvl_kube-system_d46f10c6-073f-4c7e-8d7a-8e7ac18f9cb0_0
    7c6a30aeeb2f        rancher/pause:3.1         "/pause"                 About a minute ago   Up About a minute                       k8s_POD_traefik-758cd5fc85-2wz97_kube-system_07abe831-ffd6-4206-bfa1-7c9ca4fb39e7_0
    ae6c58cab4a7        9d12f9848b99              "local-path-provisio…"   About a minute ago   Up About a minute                       k8s_local-path-provisioner_local-path-provisioner-6d59f47c7-lncxn_kube-system_2dbd22bf-6ad9-4bea-a73d-620c90a6c1c1_0
    be1450e1a11e        9dd718864ce6              "/metrics-server"        About a minute ago   Up About a minute                       k8s_metrics-server_metrics-server-7566d596c8-9tnck_kube-system_031e74b5-e9ef-47ef-a88d-fbf3f726cbc6_0
    4454d14e4d3f        c4d3d16fe508              "/coredns -conf /etc…"   About a minute ago   Up About a minute                       k8s_coredns_coredns-8655855d6-rtbnb_kube-system_d05725df-4fb1-410a-8e82-2b1c8278a6a1_0
    c3675b87f96c        rancher/pause:3.1         "/pause"                 About a minute ago   Up About a minute                       k8s_POD_coredns-8655855d6-rtbnb_kube-system_d05725df-4fb1-410a-8e82-2b1c8278a6a1_0
    4b1fddbe6ca6        rancher/pause:3.1         "/pause"                 About a minute ago   Up About a minute                       k8s_POD_local-path-provisioner-6d59f47c7-lncxn_kube-system_2dbd22bf-6ad9-4bea-a73d-620c90a6c1c1_0
    64d3517d4a95        rancher/pause:3.1         "/pause"
    ```

## 使用etcdctl

etcdctl提供了与etcd服务器交互的CLI。K3s不捆绑etcdctl。

如果你希望使用etcdctl与K3s的嵌入式etcd交互，请按照[官方文档](https://etcd.io/docs/latest/install/)安装etcdctl。

```bash
ETCD_VERSION="v3.5.5"
ETCD_URL="https://github.com/etcd-io/etcd/releases/download/${ETCD_VERSION}/etcd-${ETCD_VERSION}-linux-amd64.tar.gz"
curl -sL ${ETCD_URL} | sudo tar -zxv --strip-components=1 -C /usr/local/bin
```

然后，可以将etcdctl配置为使用K3s管理的证书和密钥进行身份验证，从而使用它：

```bash
sudo etcdctl version \
  --cacert=/var/lib/rancher/k3s/server/tls/etcd/server-ca.crt \
  --cert=/var/lib/rancher/k3s/server/tls/etcd/client.crt \
  --key=/var/lib/rancher/k3s/server/tls/etcd/client.key
```

## 配置containerd

:::info 版本限制
从2025年2月发布的v1.31.6+k3s1和v1.32.2+k3s1起，K3s包含containerd 2.0。  
请注意，containerd 2.0优先使用配置版本3，而containerd 1.7优先使用配置版本2。
:::

K3s将根据当前集群和节点配置的特定值，在`/var/lib/rancher/k3s/agent/etc/containerd/config.toml`为containerd生成配置文件。

如需进行高级自定义，可以在同一目录中创建containerd配置模板：
* 对于containerd 2.0，将版本3的配置模板放在`config-v3.toml.tmpl`中  
  有关更多信息，请参阅[containerd 2.0文档](https://github.com/containerd/containerd/blob/release/2.0/docs/cri/config.md)。
* 对于containerd 1.7及更早版本，将版本2的配置模板放在`config.toml.tmpl`中  
  有关更多信息，请参阅[containerd 1.7文档](https://github.com/containerd/containerd/blob/release/1.7/docs/cri/config.md)。

Containerd 2.0向后兼容先前的配置版本，如果未找到`config-v3.toml.tmpl`，k3s将继续从`config.toml.tmpl`渲染旧版的版本2配置。

模板文件使用[`text/template`](https://pkg.go.dev/text/template)库渲染为containerd配置。
有关默认模板内容，请查看[`templates.go`](https://github.com/k3s-io/k3s/blob/main/pkg/agent/templates/templates.go)中的`ContainerdConfigTemplateV3`和`ContainerdConfigTemplate`。
执行模板时，使用[`ContainerdConfig`](https://github.com/k3s-io/k3s/blob/main/pkg/agent/templates/templates.go#L22-L33)结构体作为其点值（数据参数）。

### 基础模板

你可以扩展K3s基础模板，而不必从K3s源代码中复制粘贴完整的原始模板。如果你只需要在默认配置之前或之后添加几行，以扩展现有配置，这种方式会很有用。

```toml title="/var/lib/rancher/k3s/agent/etc/containerd/config-v3.toml.tmpl"
{{ template "base" . }}

[plugins.'io.containerd.cri.v1.runtime'.containerd.runtimes.'custom']
  runtime_type = "io.containerd.runc.v2"
[plugins.'io.containerd.cri.v1.runtime'.containerd.runtimes.'custom'.options]
  BinaryName = "/usr/bin/custom-container-runtime"
  SystemdCgroup = true
```

:::warning
为获得最佳效果，不要简单地将预先渲染好的`config.toml`复制到模板中，再进行所需的更改。请使用基础模板，或者基于上方链接中的k3s默认配置提供完整模板。
:::

## 替代容器运行时支持

如果K3s启动时存在替代容器运行时，K3s将自动检测它们。支持的容器运行时包括：
```
crun, lunatic, nvidia, nvidia-cdi, nvidia-experimental, slight, spin, wasmedge, wasmer, wasmtime, wws
```

K3s使用服务的`PATH`环境变量搜索容器运行时可执行文件。
如果K3s未检测到已安装的容器运行时，请确保它位于系统路径中，系统路径通常包括：  
`/usr/local/sbin /usr/local/bin /usr/sbin /usr/bin /sbin /bin`

### NVIDIA容器运行时

NVIDIA GPU需要安装NVIDIA容器运行时，才能在Pod中调度和运行加速工作负载。要在K3s中使用NVIDIA GPU，请执行以下步骤：

1. 按照以下地址中的说明，在节点上安装nvidia-container软件包仓库：  
    https://nvidia.github.io/libnvidia-container/
1. 安装nvidia容器运行时软件包。例如：  
   `apt install -y nvidia-container-runtime cuda-drivers-fabricmanager-515 nvidia-headless-515-server`
1. [安装K3s](./installation)，如果已经安装，则重启它。
1. 确认k3s已找到nvidia容器运行时：  
    `grep nvidia /var/lib/rancher/k3s/agent/etc/containerd/config.toml`

如果正确执行了这些步骤，K3s将根据找到的运行时可执行文件，自动将NVIDIA运行时添加到containerd配置中。

K3s包含所有受支持的替代运行时的Kubernetes RuntimeClass定义。你可以通过k3s CLI或配置文件设置`--default-runtime`值，从中选择一个替代`runc`，作为节点上的默认运行时。

如果尚未更改GPU节点上的默认运行时，则必须在Pod规约中设置`runtimeClassName: nvidia`，显式请求NVIDIA运行时：
```yaml
apiVersion: v1
kind: Pod
metadata:
  name: nbody-gpu-benchmark
  namespace: default
spec:
  restartPolicy: OnFailure
  runtimeClassName: nvidia
  containers:
  - name: cuda-container
    image: nvcr.io/nvidia/k8s/cuda-sample:nbody
    args: ["nbody", "-gpu", "-benchmark"]
    resources:
      limits:
        nvidia.com/gpu: 1
    env:
    - name: NVIDIA_VISIBLE_DEVICES
      value: all
    - name: NVIDIA_DRIVER_CAPABILITIES
      value: all
```

请注意，NVIDIA容器运行时也经常与[NVIDIA Device Plugin](https://github.com/NVIDIA/k8s-device-plugin/)配合使用，但需要进行修改，以确保Pod规约包含上述的`runtimeClassName: nvidia`。

## 运行无agent的server（实验性）
> **警告：**此功能是实验性的。

使用`--disable-agent`标志启动时，server不会运行kubelet、容器运行时或CNI。它们不会在集群中注册Node资源，也不会出现在`kubectl get nodes`的输出中。
由于它们不承载kubelet，因此无法运行Pod，也无法由依赖枚举集群节点的Operator管理，包括嵌入式etcd控制器和系统升级控制器。

如果你希望隐藏控制平面节点，使agent和工作负载无法发现它们，运行无agent的server可能会有好处，但代价是缺乏集群Operator支持，从而增加管理开销。

默认情况下，无agent的server上的apiserver无法向集群内部运行的准入Webhook或聚合APIService建立出站连接。要解决此问题，请将`--egress-selector-mode` server标志设置为`pod`或`cluster`。如果在现有集群中更改此标志，则需要重启集群中的所有节点，才能使此选项生效。

## 运行rootless server（实验性）
> **警告：**此功能是实验性的。

Rootless模式允许以非特权用户身份运行K3s server，以保护主机上真正的root用户免受潜在的容器逃逸攻击。

有关Rootless Kubernetes的更多信息，请参阅https://rootlesscontaine.rs/。

### Rootless模式的已知问题

* **端口**

  以rootless模式运行时，会创建一个新的网络命名空间。这意味着K3s实例所使用的网络与主机相当程度地隔离。
  从主机访问K3s中运行的Service的唯一方法，是设置到K3s网络命名空间的端口转发。
  Rootless K3s包含一个控制器，它会自动将6443端口及低于1024的服务端口绑定到主机，并增加10000的偏移量。

  例如，端口80上的Service在主机上会变成10080，而8080会保持为8080，没有任何偏移量。目前，只有LoadBalancer Service会自动绑定。

* **Cgroups**

  不支持Cgroup v1和v1/v2混合模式；仅支持纯Cgroup v2。如果K3s在以rootless模式运行时因缺少cgroup而无法启动，很可能是你的节点处于混合模式，而“缺少的”cgroup仍绑定到v1控制器。

* **多节点/多进程集群**

  目前不支持多节点rootless集群，也不支持在同一节点上运行多个rootless k3s进程。有关详细信息，请参阅[#6488](https://github.com/k3s-io/k3s/issues/6488)。

### 启动rootless server
* 启用cgroup v2委派，请参阅https://rootlesscontaine.rs/getting-started/common/cgroup2/。
  此步骤是必需的；如果未正确委派cgroup，rootless kubelet将无法启动。

* 在Ubuntu或其他支持AppArmor的发行版上，必须允许K3s二进制文件在不受约束的情况下运行：
  ```bash
  cat <<EOF | sudo tee "/etc/apparmor.d/usr.local.bin.k3s"
  abi <abi/4.0>,
  include <tunables/global>

  /usr/local/bin/k3s flags=(unconfined) {
    userns,

    include if exists <local/usr.local.bin.k3s>
  }
  EOF

  sudo systemctl restart apparmor.service
  ```

* 下载`k3s-rootless.service`，来源为[`https://github.com/k3s-io/k3s/blob/main/k3s-rootless.service`](https://github.com/k3s-io/k3s/blob/main/k3s-rootless.service)。

* 将`k3s-rootless.service`安装到`~/.config/systemd/user/k3s-rootless.service`。
  不支持将此文件安装为系统级服务（`/etc/systemd/...`）。
  根据`k3s`二进制文件的路径，你可能需要修改文件中的`ExecStart=/usr/local/bin/k3s ...`行。

* 运行`systemctl --user daemon-reload`

* 运行`systemctl --user enable --now k3s-rootless`

* 运行`KUBECONFIG=~/.kube/k3s.yaml kubectl get pods -A`，确保Pod正在运行。

> **注意：**不要尝试在终端中运行`k3s server --rootless`，因为终端会话不允许cgroup v2委派。
> 如果确实需要在终端中尝试，请使用`systemd-run --user -p Delegate=yes --tty k3s server --rootless`将其包裹在systemd作用域中运行。

### 高级rootless配置

Rootless K3s使用[rootlesskit](https://github.com/rootless-containers/rootlesskit)和[slirp4netns](https://github.com/rootless-containers/slirp4netns)在主机与用户网络命名空间之间通信。
rootlesskit和slirp4netns使用的某些配置可以通过环境变量设置。最佳设置方式是将其添加到k3s-rootless systemd单元的`Environment`字段中。

| 变量                             | 默认值      | 描述
|--------------------------------------|--------------|------------
| `K3S_ROOTLESS_MTU`                   | 1500         | 设置slirp4netns虚拟接口的MTU。
| `K3S_ROOTLESS_CIDR`                  | 10.41.0.0/16 | 设置slirp4netns虚拟接口使用的CIDR。
| `K3S_ROOTLESS_ENABLE_IPV6`           | 自动检测 | 启用slirp4netns IPv6支持。如果未指定，当K3s配置为双栈运行时，会自动启用。
| `K3S_ROOTLESS_PORT_DRIVER`           | builtin      | 选择rootless端口驱动程序，可以是`builtin`或`slirp4netns`。Builtin速度更快，但会伪装入站数据包的原始源地址。
| `K3S_ROOTLESS_DISABLE_HOST_LOOPBACK` | true         | 控制是否启用通过网关接口访问主机环回地址。出于安全原因，建议不要更改此设置。

### Rootless故障排除

* 运行`systemctl --user status k3s-rootless`检查守护进程状态
* 运行`journalctl --user -f -u k3s-rootless`查看守护进程日志
* 另请参阅https://rootlesscontaine.rs/

## 节点标签和污点

K3s agent可以通过`--node-label`和`--node-taint`选项进行配置，以向节点添加标签和污点。污点仅在节点向集群注册时应用。标签会在注册时应用，并在每次K3s启动时再次应用，但永远不会被移除：从K3s配置中删除的标签仍会保留在节点上。详情请参阅[agent的节点标签和污点](./cli/agent.md#node-labels-and-taints-for-agents)。

当前所有版本的Kubernetes都限制节点携带大多数带有`kubernetes.io`和`k8s.io`前缀的标签进行注册，特别包括`kubernetes.io/role`标签。如果尝试使用不允许的标签启动节点，K3s将无法启动。正如Kubernetes作者所述：

> 不允许节点声明自己的角色标签。节点角色通常用于标识特权节点或控制平面类型的节点，如果允许节点自行打标签并加入这类节点池，就会让受入侵的节点轻易吸引工作负载（如控制平面DaemonSet），而这些工作负载能够提供对更高权限凭据的访问。

有关更多信息，请参阅[SIG-Auth KEP 279](https://github.com/kubernetes/enhancements/blob/master/keps/sig-auth/279-limit-node-access/README.md)。

如果希望在节点注册后更改节点标签和污点，或添加保留标签，应使用`kubectl`。使用`kubectl`移除或更改标签时，也应在K3s配置中移除或更改它，否则下次重启时会将其重新设置回来。有关如何添加[污点](https://kubernetes.io/docs/concepts/configuration/taint-and-toleration/)和[节点标签](https://kubernetes.io/docs/tasks/configure-pod-container/assign-pods-nodes/#add-a-label-to-a-node)的详细信息，请参阅Kubernetes官方文档。

## 使用安装脚本启动服务

安装脚本会自动检测操作系统使用的是systemd还是openrc，并在安装过程中启用和启动服务。
* 使用openrc运行时，日志将创建在`/var/log/k3s.log`。 
* 使用systemd运行时，日志将创建在`/var/log/syslog`，可使用`journalctl -u k3s`查看（在agent上则使用`journalctl -u k3s-agent`）。

使用安装脚本禁用自动启动和服务启用的示例：

```bash
curl -sfL https://get.k3s.io | INSTALL_K3S_SKIP_START=true INSTALL_K3S_SKIP_ENABLE=true sh -
```

## 在Docker中运行K3s

有几种在Docker中运行K3s的方式：

<Tabs>
<TabItem value='K3d' default>

[k3d](https://github.com/k3d-io/k3d)是一个实用工具，旨在轻松地在Docker中运行多节点K3s集群。

k3d使你能够非常轻松地在docker中创建单节点和多节点k3s集群，例如用于Kubernetes本地开发。

有关如何安装和使用k3d的更多信息，请参阅[安装](https://k3d.io/#installation)文档。

</TabItem>
<TabItem value="Docker">

要使用Docker，也可以使用`rancher/k3s`镜像来运行K3s server和agent。
使用`docker run`命令：

```bash
sudo docker run \
  --privileged \
  --name k3s-server-1 \
  --hostname k3s-server-1 \
  -p 6443:6443 \
  -d rancher/k3s:v1.24.10-k3s1 \
  server
```
:::note
必须指定一个有效的K3s版本作为标签；`latest`标签不再维护。  
Docker镜像的标签中不允许使用`+`号，请改用`-`。
:::

K3s启动并运行后，可以将管理员kubeconfig从Docker容器中复制出来使用：
```bash
sudo docker cp k3s-server-1:/etc/rancher/k3s/k3s.yaml ~/.kube/config
```

</TabItem>
</Tabs>

## SELinux支持

如果在默认启用SELinux的系统（如CentOS）上安装K3s，必须确保已安装正确的SELinux策略。 

<Tabs>
<TabItem value="Automatic Installation" default>

如果系统兼容且未执行离线安装，[安装脚本](./installation/configuration.md#configuration-with-install-script)会自动从Rancher RPM仓库安装SELinux RPM。可以通过设置`INSTALL_K3S_SKIP_SELINUX_RPM=true`跳过自动安装。

</TabItem>

<TabItem value="Manual Installation">

可以使用以下命令安装所需策略：
```bash
yum install -y container-selinux selinux-policy-base
yum install -y https://rpm.rancher.io/k3s/latest/common/centos/9/noarch/k3s-selinux-1.6-1.el9.noarch.rpm
```

要强制安装脚本记录警告而不是失败，可以设置以下环境变量：`INSTALL_K3S_SELINUX_WARN=true`。
</TabItem>
</Tabs>

### 启用SELinux强制模式

要使用SELinux，请在启动K3s server和agent时指定`--selinux`标志，或设置K3S_SELINUX=true环境变量。
  
也可以在K3s[配置文件](./installation/configuration.md#configuration-file)中指定此选项。

```
selinux: true
```

不支持在SELinux下使用自定义的`--data-dir`。要对其进行自定义，很可能需要编写自己的自定义策略。作为参考，你可以查看[containers/container-selinux](https://github.com/containers/container-selinux)仓库，其中包含容器运行时的SELinux策略文件；以及[k3s-io/k3s-selinux](https://github.com/k3s-io/k3s-selinux)仓库，其中包含K3s的SELinux策略。

## 启用eStargz延迟拉取（实验性）

### 什么是延迟拉取和eStargz？

众所周知，拉取镜像是容器生命周期中最耗时的步骤之一。
根据[Harter等人](https://www.usenix.org/conference/fast16/technical-sessions/presentation/harter)的研究，

> 拉取软件包占容器启动时间的76%，但其中只有6.4%的数据会被读取

为解决此问题，k3s实验性地支持对镜像内容进行*延迟拉取*。
这允许k3s在整个镜像拉取完成之前启动容器。
所需的内容块（例如单个文件）会改为按需获取。 
特别是对于大型镜像，这种技术可以缩短容器启动延迟。

要启用延迟拉取，目标镜像需要采用[*eStargz*](https://github.com/containerd/stargz-snapshotter/blob/main/docs/stargz-estargz.md)格式。
这是一种可替代OCI、但与OCI 100%兼容的镜像格式，用于延迟拉取。
由于具有兼容性，eStargz可以推送到标准容器镜像仓库（例如ghcr.io），即使在不了解eStargz的运行时上也*仍然可以运行*。

eStargz基于[Google CRFS项目提出的stargz格式](https://github.com/google/crfs)开发，但附带了内容验证和性能优化等实用功能。
有关延迟拉取和eStargz的更多详细信息，请参阅[Stargz Snapshotter项目仓库](https://github.com/containerd/stargz-snapshotter)。

### 配置k3s以延迟拉取eStargz

如下所示，k3s server和agent需要设置`--snapshotter=stargz`选项。

```bash
k3s server --snapshotter=stargz
```

使用此配置，即可对eStargz格式的镜像执行延迟拉取。
下面的Pod清单示例使用eStargz格式的`node:13.13.0`镜像（`ghcr.io/stargz-containers/node:13.13.0-esgz`）。
启用stargz snapshotter后，K3s会对此镜像执行延迟拉取。

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: nodejs
spec:
  containers:
  - name: nodejs-estargz
    image: ghcr.io/stargz-containers/node:13.13.0-esgz
    command: ["node"]
    args:
    - -e
    - var http = require('http');
      http.createServer(function(req, res) {
        res.writeHead(200);
        res.end('Hello World!\n');
      }).listen(80);
    ports:
    - containerPort: 80
```

## 其他日志来源

K3s的[Rancher日志功能](https://ranchermanager.docs.rancher.com/integrations-in-rancher/logging/logging-helm-chart-options)可以在不使用Rancher的情况下安装。为此，应执行以下说明：

```bash
helm repo add rancher-charts https://charts.rancher.io
helm repo update
helm install --wait --create-namespace -n cattle-logging-system rancher-logging-crd rancher-charts/rancher-logging-crd
helm install --create-namespace -n cattle-logging-system rancher-logging --set additionalLoggingSources.k3s.enabled=true rancher-charts/rancher-logging
```

## 额外的网络策略日志记录

可以记录被网络策略丢弃的数据包。数据包会被发送到iptables NFLOG动作，该动作会显示数据包的详细信息，包括阻止它的网络策略。

如果流量很大，日志消息数量可能会非常多。要按策略控制日志记录速率，请向相应网络策略添加以下注解，以设置`limit`和`limit-burst` iptables参数：
* `kube-router.io/netpol-nflog-limit=<LIMIT-VALUE>`
* `kube-router.io/netpol-nflog-limit-burst=<LIMIT-BURST-VALUE>`

默认值为`limit=10/minute`和`limit-burst=10`。有关这些字段的格式和可用值的更多信息，请查看[iptables手册](https://www.netfilter.org/documentation/HOWTO/packet-filtering-HOWTO-7.html#:~:text=restrict%20the%20rate%20of%20matches)。

要将NFLOG数据包转换为日志条目，请安装ulogd2，并将`[log1]`配置为读取`group=100`。然后，重启ulogd2服务以应用新配置。
当数据包被网络策略规则阻止时，`/var/log/ulog/syslogemu.log`中会出现一条日志消息。

发送到NFLOG netlink套接字的数据包，也可以使用tcpdump或tshark等命令行工具读取：
```bash
tcpdump -ni nflog:100
```
虽然tcpdump更容易获取，但它不会显示阻止数据包的网络策略的名称。请改用wireshark的tshark命令，以显示完整的NFLOG数据包头，包括包含策略名称的`nflog.prefix`字段。

网络策略的丢弃数据包日志记录不支持[`podSelector`为空的策略](https://github.com/k3s-io/k3s/issues/8008)。如果你依赖丢弃数据包日志进行诊断或审计，请确保策略包含能够匹配受影响Pod的Pod选择算符。
