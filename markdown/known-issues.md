---
title: 已知问题
---
已知问题会定期更新，旨在告知你那些可能无法在下一个即将发布的版本中立即解决的问题。
要获取最新信息，请查看[K3s项目问题跟踪器](https://github.com/k3s-io/k3s/issues)中尚未关闭和置顶的问题。
如果你运行的不是最新版本的K3s，请务必同时搜索已关闭的问题和发行说明，以确认你的问题是否已经解决。

### Kine/SQL的2147483647（MAX INT）修订版本限制
如果你将K3s与一个在2024年5月之前的K3s版本上创建的[外部SQL数据库](datastore/ha.md)配合使用，则必须对数据库应用架构迁移，才能在数据库中存储超过210万个修订版本。
未更新架构的数据库，在当前数据存储修订版本达到2147483647时将变为只读。

你可以向Kubernetes API发起列表调用，然后查看响应中的`resourceVersion`字段，以检查数据存储的当前修订版本。
例如，在以下输出中，当前修订版本为12345：
```bash
$ kubectl get --raw /api/v1/namespaces?labelSelector=none
{"kind":"NamespaceList","apiVersion":"v1","metadata":{"resourceVersion":"12345"},"items":[]}
```

你可以在K3s服务的env文件中将`KINE_SCHEMA_MIGRATION`环境变量设置为1或更大的值，并重启服务，以更新数据存储架构。
应在集群中的所有服务器上进行此更改。

### Docker Snap

如果你计划将K3s与Docker容器运行时配合使用，不建议使用Docker snap软件包，因为已知它会导致K3s运行出现问题。请使用操作系统提供的原生软件包管理系统安装Docker。

### iptables

如果你的节点使用以nftables模式运行的iptables v1.6.1或更早版本，可能会遇到问题。我们建议使用较新版本的iptables（例如1.6.1+），或以legacy模式运行iptables，以避免问题。

```bash
update-alternatives --set iptables /usr/sbin/iptables-legacy
update-alternatives --set ip6tables /usr/sbin/ip6tables-legacy
```

Iptables 1.8.0-1.8.4版本也存在可能导致K3s故障的已知问题。多个流行的Linux发行版默认附带这些版本。其中一个缺陷会导致重复规则不断累积，从而对节点的性能和稳定性产生负面影响。有关如何确定你是否受到此问题影响的信息，请参阅[Issue #3117](https://github.com/k3s-io/k3s/issues/3117)。

K3s包含一个已知可用且经过测试能够正常工作的iptables版本（v1.8.8）。你可以在启动K3s时使用`--prefer-bundled-bin`选项，或从操作系统中卸载iptables/nftables软件包，让K3s使用其捆绑的iptables版本。

### Rootless模式

以Rootless模式运行K3s是一项实验性功能，存在若干[已知问题。](./advanced.md#known-issues-with-rootless-mode)
