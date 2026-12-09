---
title: 架构
---

import ThemedImage from '@theme/ThemedImage';
import useBaseUrl from '@docusaurus/useBaseUrl';

### Server和agent

* server节点定义为运行`k3s server`命令的主机，其控制平面和数据存储组件由K3s管理。
* agent节点定义为运行`k3s agent`命令的主机，不包含任何数据存储或控制平面组件。
* server和agent都运行kubelet、容器运行时和CNI。有关运行无agent的server的更多信息，请参阅[高级选项](./advanced.md#running-agentless-servers-experimental)文档。

![](/img/how-it-works-k3s-revised.svg)

### 使用嵌入式数据库的单server设置

下图展示了一个集群示例，其中包含一个使用嵌入式SQLite数据库的单节点K3s server。

在此配置中，每个agent节点都注册到同一个server节点。K3s用户可以通过调用server节点上的K3s API来操作Kubernetes资源。

<ThemedImage
  alt="单server的K3s架构"
  sources={{
    light: useBaseUrl('/img/k3s-architecture-single-server.svg'),
    dark: useBaseUrl('/img/k3s-architecture-single-server-dark.svg'),
  }}
/>

### 高可用K3s

单server集群可以满足多种使用场景，但对于Kubernetes控制平面正常运行时间至关重要的环境，你可以通过高可用（HA）配置运行K3s。高可用K3s集群包括：

<Tabs>
<TabItem value="Embedded DB">

* 三个或更多**server节点**，用于提供Kubernetes API并运行其他控制平面服务
* 一个**嵌入式etcd数据存储**（而非单server设置中使用的嵌入式SQLite数据存储）


<ThemedImage
  alt="使用高可用server的K3s架构"
  sources={{
    light: useBaseUrl('/img/k3s-architecture-ha-embedded.svg'),
    dark: useBaseUrl('/img/k3s-architecture-ha-embedded-dark.svg'),
}} />

</TabItem>
<TabItem value="External DB">

* 两个或更多**server节点**，用于提供Kubernetes API并运行其他控制平面服务
* 一个**外部数据存储**（例如MySQL、PostgreSQL或etcd）

<ThemedImage
  alt="使用高可用server和外部数据库的K3s架构"
  sources={{
    light: useBaseUrl('/img/k3s-architecture-ha-external.svg'),
    dark: useBaseUrl('/img/k3s-architecture-ha-external-dark.svg'),
}} />

</TabItem>
</Tabs>

### agent节点的固定注册地址

在高可用server配置中，每个节点也可以使用固定注册地址向Kubernetes API注册，如下图所示。

注册后，agent节点会直接与其中一个server节点建立连接。

<ThemedImage
  alt="agent注册高可用架构"
  sources={{
    light: useBaseUrl('/img/k3s-production-setup.svg'),
    dark: useBaseUrl('/img/k3s-production-setup-dark.svg'),
  }}
/>

### agent节点注册的工作原理

#### agent负载均衡器

agent节点通过`k3s agent`进程发起的WebSocket连接进行注册，该连接由作为agent进程一部分运行的客户端负载均衡器维护。
最初，agent通过本地负载均衡器连接到6443端口上的supervisor（以及kube-apiserver）。
负载均衡器维护一个动态的server端点列表，并将其用作本地负载均衡器的后端目标池。
默认端点（最初也是唯一的端点）以`--server`地址中的主机名作为初始值。 
连接到集群后，agent会从default命名空间中的Kubernetes服务端点列表中获取kube-apiserver地址列表。
端点地址会同步到负载均衡器，随后负载均衡器会与集群中的所有server保持稳定连接，从而提供能够容忍个别server故障的kube-apiserver连接。

#### 节点密码Secret

agent使用加入令牌作为凭据，并结合为节点随机生成的密码，向集群注册。
agent将其选定的密码存储在本地的`/etc/rancher/node/password`中，集群则将该密码的哈希值存储在Kubernetes Secret中。
节点密码Secret存储在`kube-system`命名空间中，名称使用`<node-name>.node-password.k3s`模板。
为了保护节点身份的完整性，对于已有节点密码Secret的节点，之后任何重新注册或获取证书的尝试都必须使用相同的密码。

创建节点密码Secret时采用失败放行机制，以便从影响验证Webhook的故障中恢复。
即使在故障期间，也必须允许节点加入，以便启动Webhook的Pod。
故障解决后，将恢复创建节点密码Secret。

节点密码Secret会在其所属的节点资源被删除时删除。
对于从未创建过所属节点资源的节点密码Secret，系统会定期进行垃圾回收。

如果agent的`/etc/rancher/node`目录被移除，或者你希望使用现有名称重新加入某个节点，则应从集群中删除该节点。
这会同时清理旧的节点条目和节点密码Secret，并允许该节点（重新）加入集群。

如果你经常重复使用主机名，但无法移除节点密码Secret，可以在启动K3s server或agent时使用`--with-node-id`标志，自动将唯一的节点ID附加到主机名后。
启用后，节点ID也会存储在`/etc/rancher/node/`中。
