---
title: 快速入门指南
---

本指南将帮助你使用默认选项快速启动集群。继续操作之前，请确保你的节点满足[要求](./installation/requirements.md)。

* 有关安装和配置K3s的更多详细信息，请参阅[安装](./installation/installation.md)页面。
* 有关K3s组件如何协同工作的信息，请参阅[架构](./architecture.md)页面。
* 如果您刚接触Kubernetes，[Kubernetes官方文档](https://kubernetes.io/docs/tutorials/kubernetes-basics/)提供了出色的教程，涵盖所有集群管理员都应熟悉的基础知识。

## 安装脚本

K3s提供了一个安装脚本，可方便地在基于systemd或openrc的系统上将其安装为服务。此脚本位于https://get.k3s.io。要使用此方法安装K3s，只需运行：

```bash
curl -sfL https://get.k3s.io | sh -
```

运行此安装过程后：

- K3s服务将配置为在节点重启后，或者进程崩溃或被终止时自动重启
- 将安装其他实用工具，包括`kubectl`、`crictl`、`ctr`、`k3s-killall.sh`和`k3s-uninstall.sh`
- 将向`/etc/rancher/k3s/k3s.yaml`写入一个[kubeconfig](https://kubernetes.io/docs/concepts/configuration/organize-cluster-access-kubeconfig/)文件，K3s安装的kubectl将自动使用该文件

单节点服务端安装就是一个功能完整的Kubernetes集群，其中包含托管工作负载Pod所需的所有数据存储、控制平面、kubelet和容器运行时组件。无需添加其他服务端节点或代理节点，但您可以通过添加这些节点来增加集群的容量或冗余。

要安装其他代理节点并将其添加到集群，请使用`K3S_URL`和`K3S_TOKEN`环境变量运行安装脚本。以下示例展示了如何加入代理节点：

```bash
curl -sfL https://get.k3s.io | K3S_URL=https://myserver:6443 K3S_TOKEN=mynodetoken sh -
```

设置`K3S_URL`参数会使安装程序将K3s配置为代理，而不是服务端。K3s代理将向在所提供URL上监听的K3s服务端注册。`K3S_TOKEN`应使用的值存储在服务端节点上的`/var/lib/rancher/k3s/server/node-token`中。

:::note
每台机器都必须具有唯一的主机名。如果各机器的主机名不唯一，请传入`K3S_NODE_NAME`环境变量，并为每个节点提供一个有效且唯一的主机名。
:::

如果您希望拥有更多服务端节点，请参阅[使用嵌入式etcd实现高可用](./datastore/ha-embedded.md)和[使用外部数据库实现高可用](./datastore/ha.md)页面，了解更多信息。
