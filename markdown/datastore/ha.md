---
title: 高可用外部数据库
---

本节介绍如何使用外部数据库安装高可用K3s集群。

:::note
要快速部署大型高可用集群，请参阅[相关项目](/related-projects)
:::

单服务器集群能够满足多种使用场景，但对于要求Kubernetes控制平面持续可用的关键环境，可以采用高可用配置运行K3s。高可用K3s集群由以下部分组成：

- 两个或更多**服务器节点**，用于提供Kubernetes API并运行其他控制平面服务
- 一个**外部数据存储**（区别于单服务器部署中使用的嵌入式SQLite数据存储）
- 可选：零个或多个**代理节点**，专门用于运行你的应用和服务
- 可选：供代理节点向集群注册的**固定注册地址**

有关这些组件如何协同工作的详细信息，请参阅[架构部分。](../architecture.md#high-availability-k3s)

## 安装概述

搭建高可用集群需要执行以下步骤：

### 1. 创建外部数据存储

首先需要为集群创建一个外部数据存储。有关详细信息，请参阅[集群数据存储选项](datastore.md)文档。

### 2. 启动服务器节点

对于此高可用配置，K3s需要两个或更多服务器节点。有关机器的最低要求，请参阅[要求](../installation/requirements.md)指南。

在这些节点上运行`k3s server`命令时，必须设置`datastore-endpoint`参数，让K3s知道如何连接到外部数据存储。还可以使用`token`参数，在添加节点时设置一个确定的令牌。如果此参数为空，系统会自动生成令牌以供后续使用。

例如，可以使用如下命令安装K3s服务器，以MySQL数据库作为外部数据存储，并[设置令牌](../cli/server.md#cluster-options)：

```bash
curl -sfL https://get.k3s.io | sh -s - server \
  --token=SECRET \
  --datastore-endpoint="mysql://username:password@tcp(hostname:3306)/database-name" \
  --tls-san=<FIXED_IP> # Optional, needed if using a fixed registration address
```

数据存储端点的格式因数据库类型而异。有关详细信息，请参阅[数据存储端点格式](../datastore/datastore.md#datastore-endpoint-format-and-functionality)部分。

要在启动服务器节点时配置TLS证书，请参阅[数据存储配置指南。](../datastore/datastore.md#external-datastore-configuration-parameters)

:::note
适用于单服务器安装的安装选项同样适用于高可用安装。有关详细信息，请参阅[配置选项](../installation/configuration.md)文档。
:::

默认情况下，服务器节点可被调度，因此你的工作负载可以在这些节点上启动。如果希望使用不运行任何用户工作负载的专用控制平面，可以使用污点。`node-taint`参数允许为节点配置污点，例如`--node-taint CriticalAddonsOnly=true:NoExecute`。

在所有服务器节点上启动`k3s server`进程后，使用`k3s kubectl get nodes`确保集群已正常启动。你应该能看到服务器节点处于Ready状态。

### 3. 可选：加入更多服务器节点

可以使用步骤2中的相同示例命令加入更多服务器节点，但需要使用第一个节点的令牌。

如果启动第一个服务器节点时没有使用`--token` CLI标志或`K3S_TOKEN`变量，可以从已加入集群的任意服务器获取令牌值：

```bash
cat /var/lib/rancher/k3s/server/token
```

随后便可[使用该令牌](../cli/server.md#cluster-options)添加更多服务器节点：

```bash
curl -sfL https://get.k3s.io | sh -s - server \
  --token=SECRET \
  --datastore-endpoint="mysql://username:password@tcp(hostname:3306)/database-name"
```

以下几个配置标志在所有服务器节点上必须保持一致：

- 网络相关标志：`--cluster-dns`、`--cluster-domain`、`--cluster-cidr`、`--service-cidr`
- 控制某些组件部署的标志：`--disable-helm-controller`、`--disable-kube-proxy`、`--disable-network-policy`，以及传递给`--disable`的任何组件
- 功能相关标志：`--secrets-encryption`

:::note
请务必保留此令牌的副本，因为从备份恢复以及添加节点时都需要它。以前，K3s在使用外部SQL数据存储时并不强制要求使用令牌。
:::

### 4. 可选：配置固定注册地址

代理节点需要一个用于注册的URL。它可以是任意服务器节点的IP或主机名，但在许多情况下，这些地址可能会随时间变化。例如，如果集群运行在支持伸缩组的云环境中，节点可能会不断创建和销毁，使用与最初那组服务器节点不同的IP。最好在服务器节点前提供一个不会随时间变化的稳定端点。可以通过多种方式设置此端点，例如：

- 四层（TCP）负载均衡器
- 轮询DNS
- 虚拟或弹性IP地址

有关示例配置，请参阅[集群负载均衡器](./cluster-loadbalancer.md)。

此端点也可用于访问Kubernetes API。因此，例如，你可以修改[kubeconfig](https://kubernetes.io/docs/concepts/configuration/organize-cluster-access-kubeconfig/)文件，使其指向此端点而不是某个特定节点。

为避免在此类配置中出现证书错误，应使用`--tls-san=YOUR_IP_OR_HOSTNAME_HERE`选项配置服务器。此选项将额外的主机名或IP作为使用者可选名称添加到TLS证书中；如果希望同时通过IP和主机名访问，可以多次指定此选项。

### 5. 可选：加入代理节点

由于K3s服务器节点默认可被调度，高可用K3s集群并不要求必须有代理节点。不过，你可能希望使用专用代理节点来运行应用和服务。

向高可用集群加入代理节点与向单服务器集群加入代理节点的方式相同。只需指定代理应注册到的URL（某个服务器IP或固定注册地址），以及应使用的令牌。

```bash
K3S_TOKEN=SECRET k3s agent --server https://server-or-fixed-registration-address:6443
```
