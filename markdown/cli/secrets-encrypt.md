---
title: secrets-encrypt
---

# k3s secrets-encrypt

K3s支持启用Secret静态加密。有关更多信息，请参阅[Secret加密](../security/secrets-encryption.md)。

## Secret加密工具

K3s包含CLI工具`secrets-encrypt`，可以自动控制以下操作：

- 禁用/启用Secret加密
- 添加新的加密密钥
- 轮换和删除加密密钥
- 重新加密Secret

:::warning
未按照正确流程轮换加密密钥可能导致集群永久损坏。请谨慎操作。
:::

### 加密密钥轮换

<Tabs groupId="se" queryString>
<TabItem value="Single-Server" default>
要在单Server集群上轮换Secret加密密钥：

1. 使用`--secrets-encryption`标志启动K3s Server

2. 轮换Secret加密密钥
    ```
    k3s secrets-encrypt rotate-keys
    ```

3. 等待重新加密完成。查看Server日志，或等待以下状态：
    ```bash
    $ k3s secrets-encrypt status
    Encryption Status: Enabled
    Current Rotation Stage: reencrypt_finished
    ```

</TabItem>
<TabItem value="High-Availability">

为简洁起见，将这些Server称为S1、S2、S3。

要在高可用部署中轮换Secret加密密钥：

1. 使用`--secrets-encryption`标志启动全部三个K3s Server。 

2. 在S1上轮换Secret加密密钥

    ```bash
    k3s secrets-encrypt rotate-keys
    ```

3. 等待重新加密完成。查看Server日志，或等待以下状态：
    ```bash
    $ k3s secrets-encrypt status
    Encryption Status: Enabled
    Current Rotation Stage: reencrypt_finished
    ```
    :::info
    K3s每秒会重新加密约5个Secret。包含大量Secret的集群可能需要几分钟才能完成重新加密。你可以在Server日志中跟踪进度。
    ::: 

4. 使用相同参数在S1上重启K3s。如果K3s作为服务运行：
    ```bash
    # If using systemd
    systemctl restart k3s
    # If using openrc
    rc-service k3s restart
    ```

5. S1启动后，在S2和S3上重启K3s


</TabItem>
</Tabs>

### 在现有集群上启用Secret加密

:::info 版本限制
自2026年3月发布的版本起可用：v1.33.10+k3s1、v1.34.6+k3s1、v1.35.3+k3s1
:::

当集群启动时未使用`--secrets-encryption`，而你希望稍后启用Secret加密时，请使用此流程。

<Tabs groupId="se" queryString>
<TabItem value="Single-Server" default>

1. 确认当前已禁用加密

    ```bash
    $ k3s secrets-encrypt status 
    Encryption Status: Disabled, no configuration file found
    ```

2. 在Server上启用Secret加密

    ```bash
    k3s secrets-encrypt enable
    ```

3. 修改Server参数/配置并添加`--secrets-encryption`。重启Server。

4. 确认状态显示加密已禁用，但处于`start`阶段

    ```bash
    $ k3s secrets-encrypt status
    Encryption Status: Disabled
    Current Rotation Stage: start
    Server Encryption Hashes: All hashes match
    ```

5. 轮换密钥，为新Secret启用加密

    ```bash
    k3s secrets-encrypt rotate-keys
    ```

6. 使用相同参数重启Server

7. 确认已启用加密

    ```bash
    $ k3s secrets-encrypt status
    Encryption Status: Enabled
    Current Rotation Stage: reencrypt_finished
    Server Encryption Hashes: All hashes match
    ```

</TabItem>
<TabItem value="High-Availability">

为简洁起见，将这些Server称为S1、S2、S3。

1. 确认当前已禁用加密

    ```bash
    k3s secrets-encrypt status
    Encryption Status: Disabled, no configuration file found
    ```

2. 在S1上启用Secret加密

    ```bash
    k3s secrets-encrypt enable
    ```

3. 使用`--secrets-encryption`重启所有Server

4. 确认状态显示加密已禁用，但处于`start`阶段，并且所有Server的哈希均匹配

    ```bash
    k3s secrets-encrypt status
    Encryption Status: Disabled
    Current Rotation Stage: start
    Server Encryption Hashes: All hashes match
    ```

5. 在S1上轮换密钥，为新Secret启用加密

    ```bash
    k3s secrets-encrypt rotate-keys
    ```

6. 使用相同参数重启所有Server

7. 确认已启用加密

    ```bash
    k3s secrets-encrypt status
    Encryption Status: Enabled
    Current Rotation Stage: reencrypt_finished
    Server Encryption Hashes: All hashes match
    ```

</TabItem>
</Tabs>

### 旧版加密密钥轮换

