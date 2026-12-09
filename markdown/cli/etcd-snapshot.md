---
title: etcd-snapshot
---

# k3s etcd-snapshot

本页介绍如何使用`k3s etcd-snapshot` CLI工具管理etcd快照，以及如何从etcd快照恢复。

K3s etcd快照存储在节点文件系统上，也可以选择上传到兼容S3的对象存储，以用于灾难恢复场景。快照既可以按定期计划自动创建，也可以按需手动创建。`k3s etcd-snapshot` CLI工具提供了一组子命令，可用于创建、删除和管理快照。

| 子命令 | 说明 |
| ----------- | --------------- |
| delete      |  删除指定快照 |
| ls, list, l |  列出快照 |
| prune       |  移除超出所配置保留数量的快照 |
| save        |  触发按需etcd快照 |

有关etcd快照子命令的更多信息，请运行`k3s etcd-snapshot --help`。

## 创建快照

<Tabs groupId="snapshots">
<TabItem value="Scheduled">

默认启用定时快照，在系统时间00:00和12:00创建，**每个Server节点**在本地磁盘上保留5个快照。定时快照的名称以`etcd-snapshot`开头，后跟节点名称和时间戳。

以下选项用于控制定时快照的运行：

| 标志 | 说明 |
| ----------- | --------------- |
| `--etcd-disable-snapshots` | 禁用定时快照 |
| `--etcd-snapshot-name` | 设置etcd定时快照的基础名称。（默认值：`etcd-snapshot`） |
| `--etcd-snapshot-compress` | 压缩etcd快照 |
| `--etcd-snapshot-dir` | 保存数据库快照的目录。（默认位置：`${data-dir}/server/db/snapshots`） |
| `--etcd-snapshot-retention` | 每个Server节点上保留的本地快照数量（默认值：5） |
| `--etcd-snapshot-schedule-cron` |  以cron表达式指定的快照间隔时间。例如，每5小时为`0 */5 * * *`（默认值：`0 */12 * * *`） |

data-dir的值默认为`/var/lib/rancher/k3s`，可以通过设置`--data-dir`标志单独更改。

