---
title: 高可用嵌入式etcd
---

:::warning
嵌入式etcd（HA）在较慢的磁盘上可能会出现性能问题，例如使用SD卡运行的树莓派。
:::

<details>
<summary>为什么服务器节点数量要为奇数？</summary>

高可用嵌入式etcd集群必须由奇数个服务器节点组成，才能让etcd维持法定人数。对于包含n个服务器的集群，法定人数为(n/2)+1。对于任意奇数规模的集群，增加一个节点总会提高达到法定人数所需的节点数。尽管向奇数规模的集群添加一个节点看起来更好，因为机器数量增加了，但容错能力反而会下降：在不丢失法定人数的前提下，允许发生故障的节点数完全相同，而可能发生故障的节点却更多了。

</details>

使用嵌入式etcd的高可用K3s集群由以下部分组成：

- 三个或更多**服务器节点**，用于提供Kubernetes API、运行其他控制平面服务，以及承载嵌入式etcd数据存储。
- 可选：零个或多个**代理节点**，专门用于运行你的应用和服务
- 可选：供代理节点向集群注册的**固定注册地址**

:::note
要快速部署大型高可用集群，请参阅[相关项目](../related-projects.md)
:::

首先，使用`cluster-init`标志启动一个服务器节点以启用集群功能，同时提供一个令牌，作为其他服务器加入集群时使用的共享密钥。

```bash
curl -sfL https://get.k3s.io | K3S_TOKEN=SECRET sh -s - server \
    --cluster-init \
    --tls-san=<FIXED_IP> # Optional, needed if using a fixed registration address
```

启动第一个服务器后，使用该共享密钥将第二个和第三个服务器加入集群：

```bash
curl -sfL https://get.k3s.io | K3S_TOKEN=SECRET sh -s - server \
    --server https://<ip or hostname of server1>:6443 \
    --tls-san=<FIXED_IP> # Optional, needed if using a fixed registration address
```

检查第二个和第三个服务器现在是否已加入集群：

```bash
$ kubectl get nodes
NAME        STATUS   ROLES                       AGE   VERSION
server1     Ready    control-plane,etcd,master   28m   vX.Y.Z
server2     Ready    control-plane,etcd,master   13m   vX.Y.Z
server3     Ready    control-plane,etcd,master   10m   vX.Y.Z
```

现在，你已拥有高可用的控制平面。可以在`--server`参数中使用任何成功加入集群的服务器地址，来加入更多服务器节点和代理节点。将更多代理节点加入集群的过程与服务器相同：

```bash
curl -sfL https://get.k3s.io | K3S_TOKEN=SECRET sh -s - agent --server https://<ip or hostname of server>:6443
```

以下几个配置标志在所有服务器节点上必须保持一致：

- 网络相关标志：`--cluster-dns`、`--cluster-domain`、`--cluster-cidr`、`--service-cidr`
- 控制某些组件部署的标志：`--disable-helm-controller`、`--disable-kube-proxy`、`--disable-network-policy`，以及传递给`--disable`的任何组件
- 功能相关标志：`--secrets-encryption`

## 现有的单节点集群

如果已有一个使用默认嵌入式SQLite数据库的集群，只需使用`--cluster-init`标志重启K3s服务器，即可将其转换为etcd。完成后，就可以按照上文所述添加更多实例。

如果由于该节点已经初始化过集群或加入过集群，而在磁盘上发现etcd数据存储，则会忽略数据存储参数（`--cluster-init`、`--server`、`--datastore-endpoint`等）。
