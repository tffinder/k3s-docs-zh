---
title: 网络服务
---

本页说明CoreDNS、Traefik Ingress控制器、网络策略控制器和ServiceLB负载均衡控制器在K3s中的工作方式。

有关Flannel配置选项和后端选择，或如何设置你自己的CNI的详细信息，请参阅[安装网络选项](./basic-network-options.md)页面。

有关K3s需要开放哪些端口的信息，请参阅[网络要求](../installation/requirements.md#networking)。

## CoreDNS

CoreDNS会在服务器启动时自动部署。要禁用它，请在集群中的所有服务器上配置`--disable=coredns`选项。

如果不安装CoreDNS，则需要自行安装集群DNS提供程序。

## Traefik Ingress控制器

[Traefik](https://traefik.io/)是一个现代化的HTTP反向代理和负载均衡器，旨在简化微服务部署。它可在设计、部署和运行应用程序时简化网络复杂性。

Traefik Ingress控制器会部署一个使用80和443端口的LoadBalancer Service，并在其管理的Ingress资源的Status中公布该LoadBalancer Service的外部IP地址。

默认情况下，ServiceLB会使用集群中的所有节点来托管Traefik LoadBalancer Service，这意味着80和443端口将无法供其他HostPort或NodePort Pod使用，并且Ingress资源的Status将显示所有集群成员的节点IP地址。

要限制Traefik使用的节点，并相应限制Ingress Status中公布的节点IP地址，你可以按照下文[控制ServiceLB节点选择](#controlling-servicelb-node-selection)部分的说明，限制ServiceLB在哪些节点上运行；也可以将部分节点加入LoadBalancer池，并在Traefik HelmChartConfig中设置匹配的标签，将Traefik Service限制在该池中。

启动服务器时默认会部署Traefik。可以在`/var/lib/rancher/k3s/server/manifests/traefik.yaml`中找到默认chart值，但不应手动编辑此文件，因为K3s会在启动时用默认内容替换它。 
你应该在`/var/lib/rancher/k3s/server/manifests`中额外创建一个`HelmChartConfig`清单，来自定义Traefik。
有关更多详情和示例，请参阅[使用HelmChartConfig自定义打包组件](../add-ons/helm.md#customizing-packaged-components-with-helmchartconfig)。
有关可用配置值的更多信息，请参阅你的K3s版本中所包含的[Traefik Helm Chart](https://github.com/k3s-io/k3s-charts/tree/main/charts/traefik)的`values.yaml`。

要从集群中移除Traefik，请使用`--disable=traefik`标志启动所有服务器。
有关更多信息，请参阅[管理打包组件](../installation/packaged-components.md)。

有关K3s所包含的Traefik具体版本的详细信息，请查阅你所用版本的发行说明。

### Traefik Service类型

默认情况下，Traefik Service的类型为`LoadBalancer`。如果通过其他方式公开Traefik，例如使用外部负载均衡器，或使用从集群内部连接到它的隧道，则可以通过HelmChartConfig更改Service类型。例如，要使用`ClusterIP`：

```yaml
# /var/lib/rancher/k3s/server/manifests/k3s-traefik-config.yaml
---
apiVersion: helm.cattle.io/v1
kind: HelmChartConfig
metadata:
  name: traefik
  namespace: kube-system
spec:
  valuesContent: |-
    service:
      spec:
        type: ClusterIP
```

如果你已经为Traefik创建了HelmChartConfig，请将这些值添加到现有配置中，而不要再创建第二个。

:::warning Traefik chart v40
从2026年6月发布的版本（v1.33.13+k3s1、v1.34.9+k3s1、v1.35.6+k3s1和v1.36.2+k3s1）开始，K3s附带Traefik chart v40，该版本将Service类型从`service.type`移到了`service.spec.type`。旧的`service.type`键会被静默忽略，Traefik Service会回退为`LoadBalancer`。如果你在HelmChartConfig中设置了Service类型，请在升级前将其移至`service.spec.type`。有关其他不兼容变更，请参阅[Traefik chart v40.0.0发行说明](https://github.com/traefik/traefik-helm-chart/releases/tag/v40.0.0)。
:::

### Gateway API

Gateway API是一组Kubernetes资源，提供动态基础设施配置和高级流量路由功能。虽然传统的Ingress API仍受支持（且没有弃用计划），但Gateway API提供了一种表达能力更强、面向角色且可扩展的方式来管理服务的对外暴露。

<Tabs groupId="GatewayAPI">
<TabItem value="K3s v1.37+" default>
Gateway API原生捆绑在K3s中。部署时，K3s会安装helm chart `gateway-api-crd`，用于添加gateway-api稳定版CRD。

如果不希望K3s安装它们，可以在控制平面节点上设置以下配置来禁用：
```bash
disable: gateway-api-crd
```

如果还想安装实验性CRD，请应用以下配置：

```yaml
# /var/lib/rancher/k3s/server/manifests/gateway-api-crd-config.yaml
---
apiVersion: helm.cattle.io/v1
kind: HelmChartConfig
metadata:
  name: gateway-api-crd
  namespace: kube-system
spec:
  valuesContent: |-
    experimental:
      enabled: true
```
</TabItem>
<TabItem value="K3s v1.36 and earlier6">

Gateway API通过Traefik安装。Traefik helm chart会自动安装稳定版Gateway API CRD。升级到v1.37时向独立chart的过渡，旨在保留现有CRD并转移其所有权。

:::warning Gateway API资源
在2026年4月发布的版本（v1.33.11+k3s1、v1.34.7+k3s1和v1.35.4+k3s1）之前，如果先前启用了traefik，之后又将其禁用，则Gateway API CRD会被移除。使用受影响的版本时，如果集群中包含你不希望被移除的Gateway API资源，请避免禁用traefik或卸载traefik-crds AddOn。
:::

:::warning
如果需要支持实验性Gateway API资源（例如TCPRoute），则必须安装官方[gateway-api发行版本](https://github.com/kubernetes-sigs/gateway-api/releases/tag/v1.6.3)中的[v1.6 experimental-install.yaml](https://github.com/kubernetes-sigs/gateway-api/releases/download/v1.6.3/experimental-install.yaml)，并在k3s-traefik chart值中使用`providers.kubernetesGateway.experimentalChannel=true`选项。
:::

</TabItem>
</Tabs>

K3s附带Traefik v3，其中包含对Gateway API的可选支持。要启用Gateway API支持，请部署一个将`providers.kubernetesGateway.enabled`设置为true的HelmChartConfig。例如：

```yaml
# /var/lib/rancher/k3s/server/manifests/k3s-traefik-config.yaml
---
apiVersion: helm.cattle.io/v1
kind: HelmChartConfig
metadata:
  name: traefik
  namespace: kube-system
spec:
  valuesContent: |-
    providers:
      kubernetesGateway:
        enabled: true
#       experimentalChannel: true (read warning below)
```
Traefik与[Gateway API v1.6](https://gateway-api.sigs.k8s.io/reference/api-spec/1.6/spec/)兼容。

:::note TCPRoute和UDPRoute
虽然K3s包含标准v1版TCPRoute和UDPRoute CRD，但Traefik目前尚不支持它们。TCPRoute支持将在Traefik v3.8中引入，而根据[Traefik GitHub Issue #12322](https://github.com/traefik/traefik/issues/12322)，上游目前尚未安排UDPRoute支持的实现时间。
:::

## 网络策略控制器

K3s包含一个嵌入式网络策略控制器。其底层实现是[kube-router](https://github.com/cloudnativelabs/kube-router)的netpol控制器库（不包含kube-router的其他功能），可在[此处](https://github.com/k3s-io/k3s/tree/main/pkg/agent/netpol)找到。 

要禁用它，请使用`--disable-network-policy`标志启动每台服务器。

:::note
如果通过更改K3s配置来禁用网络策略控制器，网络策略iptables规则并不会被移除。禁用网络策略控制器后，要清理已配置的kube-router网络策略规则，请使用`k3s-killall.sh`脚本，或使用`iptables-save`和`iptables-restore`清理。这些步骤必须在集群中的所有节点上手动运行。
```
iptables-save | grep -v KUBE-ROUTER | iptables-restore
ip6tables-save | grep -v KUBE-ROUTER | ip6tables-restore
```
:::

## 服务负载均衡器

你可以在K3s集群中部署任意LoadBalancer控制器。默认情况下，K3s提供一个名为[ServiceLB](https://github.com/k3s-io/klipper-lb)（前身为Klipper LoadBalancer）的负载均衡器，它使用可用的主机端口。

上游Kubernetes允许创建LoadBalancer类型的Service，但不包含默认的负载均衡器实现，因此这些Service会一直处于`pending`状态，直到安装负载均衡器。许多托管服务需要Amazon EC2或Microsoft Azure等云服务提供商提供外部负载均衡器实现。相比之下，K3s ServiceLB无需云服务提供商或任何额外配置，即可使用LoadBalancer Service。

### ServiceLB的工作原理

ServiceLB控制器监视`spec.type`字段设置为`LoadBalancer`的Kubernetes [Service](https://kubernetes.io/docs/concepts/services-networking/service/)。

系统会为每个LoadBalancer Service在`kube-system`命名空间中创建一个[DaemonSet](https://kubernetes.io/docs/concepts/workloads/controllers/daemonset/)。然后，该DaemonSet会在每个节点上创建名称带有`svc-`前缀的ServiceLB Pod。这些Pod使用与服务端口相同的hostPort，因此只会部署在该端口可用的节点上。如果没有任何节点的该端口可用，负载均衡器将保持Pending状态。请注意，只要使用不同端口，就可以在同一节点上公开多个Service。

当ServiceLB Pod运行在配置了外部IP地址的节点上时，该节点的外部IP地址会以`ipMode: VIP`填入Service的`status.loadBalancer.ingress`地址列表。否则，将使用节点的内部IP地址。

如果发往外部IP地址的流量经过[网络地址转换（NAT）](https://en.wikipedia.org/wiki/Network_address_translation)，例如在公有云中将节点的公共IP用作外部IP时，该流量会通过hostPort路由到ServiceLB Pod。然后，该Pod使用iptables将流量转发到Service的ClusterIP地址和端口。如果流量未经NAT转换，且到达时的目标地址与LoadBalancer地址匹配，则该流量会被拦截（通常由kube-proxy的iptables链或ipvs执行），并被转发到Service的ClusterIP地址和端口。

### 用法

在K3s中创建一个[LoadBalancer类型的Service](https://kubernetes.io/docs/concepts/services-networking/service/#loadbalancer)。

:::warning 已知问题
如果外部流量通过NAT到达节点（例如在公有云中），且你为了保留客户端源IP等目的而需要使用`externalTrafficPolicy=local`，请不要为任何节点定义k3s配置`node-external-ip`，因为这样无法正常工作
:::

### 控制ServiceLB节点选择

向一个或多个节点添加`svccontroller.k3s.cattle.io/enablelb=true`标签，会将ServiceLB控制器切换为允许列表模式，此时只有带有该标签的节点才有资格托管LoadBalancer Pod。未添加标签的节点将被排除，ServiceLB不会使用它们。

:::note
默认情况下，节点未添加标签。只要所有节点都保持未添加标签的状态，ServiceLB就会使用所有具有可用端口的节点。
:::

### 创建ServiceLB节点池
要选择特定的一组节点为LoadBalancer托管Pod，请向所需节点添加`enablelb`标签，并在Node和Service上设置匹配的`lbpool`标签值。例如：

1. 为节点A和节点B添加`svccontroller.k3s.cattle.io/lbpool=pool1`和`svccontroller.k3s.cattle.io/enablelb=true`标签
2. 为节点C和节点D添加`svccontroller.k3s.cattle.io/lbpool=pool2`和`svccontroller.k3s.cattle.io/enablelb=true`标签
3. 创建一个使用443端口且带有`svccontroller.k3s.cattle.io/lbpool=pool1`标签的LoadBalancer Service。此Service的DaemonSet只会将Pod部署到节点A和节点B。
4. 再创建一个使用443端口且带有`svccontroller.k3s.cattle.io/lbpool=pool2`标签的LoadBalancer Service。该DaemonSet只会将Pod部署到节点C和节点D。

### 禁用ServiceLB

要禁用ServiceLB，请在集群中的所有服务器上配置`--disable=servicelb`标志。

如果你希望运行MetalLB等其他负载均衡器，则必须执行此操作。

禁用ServiceLB后，LoadBalancer Service（包括打包的Traefik Service）会保持`pending`状态，直到安装其他负载均衡器，但它们的NodePort仍会在每个节点上分配。如果你通过其他方式公开Traefik，请按照[Traefik Service类型](#traefik-service-type)中的说明，将其Service类型设置为`ClusterIP`。

## 部署外部云控制器管理器

K3s提供一个嵌入式云控制器管理器（CCM），用于执行以下操作：
- 托管[ServiceLB](#service-load-balancer) LoadBalancer控制器。
- 清除`node.cloudprovider.kubernetes.io/uninitialized`污点。
- 根据`--node-ip`、`--node-external-ip`、`--node-internal-dns`和`--node-external-dns`标志设置节点地址字段。

部署外部CCM之前，必须使用`--disable-cloud-controller`标志启动所有K3s服务器，以禁用嵌入式CCM。使用外部CCM时，节点地址将由云服务提供商的实例元数据API提供，而不再使用K3s标志值。

:::note
如果禁用内置CCM并设置`--kubelet-arg=cloud-provider=external`，却没有部署并正确配置外部替代组件，节点将一直带有污点且无法调度。默认情况下，禁用内置CCM会阻止K3s设置kubelet的`cloud-provider`参数，这表示未使用任何云服务提供商。在没有任何云服务提供商的情况下，节点的Provider-ID和外部地址将不会被设置。
:::