定时快照保存在Server的`--etcd-snapshot-dir`值所设置的路径中。如果你希望将它们复制到兼容S3的对象存储，请参阅[S3配置选项](#s3-compatible-object-store-support)。

</TabItem>
<TabItem value="On-demand">

可以通过运行`k3s etcd-snapshot save`命令手动保存快照。这些按需快照没有保留策略，用户需要使用`k3s etcd-snapshot delete`或`k3s etcd-snapshot prune`命令手动移除。按需快照的名称以`on-demand`开头，后跟节点名称和时间戳。

以下选项用于控制按需快照的运行：

| 标志 | 说明 |
| ----------- | --------------- |
| `--name` | 设置etcd按需快照的基础名称。（默认值：`on-demand`） |
| `--etcd-snapshot-compress` | 压缩etcd快照 |
| `--etcd-snapshot-dir` | 保存数据库快照的目录。（默认位置：`${data-dir}/server/db/snapshots`） |

data-dir的值默认为`/var/lib/rancher/k3s`，可以通过设置`--data-dir`标志单独更改。

`--name`标志只能在运行`k3s etcd-snapshot save`命令时设置。另外两个选项也可以放在`k3s server`的[配置文件](../installation/configuration.md#configuration-file)中

按需快照保存在Server的`--etcd-snapshot-dir`值所设置的路径中。如果你希望将它们复制到兼容S3的对象存储，请参阅[S3配置选项](#s3-compatible-object-store-support)

</TabItem>
</Tabs>


## 删除快照

当快照数量超出所配置的保留数量（默认值为5）时，定时快照将被自动删除。对于本地快照，保留策略**按每个Server节点**分别应用。最早的快照会最先移除。 

要手动删除定时快照或按需快照，可以使用`k3s etcd-snapshot delete`命令：

```bash
k3s etcd-snapshot delete <SNAPSHOT-NAME-1> <SNAPSHOT-NAME-2> ...
```

`prune`子命令会移除名称前缀匹配（默认为`on-demand`）且超出所配置保留数量的快照。它提供`--snapshot-retention`标志来设置保留数量。对于定时快照，此标志会覆盖默认保留策略。按需快照没有保留策略，因此必须设置此标志。

清理“on-demand”快照，将其保留数量减少为较小值：
```bash
k3s etcd-snapshot prune --snapshot-retention  <NUM-OF-SNAPSHOTS-TO-RETAIN>
```
清理“scheduled”快照，将其保留数量减少为较小值：
```bash
k3s etcd-snapshot prune --name etcd-snapshot --etcd-snapshot-retention <NUM-OF-SNAPSHOTS-TO-RETAIN>
```

## 兼容S3的对象存储支持

K3s支持将etcd快照复制到兼容S3的对象存储，以及从此类对象存储恢复etcd快照。按需快照和定时快照均支持S3。

| 标志 | 说明 |
| ----------- | --------------- |
| `--etcd-s3` | 启用备份到S3 |
| `--etcd-s3-endpoint` | S3端点URL |
| `--etcd-s3-endpoint-ca` | 用于连接S3端点的S3自定义CA证书 |
| `--etcd-s3-skip-ssl-verify` | 禁用S3 SSL证书验证 |
| `--etcd-s3-access-key` |  S3访问密钥 |
| `--etcd-s3-secret-key` | S3私有密钥 |
| `--etcd-s3-session-token` | S3会话令牌 |
| `--etcd-s3-bucket` | S3存储桶名称 |
| `--etcd-s3-bucket-lookup-type` | S3存储桶查找类型，可选值为'auto'、'dns'、'path'；未设置时默认为'auto' |
| `--etcd-s3-region` | S3区域/存储桶位置（可选）。默认为us-east-1 |
| `--etcd-s3-folder` | S3文件夹 |
| `--etcd-s3-retention` | 在所配置的区域、存储桶和前缀下保留的S3快照数量（默认值：`5`） |
| `--etcd-s3-proxy` | 连接S3时使用的代理服务器，会覆盖所有与代理相关的环境变量 |
| `--etcd-s3-insecure` | 禁止通过HTTPS访问S3 |
| `--etcd-s3-timeout` | S3超时时间（默认值：`5m0s`） |
| `--etcd-s3-config-secret` | 用于配置S3的kube-system命名空间中的Secret名称，仅在启用etcd-s3且未设置其他etcd-s3选项时使用 |

:::note
`--etcd-snapshot-retention`会在配置中未显式设置`--etcd-s3-retention`时为其赋值。两者的默认值相同，但**作用范围不同**，请参阅[S3保留策略](#s3-retention)。
:::


例如，以下展示了如何在S3中创建和删除按需etcd快照：

```shell-session
$ k3s etcd-snapshot --s3 --s3-bucket=test-bucket --s3-access-key=test --s3-secret-key=secret save
INFO[0155] Snapshot on-demand-server-0-1753178523 saved. 
INFO[0155] Snapshot on-demand-server-0-1753178523 saved. 

$ k3s etcd-snapshot --s3 --s3-bucket=test-bucket --s3-access-key=test --s3-secret-key=secret ls
Name                              Location                                                                          Size    Created
on-demand-server-0-1753178523     s3://test-bucket/test-folder/on-demand-server-0-1753178523                        5062688 2025-07-22T10:02:03Z
on-demand-server-0-1753178523     file:///var/lib/rancher/k3s/server/db/snapshots/on-demand-server-0-1753178523     5062688 2025-07-22T10:02:03Z

$ k3s etcd-snapshot --s3 --s3-bucket=test-bucket --s3-access-key=test --s3-secret-key=secret delete on-demand-server-0-1753178523
INFO[0000] Snapshot on-demand-server-0-1753178523 deleted.

$ k3s etcd-snapshot --s3 --s3-bucket=test-bucket --s3-access-key=test --s3-secret-key=secret ls
Name                              Location                                                                          Size    Created
```

### S3保留策略

K3s提供了用于S3保留策略的专用标志。它与本地快照保留策略的默认值相同，但**作用范围不同**：

| | 本地（`--etcd-snapshot-retention`） | S3（`--etcd-s3-retention`） |
| --- | --- | --- |
| 默认值 | `5` | `5` |
| 作用范围 | 每个Server/etcd节点：每个节点清理本地快照目录，使磁盘上保留的快照不超过N个 | 整个集群：每个节点清理所配置的S3存储桶及前缀，使保留的快照不超过N个，而不考虑对象由哪个节点上传 |

S3保留策略特意设计为不按节点分别应用。所有etcd节点都上传到同一个存储桶/文件夹；应用统一的全局数量限制，可防止节点被替换或移除时孤立快照不断累积。

**容量规划提示：**如果有`N`个etcd节点，每个快照计划周期通常会上传`N`个对象。若要在S3中保留约`C`个周期的快照，请将`--etcd-s3-retention`设置为约`N × C`（例如，3个etcd节点保留2个周期→保留数量为`6`）。

| 标志 | 说明 |
| ----------- | --------------- |
| `--etcd-s3-retention` | 在所配置的区域、存储桶和前缀下保留的S3快照数量（默认值：`5`） |

### S3配置Secret支持

K3s支持从Kubernetes Secret中读取etcd S3快照配置。
出于安全考虑，或者需要在不重启K3s的情况下轮换凭据时，相比将凭据硬编码在K3s CLI标志或配置文件中，这种方式可能更合适。
要通过Secret传递S3快照配置，请使用`--etcd-s3`和`--etcd-s3-config-secret=<SECRET-NAME>`启动K3s。
K3s启动时Secret可以不存在，但每次执行快照保存/列出/删除/清理操作时都会检查它。

恢复快照时无法使用S3配置Secret，因为恢复期间apiserver不可用，无法提供该Secret。
恢复存储在S3上的快照时，必须通过CLI传递S3配置。

:::note
仅传入`--etcd-s3`和`--etcd-s3-config-secret`标志即可启用该Secret。  
如果设置了任何其他S3配置标志，则会忽略该Secret。
:::

Secret中的键与上文列出的`--etcd-s3-*` CLI标志一一对应。
`etcd-s3-endpoint-ca`键接受PEM编码的CA证书包，也可以使用`etcd-s3-endpoint-ca-name`键指定`kube-system`命名空间中某个ConfigMap的名称，该ConfigMap包含一个或多个PEM编码的CA证书包。

```yaml
apiVersion: v1
kind: Secret
metadata:
  name: k3s-etcd-snapshot-s3-config
  namespace: kube-system
type: etcd.k3s.cattle.io/s3-config-secret
stringData:
  etcd-s3-endpoint: ""
  etcd-s3-endpoint-ca: ""
  etcd-s3-endpoint-ca-name: ""
  etcd-s3-skip-ssl-verify: "false"
  etcd-s3-access-key: "AWS_ACCESS_KEY_ID"
  etcd-s3-secret-key: "AWS_SECRET_ACCESS_KEY"
  etcd-s3-bucket: "bucket"
  etcd-s3-folder: "folder"
  etcd-s3-region: "us-east-1"
  etcd-s3-insecure: "false"
  etcd-s3-timeout: "5m"
  etcd-s3-proxy: ""
```

## 恢复快照

K3s恢复快照时会依次执行以下步骤：
1. 如果快照存储在S3上，则将文件下载到快照目录。
2. 如果快照已压缩，则将其解压缩。
3. 如果当前etcd数据库文件存在，则将其移动到`${data-dir}/server/db/etcd-old-$TIMESTAMP/`。
4. 将快照内容提取到磁盘，并验证校验和。
5. 启动etcd，并从集群中移除除当前节点之外的所有etcd集群成员。
6. 从数据存储中提取CA证书及其他机密数据，并写入磁盘以供后续使用。
7. 恢复完成，可以在执行恢复的Server上重启K3s并正常使用。
8. （可选）可以正常启动Agent和控制平面Server。 
9. （可选）移除旧数据库文件后，可以重启etcd Server，使其重新加入集群。

恢复快照时，无需使用与创建该快照时完全相同的K3s版本。
只要遵守Kubernetes[版本偏差策略](https://kubernetes.io/releases/version-skew-policy/#supported-component-upgrade-order)，也可以使用更高的补丁版本或次要版本。
不要恢复由过旧的K3s版本创建的快照，如果无法从该版本直接升级到当前版本，就不应恢复其快照。
这样做可能导致apiserver无法解码当前Kubernetes版本已不再支持的资源版本。

### 快照恢复步骤

请在下方选择与你的集群配置相符的选项卡。

<Tabs queryString="etcdsnap">
<TabItem value="Single Server" default>

1. 停止K3s服务：
    ```bash
    systemctl stop k3s
    ```

2. 运行`k3s server`，并使用`--cluster-reset`标志，以及用于指明待恢复快照路径的`--cluster-reset-restore-path`标志。
   如果快照存储在S3上，请提供S3配置标志（`--etcd-s3`、`--etcd-s3-bucket`等），并且只将快照的文件名作为恢复路径。

    :::note
    使用`--cluster-reset`标志而不指定要恢复的快照时，只会将etcd集群重置为单成员集群，而不会恢复快照。
    :::

    ```bash
    k3s server \
      --cluster-reset \
      --cluster-reset-restore-path=<PATH-TO-SNAPSHOT>
    ```

    **结果：**K3s恢复快照并重置集群成员关系，然后打印一条消息，表明已准备好重启：  
    `Managed etcd cluster membership has been reset, restart without --cluster-reset flag now.`

3. 再次启动K3s：
    ```bash
    systemctl start k3s
    ```
如果K3s配置文件中定义了etcd-s3备份配置，k3s恢复时会尝试从所配置的S3存储桶拉取快照文件。在这种情况下，`--cluster-reset-restore-path`参数只应传入快照文件名。如果存在etcd-s3备份配置，但要从本地快照文件恢复，请添加`--etcd-s3=false`参数，并在`--cluster-reset-restore-path`参数中传入本地快照文件的完整路径。

作为一种安全机制，K3s重置集群时会在`/var/lib/rancher/k3s/server/db/reset-flag`处创建一个空文件，防止用户意外连续执行多次集群重置。K3s正常启动时会删除此文件。

</TabItem>
<TabItem value="Multiple Servers">

本例中有3个Server，分别为`S1`、`S2`和`S3`。快照位于`S1`上。

1. 停止所有Server上的K3s：
    ```bash
    systemctl stop k3s
    ```

2. 在S1上运行`k3s server`，并使用`--cluster-reset`选项，以及用于指明待恢复快照路径的`--cluster-reset-restore-path`选项。
   如果快照存储在S3上，请提供S3配置标志（`--etcd-s3`、`--etcd-s3-bucket`等），并且只将快照的文件名作为恢复路径。

    :::note
    使用`--cluster-reset`标志而不指定要恢复的快照时，只会将etcd集群重置为单成员集群，而不会恢复快照。
    :::

    ```bash
    k3s server \
      --cluster-reset \
      --cluster-reset-restore-path=<PATH-TO-SNAPSHOT>
    ```

    **结果：**K3s恢复快照并重置集群成员关系，然后打印一条消息，表明已准备好重启：  
    `Managed etcd cluster membership has been reset, restart without --cluster-reset flag now.`  
    `Backup and delete ${datadir}/server/db on each peer etcd server and rejoin the nodes.`

3. 在S1上再次启动K3s：
    ```bash
    systemctl start k3s
    ```

4. 在S2和S3上删除数据目录`/var/lib/rancher/k3s/server/db/`：
    ```bash
    rm -rf /var/lib/rancher/k3s/server/db/
    ```

5. 在S2和S3上再次启动K3s，以加入恢复后的集群：
    ```bash
    systemctl start k3s
    ```

如果K3s配置文件中定义了etcd-s3备份配置，k3s恢复时会尝试从所配置的S3存储桶拉取快照文件。在这种情况下，`--cluster-reset-restore-path`参数只应传入快照文件名。如果存在etcd-s3备份配置，但要从本地快照文件恢复，请添加`--etcd-s3=false`参数，并在`--cluster-reset-restore-path`参数中传入本地快照文件的完整路径。

作为一种安全机制，K3s重置集群时会在`/var/lib/rancher/k3s/server/db/reset-flag`处创建一个空文件，防止用户意外连续执行多次集群重置。K3s正常启动时会删除此文件。

</TabItem>
</Tabs>

#### 恢复到新主机

可以将etcd快照恢复到创建快照时所用主机之外的其他主机上。此时，必须传入创建快照时原本使用的[Server令牌](token.md#server)，因为它用于解密快照内的引导数据。过程与上述相同，但需将第2步改为以下操作：

1. 在创建快照的节点上保存`/var/lib/rancher/k3s/server/token`的值。这就是第3步中的`<BACKED-UP-TOKEN-VALUE>`。

2. 将快照复制到新节点。该节点上的快照路径就是第3步中的`<PATH-TO-SNAPSHOT>`

3. 在第一个Server节点上使用以下命令开始从快照恢复：

```bash
k3s server \
  --cluster-reset \
  --cluster-reset-restore-path=<PATH-TO-SNAPSHOT>
  --token=<BACKED-UP-TOKEN-VALUE>
```
也可以在K3s配置文件中设置令牌值。


:::warning
1. etcd快照也包含Node资源。如果恢复到一组新节点，则需要手动删除集群中已不存在的所有旧节点。
2. 如果K3s配置文件中设置了令牌，请确保它与`<BACKED-UP-TOKEN-VALUE>`相同，否则k3s将无法启动。
:::

### 安全性

快照包含etcd数据存储的完整副本，以及集群证书颁发机构（CA）的证书和私钥。
如果启用了[Secret加密](secrets-encrypt.md)，快照还会包含Secret加密配置和密钥。
这些信息使用AES-256密钥加密，该密钥通过PBKDF2从Server的加入令牌派生而来。

管理员在备份或恢复快照时应注意以下事项：
* 任何能够说服你恢复其控制下快照的攻击者，都可以通过多种攻击途径获得对集群和节点的完全控制权——此时集群属于他们，而不再属于你。
* 任何持有etcd快照文件副本的攻击者，都可以提取所有未加密的Kubernetes资源。
* 任何同时持有etcd快照文件副本和Server加入令牌的攻击者，都可以提取已加密的资源以及集群CA的私钥。

存储在节点本地的快照通过常规Unix文件系统权限和访问控制进行保护。
建议管理员将快照安全地存储到支持存储桶访问控制、服务端加密和保留控制的兼容S3服务中。
管理员负责验证数据存储快照的完整性及其保管链。

## ETCDSnapshotFile自定义资源

可以使用任何Kubernetes客户端，通过列出或描述集群作用域的`ETCDSnapshotFile`资源来远程查看快照。
`k3s etcd-snapshot list`命令只显示当前节点可见的快照，而`ETCDSnapshotFile`资源会跟踪集群成员上存在的所有快照。

```shell-session
$ kubectl get etcdsnapshotfile
NAME                                             SNAPSHOTNAME                        NODE           LOCATION                                                                            SIZE      CREATIONTIME
local-on-demand-k3s-server-1-1730308816-3e9290   on-demand-k3s-server-1-1730308816   k3s-server-1   file:///var/lib/rancher/k3s/server/db/snapshots/on-demand-k3s-server-1-1730308816   2891808   2024-10-30T17:20:16Z
s3-on-demand-k3s-server-1-1730308816-79b15c      on-demand-k3s-server-1-1730308816   s3             s3://etcd/k3s-test/on-demand-k3s-server-1-1730308816                                2891808   2024-10-30T17:20:16Z
```

```shell-session
$ kubectl describe etcdsnapshotfile s3-on-demand-k3s-server-1-1730308816-79b15c
Name:         s3-on-demand-k3s-server-1-1730308816-79b15c
Namespace:
Labels:       etcd.k3s.cattle.io/snapshot-storage-node=s3
Annotations:  etcd.k3s.cattle.io/snapshot-token-hash: b4b83cda3099
API Version:  k3s.cattle.io/v1
Kind:         ETCDSnapshotFile
Metadata:
  Creation Timestamp:  2024-10-30T17:20:16Z
  Finalizers:
    wrangler.cattle.io/managed-etcd-snapshots-controller
  Generation:        1
  Resource Version:  790
  UID:               bec9a51c-dbbe-4746-922e-a5136bef53fc
Spec:
  Location:   s3://etcd/k3s-test/on-demand-k3s-server-1-1730308816
  Node Name:  s3
  s3:
    Bucket:           etcd
    Endpoint:         s3.example.com
    Prefix:           k3s-test
    Region:           us-east-1
    Skip SSL Verify:  true
  Snapshot Name:      on-demand-k3s-server-1-1730308816
Status:
  Creation Time:  2024-10-30T17:20:16Z
  Ready To Use:   true
  Size:           2891808
Events:
  Type    Reason               Age   From            Message
  ----    ------               ----  ----            -------
  Normal  ETCDSnapshotCreated  113s  k3s-supervisor  Snapshot on-demand-k3s-server-1-1730308816 saved on S3
```

## 限制快照目标位置

:::info 版本限制
快照限制功能自2026年10月发布的版本起可用：v1.37.2+k3s1、v1.36.6+k3s1、v1.35.10+k3s1、v1.34.13+k3s1
:::

默认情况下，K3s不会限制快照的存储位置或删除来源位置。
使用`k3s etcd-snapshot` CLI创建或删除快照时，可以将快照保存到主机上的任意路径或任意有效的S3端点，也可以从这些位置删除快照。
CLI会从Server配置中继承默认值，但可以通过CLI标志覆盖选项，以在自定义位置保存或删除快照。
CLI及其交互的服务端快照管理API均不会验证目标路径，也不会确认要删除的目标文件/对象是否确实为etcd快照。

希望限制快照管理操作（包括保存按需快照和删除现有快照）的管理员，可以使用`etcd-snapshot-restrictions`选项。
此选项通过禁止CLI标志覆盖服务端设置，对快照管理操作施加一项或多项限制。

| 值 | 效果 |
| ----- | ------ |
| `all` | 以下列出的所有效果。 |
| `snapshot-dir` | 禁止覆盖`etcd-snapshot-dir`，从而将本地快照的保存/删除操作限制在Server所配置的路径内。 |
| `s3-endpoint` | 禁止覆盖`etcd-s3-endpoint`，从而将S3快照的保存/删除操作限制为仅针对Server所配置的端点。 |
| `s3-bucket` | 禁止覆盖`etcd-s3-bucket`，从而将S3快照的保存/删除操作限制为仅针对Server所配置的存储桶。 |
| `s3-folder` | 禁止覆盖`etcd-s3-folder`，从而将S3快照的保存/删除操作限制为仅针对Server所配置的存储桶内前缀。 |
| `s3-proxy` | 禁止覆盖`etcd-s3-proxy`，从而将S3快照的保存/删除操作限制为在连接S3端点时使用Server所配置的HTTP代理。 |
