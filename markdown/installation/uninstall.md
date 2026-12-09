---
title: 卸载K3s
---

:::warning
卸载K3s可能导致数据丢失！
:::

如果你使用安装脚本安装了K3s，安装过程中已生成用于卸载K3s的脚本。

运行卸载脚本会停止K3s和所有正在运行的Pod，并删除本地集群数据存储、[本地存储](../add-ons/storage.md#setting-up-the-local-storage-provider)持久卷数据、节点配置以及所有脚本和CLI工具。
它不会删除外部数据存储中的任何数据，也不会删除Pod使用外部Kubernetes持久卷创建的数据。

如果你计划在卸载并重新安装后，让节点重新加入现有集群，请务必从集群中删除该节点，以确保节点密码Secret被移除。有关更多信息，请参阅[节点注册](../architecture.md#how-agent-node-registration-works)文档。

### 卸载服务器
要从服务器节点卸载K3s，请运行：

```bash
/usr/local/bin/k3s-uninstall.sh
```

### 卸载Agent
要从Agent节点卸载K3s，请运行：

```bash
/usr/local/bin/k3s-agent-uninstall.sh
```