:::tip 新流程
如果使用K3s v1.30+版本，建议改用[加密密钥轮换](#encryption-key-rotation)流程。
:::

<Tabs groupId="se" queryString>
<TabItem value="Single-Server" default>

要在单Server集群上轮换Secret加密密钥：

1. 使用`--secrets-encryption`标志启动K3s Server

2. 准备

    ```bash
    k3s secrets-encrypt prepare
    ```

3. 终止K3s Server，然后使用相同参数将其重启。如果K3s作为服务运行：
    ```bash
    # If using systemd
    systemctl restart k3s
    # If using openrc
    rc-service k3s restart
    ```

4. 轮换

    ```bash
    k3s secrets-encrypt rotate
    ```

5. 终止K3s Server，然后使用相同参数将其重启
6. 重新加密
    :::info
    K3s每秒会重新加密约5个Secret。  
    包含大量Secret的集群可能需要几分钟才能完成重新加密。
    ::: 
    ```bash
    k3s secrets-encrypt reencrypt
    ``` 


</TabItem>
<TabItem value="High-Availability">

嵌入式数据库集群和外部数据库集群的步骤相同。为简洁起见，将这些Server称为S1、S2、S3。

要在高可用部署中轮换Secret加密密钥：

1. 使用`--secrets-encryption`标志启动全部三个K3s Server。
    :::note 注意事项
    - 虽然不是必需的，但建议你选定一个Server节点来运行`secrets-encrypt`命令。
    :::

2. 在S1上执行准备

    ```bash
    k3s secrets-encrypt prepare
    ```

3. 终止S1，然后使用相同参数将其重启。如果K3s作为服务运行：
    ```bash
    # If using systemd
    systemctl restart k3s
    # If using openrc
    rc-service k3s restart
    ```

4. S1启动后，终止并重启S2和S3

5. 在S1上执行轮换

    ```bash
    k3s secrets-encrypt rotate
    ```

6. 终止S1，然后使用相同参数将其重启
7. S1启动后，终止并重启S2和S3

8. 在S1上重新加密
    :::info
    K3s每秒会重新加密约5个Secret。  
    包含大量Secret的集群可能需要几分钟才能完成重新加密。
    :::
    ```bash
    k3s secrets-encrypt reencrypt
    ```

9. 终止S1，然后使用相同参数将其重启
10. S1启动后，终止并重启S2和S3

</TabItem>
</Tabs>

### 禁用/重新启用Secret加密
<Tabs groupId="se" queryString>
<TabItem value="Single-Server" default>

要在单节点集群上禁用Secret加密：

1. 禁用

    ```bash
    k3s secrets-encrypt disable
    ```

2. 终止K3s Server，然后使用相同参数将其重启。如果K3s作为服务运行：
    ```bash
    # If using systemd
    systemctl restart k3s
    # If using openrc
    rc-service k3s restart
    ```

3. 使用标志重新加密

    ```bash
    k3s secrets-encrypt reencrypt --force --skip
    ```

要在单节点集群上重新启用Secret加密：

1. 启用

    ```bash
    k3s secrets-encrypt enable
    ```

2. 终止K3s Server，然后使用相同参数将其重启

3. 使用标志重新加密

    ```bash
    k3s secrets-encrypt reencrypt --force --skip
    ```

</TabItem>
<TabItem value="High-Availability">

:::note
虽然不是必需的，但建议你选定一个Server节点来运行`secrets-encrypt`命令。
:::

为简洁起见，将这些Server称为S1、S2、S3。

要在高可用集群上禁用Secret加密：

1. 在S1上禁用

    ```bash
    k3s secrets-encrypt disable
    ```

2. 终止S1，然后使用相同参数将其重启。如果K3s作为服务运行：
    ```bash
    # If using systemd
    systemctl restart k3s
    # If using openrc
    rc-service k3s restart
    ```

3. S1启动后，终止并重启S2和S3


4. 在S1上使用标志重新加密

    ```bash
    k3s secrets-encrypt reencrypt --force --skip
    ```

要在高可用集群上重新启用Secret加密：

1. 在S1上启用

    ```bash
    k3s secrets-encrypt enable
    ```

2. 终止S1，然后使用相同参数将其重启
3. S1启动后，终止并重启S2和S3

4. 在S1上使用标志重新加密

    ```bash
    k3s secrets-encrypt reencrypt --force --skip
    ```

</TabItem>
</Tabs>

### Secret加密状态
secrets-encrypt工具包含一个`status`命令，可显示节点上Secret加密的当前状态信息。

以下是在单Server节点上运行该命令的示例：  
```bash
$ k3s secrets-encrypt status
Encryption Status: Enabled
Current Rotation Stage: start
Server Encryption Hashes: All hashes match

Active  Key Type  Name
------  --------  ----
 *      AES-CBC   aescbckey

```

以下是高可用集群中的另一个示例，此时已轮换密钥，但尚未重启Server：  
```bash
$ k3s secrets-encrypt status
Encryption Status: Enabled
Current Rotation Stage: rotate
Server Encryption Hashes: hash does not match between node-1 and node-2

Active  Key Type  Name
------  --------  ----
 *      AES-CBC   aescbckey-2021-12-10T22:54:38Z
        AES-CBC   aescbckey

```

各部分的详细说明如下：  

- __加密状态__：显示节点上的Secret加密是已禁用还是已启用  
- __当前轮换阶段__：指示节点上当前的轮换阶段。  
  阶段包括：`start`、`prepare`、`rotate`、`reencrypt_request`、`reencrypt_active`、`reencrypt_finished`  
- __Server加密哈希__：用于高可用集群，指示所有Server及其本地文件是否处于相同阶段。可以据此判断在进入下一阶段之前是否需要重启Server。在上面的高可用示例中，node-1和node-2的哈希不同，表明它们当前的加密配置不同。重启Server会同步它们的配置。
- __密钥表__：汇总节点上找到的Secret加密密钥的信息。  
  * __活动__：“*”表示当前用于Secret加密的密钥（如果有）。Kubernetes使用活动密钥来加密所有新Secret。
  * __密钥类型__：使用此工具的密钥支持`AES-CBC`和`secretbox`类型。有关更多信息，请参阅[此处。](https://kubernetes.io/docs/tasks/administer-cluster/encrypt-data/#providers)
  * __名称__：加密密钥的名称。  
