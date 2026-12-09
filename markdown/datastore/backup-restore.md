---
title: 备份与恢复
---

K3s的备份和恢复方式取决于所使用的数据存储类型。

:::warning
除了备份数据存储本身，还必须备份位于`/var/lib/rancher/k3s/server/token`的服务器令牌文件。
从备份恢复时，必须恢复此文件，或者将其值传入`--token`选项。
如果恢复时没有使用相同的令牌值，快照将无法使用，因为此令牌用于加密数据存储本身内部的机密数据。
:::

## 使用SQLite进行备份与恢复

备份或恢复SQLite数据存储不需要任何特殊命令。 

* 要备份SQLite数据存储，请复制`/var/lib/rancher/k3s/server/db/`。
* 要恢复SQLite数据存储，请恢复`/var/lib/rancher/k3s/server/db`的内容（以及上文提到的令牌）。

## 使用外部数据存储进行备份与恢复

使用外部数据存储时，备份和恢复操作在K3s之外处理。数据库管理员需要备份外部数据库，或从快照或转储文件中恢复数据库。

建议配置数据库以定期创建快照。

有关创建数据库快照以及使用快照恢复数据库的详细信息，请参阅数据库的官方文档：

- [MySQL官方文档](https://dev.mysql.com/doc/refman/8.0/en/replication-snapshot-method.html)
- [PostgreSQL官方文档](https://www.postgresql.org/docs/8.3/backup-dump.html)
- [etcd官方文档](https://etcd.io/docs/latest/op-guide/recovery/)

## 使用嵌入式etcd数据存储进行备份与恢复

有关在嵌入式etcd数据存储上执行备份和恢复操作的信息，请参阅[`k3s etcd-snapshot`命令文档](../cli/etcd-snapshot.md)。
