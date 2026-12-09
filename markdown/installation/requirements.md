---
title: 要求
---

K3s非常轻量，但仍有一些最低要求，具体如下。

无论你将K3s配置为在容器中运行，还是作为原生Linux服务运行，每个运行K3s的节点都应满足以下最低要求。这些要求是K3s及其打包组件的基准要求，不包括工作负载本身消耗的资源。

## 前提条件

两个节点不能具有相同的主机名。

如果多个节点将具有相同的主机名，或者自动化配置系统可能会重复使用主机名，请使用`--with-node-id`选项为每个节点附加一个随机后缀，或者为添加到集群中的每个节点构造一个唯一名称，并通过`--node-name`或`$K3S_NODE_NAME`传入。

## 架构

K3s支持以下架构：
- x86_64
- armhf
- arm64/aarch64

## 操作系统

K3s预期可在大多数现代Linux系统上运行。

某些操作系统有额外的设置要求：
<Tabs queryString="os">
<TabItem value="suse" label="SUSE Linux Enterprise / openSUSE">

#### Firewalld

建议关闭firewalld：
```bash
systemctl disable firewalld --now
```

如果你希望保持firewalld启用，默认情况下需要以下规则：
```bash
firewall-cmd --permanent --add-port=6443/tcp #apiserver
firewall-cmd --permanent --zone=trusted --add-source=10.42.0.0/16 #pods
firewall-cmd --permanent --zone=trusted --add-source=10.43.0.0/16 #services
firewall-cmd --reload
```

