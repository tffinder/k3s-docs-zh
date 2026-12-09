---
title: 分布式混合云或多云集群
---

即使节点不共享同一个私有网络，且彼此没有直接连接（例如位于不同公有云中的节点），仍然可以在这些节点上部署K3s集群。有两种实现方式：嵌入式k3s多云解决方案，以及与`tailscale` VPN提供商集成。

:::warning
由于外部连接需要经过更多跳点，节点之间的延迟会增加。这会降低网络性能，如果延迟过高，还可能影响集群的健康状况。
:::

:::warning
此类部署不支持嵌入式etcd。如果使用嵌入式etcd，所有服务器节点必须能够通过各自的私有IP地址相互访问。Agent可以分布在多个网络中，但所有服务器都应位于同一地点。
:::

### 嵌入式k3s多云解决方案

K3s使用wireguard为集群流量建立VPN网状网络。每个节点都必须具有一个唯一的、可用于访问该节点的IP地址（通常是公共IP）。K3s supervisor流量将使用websocket隧道，集群（CNI）流量将使用wireguard隧道。

要启用此类部署，必须在服务器上添加以下参数：
```bash
--node-external-ip=<SERVER_EXTERNAL_IP> --flannel-backend=wireguard-native --flannel-external-ip
```
并在Agent上添加以下参数：
```bash
--node-external-ip=<AGENT_EXTERNAL_IP>
```

其中，`SERVER_EXTERNAL_IP`是可以访问服务器节点的IP地址，`AGENT_EXTERNAL_IP`是可以访问Agent节点的IP地址。请注意，Agent中的`K3S_URL`配置参数应使用`SERVER_EXTERNAL_IP`，以便能够连接到服务器。记得检查[网络要求](../installation/requirements.md#networking)，并允许通过内部和外部地址访问列出的端口。

`SERVER_EXTERNAL_IP`和`AGENT_EXTERNAL_IP`必须能够相互连通，它们通常是公共IP地址。

:::info 动态IP
如果为节点分配的是动态IP，且IP发生变化（例如在AWS中），则必须修改`--node-external-ip`参数以反映新的IP。如果将K3s作为服务运行，则必须修改`/etc/systemd/system/k3s.service`，然后运行：

```bash
systemctl daemon-reload
systemctl restart k3s
```
:::

### 与Tailscale VPN提供商集成（实验性）

在v1.27.3、v1.26.6、v1.25.11及更高版本中可用。

K3s可以与[Tailscale](https://tailscale.com/)集成，使节点使用Tailscale VPN服务在节点之间构建网状网络。

部署K3s之前，需要先在Tailscale中完成四个步骤：

1. 登录你的Tailscale账户

2. 在`Settings > Keys`中生成身份验证密钥（$AUTH-KEY），该密钥可以供集群中的所有节点重复使用

3. 确定集群将使用的podCIDR（默认为`10.42.0.0/16`）。在Access controls中使用以下配置段添加该CIDR（双栈情况下则添加多个CIDR）：
```yaml
"autoApprovers": {
        "routes": {
            "10.42.0.0/16":        ["your_account@xyz.com"],
            "2001:cafe:42::/56": ["your_account@xyz.com"],
        },
    },
```

4. 在节点上安装Tailscale：
```bash
curl -fsSL https://tailscale.com/install.sh | sh
```

要部署启用了Tailscale集成的K3s，必须在每个节点上添加以下参数：
```bash
--vpn-auth="name=tailscale,joinKey=$AUTH-KEY"
```
或者将该信息放入文件中，并使用以下参数：
```bash
--vpn-auth-file=$PATH_TO_FILE
```

如果你有自己的Tailscale服务器（例如headscale），还可以在vpn-auth参数末尾追加`,controlServerURL=$URL`来连接到它。

接下来，可以使用以下命令继续创建服务器： 

```bash
k3s server --token <token> --vpn-auth="name=tailscale,joinKey=<joinKey>" --node-external-ip=<TailscaleIPOfServerNode>
```

执行此命令后，访问Tailscale管理控制台以批准该Tailscale节点和子网（如果尚未通过autoApprovers批准）。 

服务器设置完成后，使用以下命令连接Agent：

```bash
k3s agent --token <token> --vpn-auth="name=tailscale,joinKey=<joinKey>" --server https://<TailscaleIPOfServerNode>:6443 --node-external-ip=<TailscaleIPOfAgentNode>
```

与服务器一样，再次批准Tailscale节点和子网。

如果你在Tailscale中启用了ACL，则需要添加一条“accept”规则，以允许Pod相互通信。假设你创建的身份验证密钥会自动为Tailscale节点打上`testing-k3s`标签，则规则应如下所示：

```yaml
"acls": [
    {
        "action": "accept",
        "src":    ["tag:testing-k3s", "10.42.0.0/16"],
        "dst":    ["tag:testing-k3s:*", "10.42.0.0/16:*"],
    },
],
```

:::warning

如果你计划使用同一个tailscale网络运行多个K3s集群，请创建适当的[ACL](https://tailscale.com/kb/1018/acls)以避免IP冲突，或为每个集群使用不同的podCIDR子网。

:::
