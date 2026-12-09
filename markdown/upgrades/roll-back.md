---
title: 回滚K3s
---

升级后，可以结合K3s二进制文件降级和数据存储恢复，回滚K3s的Kubernetes版本。所有类型的集群都可以执行回滚，包括使用单节点SQLite、外部数据存储或嵌入式etcd的集群。回滚到先前的Kubernetes次要版本时，必须拥有在目标Kubernetes次要版本上创建的数据存储快照。

:::warning
如果无法恢复数据库，就无法回滚到先前的次要版本。
:::

## 重要注意事项

- **备份：**升级之前，请确保拥有集群运行旧版K3s时创建的有效数据库快照或etcd快照。没有备份就无法回滚。
- **潜在的数据丢失：**`k3s-killall.sh`脚本会强制终止K3s进程，如果应用程序未正确关闭，可能导致数据丢失。
- **版本细节：**始终应在回滚前后验证K3s及各组件的版本。

## 回滚K3s集群

<Tabs>
<TabItem value='SQLite' default>

使用SQLite数据库时，要回滚K3s集群，请使用备份数据库时创建的`.db`文件副本替换当前的`.db`文件。

</TabItem>

<TabItem value='Embedded etcd'>

使用嵌入式etcd时，要回滚K3s集群，请执行以下步骤：

1. 如果集群正在运行且Kubernetes API可用，请通过驱逐所有节点上的Pod来优雅地停止工作负载：

    ```bash
    kubectl drain --ignore-daemonsets --delete-emptydir-data <NODE-ONE-NAME> <NODE-TWO-NAME> <NODE-THREE-NAME> ...
    ```

1. 在每个节点上，停止K3s服务和所有正在运行的Pod进程：

    ```bash
    k3s-killall.sh
    ```

1. 在每个节点上，将K3s二进制文件回滚到先前版本，但*不要*启动K3s。

    - 可访问互联网的集群：

      - Server节点：

        ```bash
        curl -sfL https://get.k3s.io | INSTALL_K3S_VERSION=vX.Y.Zk3s1 INSTALL_K3S_EXEC="server" INSTALL_K3S_SKIP_START="true" sh -
        ```

      - Agent节点：

        ```bash
        curl -sfL https://get.k3s.io | INSTALL_K3S_VERSION=vX.Y.Zk3s1 INSTALL_K3S_EXEC="agent" INSTALL_K3S_SKIP_START="true" sh -
        ```

    - 离线集群：

      - 下载安装产物，并在本地运行[安装脚本](../installation/airgap.md#2-install-k3s)。运行安装脚本时添加环境变量`INSTALL_K3S_SKIP_START="true"`，以防止K3s启动。

1. 在第一个Server节点上，或者在其[K3s配置文件](../installation/configuration.md)中不包含`server:`条目的节点上，开始恢复集群。有关更多信息，请参阅[快照恢复步骤](../cli/etcd-snapshot.md#snapshot-restore-steps)：

    ```bash
    k3s server --cluster-reset --cluster-reset-restore-path=<PATH-TO-SNAPSHOT>
    ```

    :::warning
    此操作将覆盖etcd数据存储中的所有数据。恢复之前，请验证快照的完整性。请注意，大型快照可能需要很长时间才能恢复。
    :::

1. 在第一个Server节点上启动K3s服务：

    ```bash
    systemctl start k3s
    ```

1. 在其他Server节点上，移除K3s数据库目录：

    ```bash
    rm -rf /var/lib/rancher/k3s/server/db
    ```

1. 在其他Server节点上启动K3s服务：

    ```bash
    systemctl start k3s
    ```

1. 在所有Agent节点上启动K3s服务：

    ```bash
    systemctl start k3s
    ```

1. 使用`systemctl status k3s`验证K3s服务状态。

</TabItem>

<TabItem value='External Database'>

使用外部数据库（例如PostgreSQL、MySQL）时，要回滚K3s集群，请执行以下步骤：

1. 如果集群正在运行且Kubernetes API可用，请通过驱逐所有节点上的Pod来优雅地停止工作负载：

    ```bash
    kubectl drain --ignore-daemonsets --delete-emptydir-data <NODE-ONE-NAME> <NODE-TWO-NAME> <NODE-THREE-NAME> ...
    ```

    :::note

    此过程可能会中断正在运行的应用程序。

    :::

1. 在每个节点上，停止K3s服务和所有正在运行的Pod进程：

    ```bash
    k3s-killall.sh
    ```

1. 恢复升级K3s之前创建的数据库快照，并验证数据库的完整性。例如，如果使用PostgreSQL，请运行以下命令：

    ```bash
    pg_restore -U <DB-USER> -d <DB-NAME> <BACKUP-FILE>
    ```

1. 在每个节点上，将K3s二进制文件回滚到先前版本。

    - 可访问互联网的集群：
      - Server节点：

        ```bash
        curl -sfL https://get.k3s.io | INSTALL_K3S_VERSION=vX.Y.Zk3s1 INSTALL_K3S_EXEC="server" sh -
        ```

      - Agent节点：

        ```bash
        curl -sfL https://get.k3s.io | INSTALL_K3S_VERSION=vX.Y.Zk3s1 INSTALL_K3S_EXEC="agent" sh -
        ```

    - 离线集群：

      - 下载安装产物，并在本地运行[安装脚本](../installation/airgap.md#2-install-k3s)。安装后，使用`k3s --version`验证K3s版本，并重新应用升级前使用的所有自定义配置。

1. 在每个节点上启动K3s服务：

    ```bash
    systemctl start k3s
    ```

1. 使用`systemctl status k3s`验证K3s服务状态。

</TabItem>
</Tabs>

## 验证

回滚后，请验证以下内容：

- K3s版本：`k3s --version`
- Kubernetes集群健康状况：`kubectl get nodes`
- 应用程序功能。
- 检查K3s日志中是否有错误。