根据你的设置，可能还需要开放其他端口。有关更多信息，请参阅[入站规则](#inbound-rules-for-k3s-nodes)。如果更改了Pod或Service的默认CIDR，则需要相应地更新防火墙规则。

</TabItem>
<TabItem value="rhel" label="Red Hat Enterprise Linux / CentOS / Fedora">

#### RHEL 10
在RHEL 10上，需要额外安装一个软件包：
```bash
sudo dnf install -y kernel-modules-extra
```

#### Firewalld

建议关闭firewalld：
```bash
systemctl disable firewalld --now
```

如果你希望保持firewalld启用，默认情况下需要以下规则：
```bash
firewall-cmd --permanent --add-port=6443/tcp #apiserver
firewall-cmd --permanent --zone=trusted --add-source=10.42.0.0/16 #pods
firewall-cmd --permanent --zone=trusted --add-source=10.43.0.0/16 #services
firewall-cmd --reload
```

根据你的设置，可能还需要开放其他端口。有关更多信息，请参阅[入站规则](#inbound-rules-for-k3s-nodes)。如果更改了Pod或Service的默认CIDR，则需要相应地更新防火墙规则。

:::warning 较旧的RHEL/CentOS版本

RHEL 8.4之前的操作系统版本所附带的NetworkManager存在一个已知缺陷，会干扰K3s网络。如果使用较旧版本，则必须禁用nm-cloud-setup并重启节点：
```bash
systemctl disable nm-cloud-setup.service nm-cloud-setup.timer
reboot
```
:::

</TabItem>
<TabItem value="debian" label="Ubuntu / Debian">

较旧的Debian版本可能受到一个已知iptables缺陷的影响。请参阅[已知问题](../known-issues.md#iptables)。

#### UFW

建议关闭ufw（简单防火墙）：
```bash
ufw disable
```

如果你希望保持ufw启用，默认情况下需要以下规则：
```bash
ufw allow 6443/tcp #apiserver
ufw allow from 10.42.0.0/16 to any #pods
ufw allow from 10.43.0.0/16 to any #services
```

根据你的设置，可能还需要开放其他端口。有关更多信息，请参阅[入站规则](#inbound-rules-for-k3s-nodes)。如果更改了Pod或Service的默认CIDR，则需要相应地更新防火墙规则。
</TabItem>
<TabItem value="pi" label="Raspberry Pi">

Raspberry Pi OS基于Debian，可能受到一个已知iptables缺陷的影响。请参阅[已知问题](../known-issues.md#iptables)。

#### Cgroups

标准安装的Raspberry Pi OS在启动时不会启用`cgroups`。**K3S**需要`cgroups`才能启动systemd服务。可以在`/boot/firmware/cmdline.txt`末尾追加`cgroup_memory=1 cgroup_enable=memory`来启用`cgroups`。\
**注意：** 在Debian 11及更早的Pi OS版本中，cmdline.txt位于`/boot/cmdline.txt`。

cmdline.txt示例：
```
console=serial0,115200 console=tty1 root=PARTUUID=58b06195-02 rootfstype=ext4 elevator=deadline fsck.repair=yes rootwait cgroup_memory=1 cgroup_enable=memory
```

#### Ubuntu Vxlan模块
从Ubuntu 21.10到Ubuntu 23.10，Raspberry Pi上的vxlan支持被移到了单独的内核模块中。Ubuntu 24.04及更高版本不需要此步骤。
```bash
sudo apt install linux-modules-extra-raspi
```
</TabItem>
</Tabs>

有关哪些操作系统经过了Rancher管理的K3s集群测试的更多信息，请参阅[Rancher支持和维护条款。](https://rancher.com/support-maintenance-terms/)

## 硬件

硬件要求随部署规模而变化。最低要求如下：

|  节点  |   CPU   |  内存   |
|--------|---------|--------|
| 服务器 | 2核 | 2 GB   |
| Agent  | 1核  | 512 MB |

[资源分析](../reference/resource-profiling.md)记录了测试和分析的结果，用于确定K3s Agent、运行工作负载的K3s服务器，以及连接了一个Agent的K3s服务器的最低资源要求。

### 磁盘

K3s的性能取决于数据库的性能。为确保最佳速度，我们建议尽可能使用SSD。 

如果在Raspberry Pi或其他ARM设备上部署K3s，建议使用外置SSD。etcd属于写入密集型应用；SD卡和eMMC无法承受其IO负载。

### 服务器容量规划指南

当服务器（控制平面+etcd）节点的CPU和内存有限时，在标准工作负载条件下，可加入的Agent节点数量会受到限制。

| 服务器CPU | 服务器内存 | Agent数量 |
| ---------- | ---------- | ---------------- |
| 2          | 4 GB       | 0-350            |
| 4          | 8 GB       | 351-900          |
| 8          | 16 GB      | 901-1800         |
| 16+        | 32 GB      | 1800+            |

:::tip 高可用容量规划
使用由3个服务器节点组成的高可用设置时，Agent数量大致可以比上表增加约50%。 \
例如：3台各配备4 vCPU/8 GB的服务器可以扩展到约1200个Agent。
:::

由于节点加入时CPU使用量会骤增，建议分批加入Agent节点，每批不超过50个，以便让CPU腾出处理余量。如果希望使用超过255个节点，记得修改默认的`cluster-cidr`！

[资源分析](../reference/resource-profiling.md#server-sizing-requirements-for-k3s)包含有关这些建议如何得出的更多信息。



## 网络

K3s服务器需要允许所有节点访问其6443端口。

使用Flannel VXLAN后端时，节点需要能够通过UDP端口8472访问其他节点；使用Flannel WireGuard后端时，则需要通过UDP端口51820（如果使用IPv6，还包括51821）访问其他节点。节点不应监听任何其他端口。K3s使用反向隧道，节点会向服务器发起出站连接，所有kubelet流量均通过该隧道传输。不过，如果不使用Flannel，而是提供你自己的自定义CNI，那么K3s就不需要Flannel所需的端口。

如果你希望使用指标服务器，所有节点必须能够通过10250端口相互访问。

如果你计划使用嵌入式etcd实现高可用，服务器节点必须能够通过2379和2380端口相互访问。

根据所使用的操作系统，可能需要对防火墙进行额外更改。

:::tip 重要提示
不应将节点上的VXLAN端口暴露到公网，因为这会使任何人都能访问你的集群网络。请将节点置于禁止访问8472端口的防火墙/安全组之后运行。
:::

:::danger
Flannel依赖[Bridge CNI插件](https://www.cni.dev/plugins/current/main/bridge/)创建用于交换流量的二层网络。拥有`NET_RAW`能力的恶意Pod可以滥用该二层网络发起ARP欺骗等攻击。因此，请按照[Kubernetes文档](https://kubernetes.io/docs/concepts/security/pod-security-standards/)中的说明，设置受限配置文件，在不可信的Pod上禁用`NET_RAW`。
:::

### K3s节点的入站规则

| 协议 | 端口      | 来源    | 目标 | 说明
|----------|-----------|-----------|-------------|------------
| TCP      | 2379-2380 | 服务器   | 服务器     | 仅使用嵌入式etcd实现高可用时需要
| TCP      | 6443      | Agent    | 服务器     | K3s supervisor和Kubernetes API服务器
| UDP      | 8472      | 所有节点 | 所有节点   | 仅Flannel VXLAN需要
| TCP      | 10250     | 所有节点 | 所有节点   | Kubelet指标和API
| UDP      | 51820     | 所有节点 | 所有节点   | 仅使用IPv4的Flannel Wireguard需要
| UDP      | 51821     | 所有节点 | 所有节点   | 仅使用IPv6的Flannel Wireguard需要
| TCP      | 5001      | 所有节点 | 所有节点   | 仅嵌入式分布式镜像仓库（Spegel）需要
| TCP      | 6443      | 所有节点 | 所有节点   | 仅嵌入式分布式镜像仓库（Spegel）需要

### K3s节点的出站规则

通常允许所有出站流量。

### 本地端口

Kubernetes和容器运行时会监听回环接口，用于监控和组件间通信。请避免部署使用这些端口的其他工作负载，也不要将这些端口用作Pod或Service的Node Port。

| 协议 | 端口      | 说明
|----------|-----------|------------
| TCP      | 2381      | etcd指标
| TCP      | 2382      | etcd旧版HTTP API
| TCP      | 6444      | kube-apiserver本地访问
| TCP      | 10010     | containerd和cri-dockerd CRI服务的exec/logs流式传输
| TCP      | 10248     | kubelet健康检查
| TCP      | 10249     | kube-proxy指标
| TCP      | 10250     | kubelet指标和API
| TCP      | 10256     | kube-proxy健康检查
| TCP      | 10257     | kube-controller-manager指标
| TCP      | 10258     | cloud-controller-manager指标
| TCP      | 10259     | kube-scheduler指标

## 大型集群

硬件要求取决于K3s集群的规模。对于生产环境和大型集群，我们建议使用搭配外部数据库的高可用设置。生产环境中的外部数据库推荐选择以下方案：

- MySQL
- PostgreSQL
- etcd

有关控制平面节点的CPU和内存如何根据Agent数量进行容量规划，请参阅上文的[服务器容量规划指南](#server-sizing-guide)。

### 磁盘

集群性能取决于数据库性能。为确保最佳速度，我们建议始终使用SSD磁盘支撑K3s集群。在云服务提供商上，你还应选择能够达到最大IOPS的最小磁盘容量。

### 网络

你应考虑增大集群CIDR的子网大小，以免Pod的IP地址耗尽。可以在启动K3s服务器时传入`--cluster-cidr`选项来实现。

### 数据库

K3s支持多种数据库，包括MySQL、PostgreSQL、MariaDB和etcd。有关更多信息，请参阅[集群数据存储](../datastore/datastore.md)。

以下是运行大型集群所需数据库资源的容量规划指南：

| 部署规模 |   节点数   | vCPU数 |  内存  |
|:---------------:|:---------:|:-----:|:-----:|
|      小型      |  最多10个 |   1   |  2 GB |
|      中型     | 最多100个 |   2   |  8 GB |
|      大型      | 最多250个 |   4   | 16 GB |
|     超大型     | 最多500个 |   8   | 32 GB |
|     特大型    |   500+    |   16  | 64 GB |
