---
title: 基本网络选项
---

本页介绍K3s网络配置选项，包括配置或替换Flannel，以及配置IPv6或双栈。

## Flannel选项

[Flannel](https://github.com/flannel-io/flannel/blob/master/README.md)是一个轻量级的三层网络结构提供程序，实现了Kubernetes容器网络接口（CNI）。它就是通常所说的CNI插件。

* Flannel选项只能在服务器节点上设置，并且必须在集群中的所有服务器上保持一致。
* Flannel的默认后端是`vxlan`。要启用加密，请使用`wireguard-native`后端。
* 在运行较新Ubuntu版本的Raspberry Pi上使用`vxlan`，需要进行[额外准备](../installation/requirements.md?os=pi#operating-systems)。
* 在某些Linux发行版上，使用`wireguard-native`作为Flannel后端可能需要额外的模块。详情请参阅[WireGuard安装指南](https://www.wireguard.com/install/)。
  WireGuard安装步骤将确保为你的操作系统安装适当的内核模块。
  尝试使用WireGuard Flannel后端之前，必须确保每个节点（包括服务器和Agent）上都具备WireGuard内核模块。


| CLI标志和值 | 说明 |
|--------------------|-------------|
| `--flannel-ipv6-masq` | 对IPv6流量应用IP伪装规则（IPv4默认启用）。仅适用于双栈或仅IPv6集群。与`none`以外的任何Flannel后端兼容。 |
| `--flannel-external-ip` | 使用节点的外部IP地址而非内部IP地址作为Flannel流量的目标。仅在节点上设置了--node-external-ip时适用。 |
| `--flannel-backend=vxlan` | 使用VXLAN封装数据包。在Raspberry Pi上可能需要额外的内核模块。 |
| `--flannel-backend=host-gw` | 使用经过节点IP地址的IP路由访问Pod子网。要求集群中的所有节点之间具备直接的二层连接。 |
| `--flannel-backend=wireguard-native` | 使用WireGuard封装和加密网络流量。可能需要额外的内核模块。 |
| `--flannel-backend=none` | 完全禁用Flannel。 |

### Flannel Agent选项

* 这些选项可用于每个Agent，并且仅适用于该节点上运行的Flannel实例

| CLI标志                    | 说明                               |
|-----------------------------|-------------------------------------------|
| `--flannel-iface` 值     | 覆盖默认的flannel接口        |
| `--flannel-conf` 值      | 覆盖默认的flannel配置文件      |
| `--flannel-cni-conf` 值  | 覆盖默认的flannel cni配置文件  |

## 自定义CNI

使用`--flannel-backend=none`启动K3s，并安装你选择的CNI。大多数CNI插件都自带网络策略引擎，因此建议同时设置`--disable-network-policy`以避免冲突。以下是一些需要考虑的重要信息：

<Tabs queryString="cni">
<TabItem value="Canal" default>

访问[Canal文档](https://docs.tigera.io/calico/latest/getting-started/kubernetes/flannel/install-for-flannel#installing-calico-for-policy-and-flannel-aka-canal-for-networking)网站。按照步骤安装Canal。修改Canal YAML，在`container_settings`部分允许IP转发，例如：

```yaml
"container_settings": {
  "allow_ip_forwarding": true
}
```

应用Canal YAML。

在主机上运行以下命令，确保设置已应用：

```bash
cat /etc/cni/net.d/10-canal.conflist
```

你应该会看到IP转发已设置为true。

</TabItem>
<TabItem value="Calico">

遵循[Calico CNI插件指南](https://docs.tigera.io/calico/latest/reference/configure-cni-plugins)。修改Calico YAML，在`container_settings`部分允许IP转发，例如：

```yaml
"container_settings": {
  "allow_ip_forwarding": true
}
```

应用Calico YAML。

在主机上运行以下命令，确保设置已应用：

```bash
cat /etc/cni/net.d/10-calico.conflist
```

你应该会看到IP转发已设置为true。


</TabItem>
<TabItem value="Cilium">

运行`k3s-killall.sh`或`k3s-uninstall.sh`之前，必须手动移除`cilium_host`、`cilium_net`和`cilium_vxlan`接口。如果未执行此操作，停止K3s时可能会失去与主机的网络连接

```bash
ip link delete cilium_host
ip link delete cilium_net
ip link delete cilium_vxlan
```

此外，还应移除cilium的iptables规则：

```bash
iptables-save | grep -iv cilium | iptables-restore
ip6tables-save | grep -iv cilium | ip6tables-restore
```

</TabItem>
</Tabs>

## 控制平面出站选择器配置

K3s Agent和服务器会在节点之间维护websocket隧道，用于封装控制平面（apiserver）组件与Agent（kubelet和containerd）组件之间的双向通信。
这使Agent无需将kubelet和容器运行时的流式传输端口暴露给入站连接即可运行，并使控制平面在禁用Agent的情况下运行时仍能连接到集群服务。
此功能等同于其他Kubernetes发行版中常用的[Konnectivity](https://kubernetes.io/docs/tasks/extend-kubernetes/setup-konnectivity/)服务，并通过apiserver的出站选择器配置进行管理。

默认模式为`agent`。运行[无Agent服务器](../advanced.md#running-agentless-servers-experimental)时，建议使用`pod`或`cluster`模式，以便在没有flannel和kube-proxy的情况下，让apiserver能够访问集群服务端点。

可以通过`--egress-selector-mode`标志在服务器上配置出站选择器模式，共提供四种模式：
* `disabled`：apiserver不使用Agent隧道与kubelet或集群端点通信。
  此模式要求服务器运行kubelet、CNI和kube-proxy，并且能够直接连接到Agent，否则apiserver将无法访问服务端点，也无法执行`kubectl exec`和`kubectl logs`。
* `agent`（默认）：apiserver使用Agent隧道与kubelet通信。
  此模式要求服务器同时运行kubelet、CNI和kube-proxy，否则apiserver将无法访问服务端点。
* `pod`：apiserver使用Agent隧道与kubelet和服务端点通信，通过监视Node和Endpoint，将端点连接路由到正确的Agent。  
  **注意**：使用自带IPAM且不遵循节点PodCIDR分配的CNI时，此模式无法工作。对于这些CNI，应改用`cluster`或`agent`模式。
* `cluster`：apiserver使用Agent隧道与kubelet和服务端点通信，通过监视Pod和Endpoint，将端点连接路由到正确的Agent。此模式在不同集群配置之间具有最高的可移植性，代价是开销增加。

## 双栈（IPv4 + IPv6）网络

```
--kubelet-arg="node-ip=0.0.0.0" # To prioritize IPv4 traffic
#OR
--kubelet-arg="node-ip=::" # To prioritize IPv6 traffic
```

:::

必须在首次创建集群时配置双栈网络。现有集群一旦以仅IPv4的方式启动，就无法再启用双栈网络。

要在K3s中启用双栈，必须在所有服务器节点上提供有效的双栈`cluster-cidr`和`service-cidr`。以下是有效配置的示例：

```
--cluster-cidr=10.42.0.0/16,2001:db8:42::/56 --service-cidr=10.43.0.0/16,2001:db8:43::/112
```

请注意，你可以配置任意有效的`cluster-cidr`和`service-cidr`值，但建议使用上述掩码。如果更改了`cluster-cidr`掩码，还应更改`node-cidr-mask-size-ipv4`和`node-cidr-mask-size-ipv6`值，以匹配规划的每节点Pod数量和节点总数。支持的最大`service-cidr`掩码，IPv4为/12，IPv6为/112。如果在公有云中部署，记得允许IPv6流量。

使用无法在公网路由的IPv6地址（例如ULA范围内的地址）时，你可能需要添加`--flannel-ipv6-masq`选项以启用IPv6 NAT，因为默认情况下，Pod会使用其Pod IPv6地址发送出站流量。
不过，如果使用的是可在公网路由的IPv6地址，则需要确保这些地址的路由指向你的集群。否则，Pod将无法收到对以其IPv6地址发出的数据包的响应。虽然自动向外部路由基础设施通告哪些节点使用了哪些地址不属于K3s的职责范围，但集群成员会正确转发Pod流量，因此你可以将路由指向属于集群的任意节点。

如果使用自定义CNI插件，即Flannel以外的CNI插件，可能需要额外配置。请查阅该插件的双栈文档，并确认是否能够启用网络策略。

:::warning 已知问题
定义以IPv6作为主要地址族的cluster-cidr和service-cidr时，应显式设置所有集群成员的node-ip，并将节点所需的IPv6地址放在第一个地址的位置。默认情况下，kubelet始终使用IPv4作为主要地址族。
:::

## 单栈IPv6网络

:::warning 已知问题
如果你的IPv6默认路由由路由器通告（RA）设置，则需要设置sysctl `net.ipv6.conf.all.accept_ra=2`；否则，一旦默认路由过期，节点就会将其丢弃。请注意，接受RA可能会增加[中间人攻击](https://github.com/kubernetes/kubernetes/issues/91507)的风险。
:::

K3s通过`--cluster-cidr`和`--service-cidr`标志支持单栈IPv6集群（不含IPv4的集群）。以下是有效配置的示例：

```bash
--cluster-cidr=2001:db8:42::/56 --service-cidr=2001:db8:43::/112
```

使用无法在公网路由的IPv6地址（例如ULA范围内的地址）时，你可能需要添加`--flannel-ipv6-masq`选项以启用IPv6 NAT，因为默认情况下，Pod会使用其Pod IPv6地址发送出站流量。

## 没有主机名的节点

某些云服务提供商（例如Linode）会创建主机名为“localhost”的机器，另一些则可能完全未设置主机名。这可能导致域名解析出现问题。你可以在运行K3s时使用`--node-name`标志或`K3S_NODE_NAME`环境变量来传入节点名称，从而解决此问题。

