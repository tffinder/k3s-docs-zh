---
title: token
---

# k3s token

K3s使用令牌来保护节点加入过程，并加密持久化到数据存储中的机密信息。令牌使待加入节点能够验证集群身份，也使集群能够验证该节点身份。

## 令牌格式

K3s令牌可以采用安全格式或短格式。建议使用安全格式，因为它允许客户端在发送凭据之前，验证其正在加入的集群的身份。

### 安全格式

安全令牌格式（有时也称为“完整”令牌）包含以下部分：

`<prefix><cluster CA hash>::<credentials>`

* `prefix`：固定的`K10`前缀，用于标识令牌格式
* `cluster CA hash`：集群Server CA证书的哈希，用于让待加入节点验证Server身份。  
  * 对于自签名CA证书，这是磁盘上存储的PEM格式证书的SHA256校验和。  
  * 对于自定义CA证书，这是根证书DER编码的SHA256校验和，通常称为证书指纹。
* `credentials`：用于向集群验证待加入节点身份的用户名和密码，或持有者令牌。

#### TLS引导

指定安全令牌后，待加入节点会在传输凭据之前执行以下步骤，以验证其所连接的Server的身份：
1. 在禁用TLS验证的情况下，从要加入的Server上的`/cacerts`下载CA证书包。
2. 按照上述方式计算CA证书的SHA256哈希。
3. 将计算出的SHA256哈希与令牌中的哈希进行比较。
4. 如果哈希匹配，则验证Server所提供的证书能否通过该Server的CA证书包验证。
5. 如果Server证书有效，则根据令牌类型，使用基本身份验证或持有者令牌身份验证提供凭据，以加入集群。

### 短格式

短令牌格式仅包含用于向集群验证待加入节点身份的密码或持有者令牌。

如果使用短令牌，待加入节点会隐式信任Server提供的CA证书包；TLS引导过程中的第2至4步将被跳过。初始连接可能遭受[中间人](https://en.wikipedia.org/wiki/Man-in-the-middle_attack)攻击。

## 令牌类型

K3s支持三种类型的令牌。默认情况下仅Server令牌可用，其他令牌类型必须由管理员配置或创建。

类型      | CLI选项      | 环境变量
--------- | --------------- | --------------------
Server    | `--token`       | `K3S_TOKEN`
Agent     | `--agent-token` | `K3S_AGENT_TOKEN`
引导 | `n/a`           | `n/a`

### Server令牌

启动集群中的第一个Server时，如果未提供令牌，则会使用随机密码创建一个令牌。Server令牌始终以安全格式写入`/var/lib/rancher/k3s/server/token`。

Server令牌可用于将Server节点和Agent节点加入集群。任何能够访问Server令牌的人，实际上都拥有集群的完整管理员权限。应妥善保护此令牌。

Server令牌还用作[PBKDF2](https://en.wikipedia.org/wiki/PBKDF2)口令，用于加密持久化到数据存储中的机密信息，这些信息称为引导数据。引导数据对于设置新Server节点或从快照恢复至关重要。因此，必须将令牌与集群数据存储本身一起备份。

:::warning
除非使用自定义CA证书，否则启动集群中的第一个Server时，只能使用短格式（仅密码）令牌。这是因为只有在Server生成自签名集群CA证书之后，才能确定集群CA哈希。
:::

有关使用自定义CA证书的更多信息，请参阅[`k3s certificate`文档](./certificate.md)。  
有关备份集群的更多信息，请参阅[备份与恢复](../datastore/backup-restore.md)文档。

### Agent令牌

默认情况下，Agent令牌与Server令牌相同。可以在集群启动之前或之后，通过更改集群中所有Server上的CLI选项或环境变量来设置Agent令牌。Agent令牌与Server令牌类似，都是静态配置的，并且不会过期。

Agent令牌以安全格式写入`/var/lib/rancher/k3s/server/agent-token`。如果未指定Agent令牌，此文件将是指向Server令牌的链接。

### 引导令牌

K3s支持动态生成、自动过期的Agent[引导令牌](https://kubernetes.io/docs/reference/access-authn-authz/bootstrap-tokens/)。

## k3s token

k3s token CLI工具用于处理：
* 引导令牌的生命周期，使用与`kubeadm token`引导令牌相同的生成和验证代码。请注意，这两个CLI类似。
* Server令牌的轮换

```
NAME:
   k3s token - Manage tokens

USAGE:
   k3s token command [command options] [arguments...]

COMMANDS:
   create    Create bootstrap tokens on the server
   delete    Delete bootstrap tokens on the server
   generate  Generate and print a bootstrap token, but do not create it on the server
   list      List bootstrap tokens on the server
   rotate    Rotate original server token with a new server token

OPTIONS:
   --help, -h  show help
```

#### `k3s token create [token]`

创建新令牌。`[token]`是要写入的实际令牌，由`k3s token generate`生成。如果未提供令牌，将随机生成一个。

包含集群CA哈希的安全格式令牌将写入标准输出。应保存此命令的输出，因为令牌的机密部分无法再次显示。

标志 | 说明
---- | ----
`--data-dir` value    | 保存状态的文件夹（默认值：/var/lib/rancher/k3s，非root用户则为$\{HOME\}/.rancher/k3s）
`--kubeconfig` value  | 要连接的Server [$KUBECONFIG]
`--description` value | 对此令牌用途的人类可读说明
`--groups` value      | 使用此令牌进行身份验证时，令牌所代表的额外组。（默认值：默认值："system:bootstrappers:k3s:default-node-token"）
`--ttl` value         | 令牌被自动删除前的持续时间（例如1s、2m、3h）。如果设置为'0'，令牌将永不过期（默认值：24h0m0s）
`--usages` value      | 描述此令牌的可用用途。（默认值："signing,authentication"）

#### `k3s token delete`

删除一个或多个令牌。可以提供完整令牌，也可以仅提供令牌ID。

标志 | 说明
---- | ----
`--data-dir` value   | 用于保存状态的目录（默认：/var/lib/rancher/k3s；非root用户则为$\{HOME\}/.rancher/k3s）
`--kubeconfig` value |要连接的服务器 [$KUBECONFIG]

#### `k3s token generate`

生成一个随机引导令牌。

你不一定要使用此命令来生成令牌。也可以自行生成，只要符合`[a-z0-9]{6}.[a-z0-9]{16}`格式即可，其中第一部分是令牌ID，第二部分是密钥。

标志 | 说明
---- | ----
`--data-dir` value   | 用于保存状态的目录（默认：/var/lib/rancher/k3s；非root用户则为$\{HOME\}/.rancher/k3s）
`--kubeconfig` value | 要连接的服务器 [$KUBECONFIG]

#### `k3s token list`

列出引导令牌，显示其ID、描述以及剩余生存时间。

标志 | 说明
---- | ----
`--data-dir` value   | 用于保存状态的目录（默认：/var/lib/rancher/k3s；非root用户则为$\{HOME\}/.rancher/k3s）
`--kubeconfig` value | 要连接的服务器 [$KUBECONFIG]
`--output` value     | 输出格式。有效选项：text、json（默认："text"）

#### `k3s token rotate`

使用新的服务器令牌轮换原有的服务器令牌。运行此命令后，所有服务器以及最初使用旧令牌加入的所有代理都必须使用新令牌重启。

如果不指定新令牌，系统会为你生成一个。

 标志 | 描述                                                                                
 ---- | ----
`--data-dir` value   | 用于保存状态的目录（默认：/var/lib/rancher/k3s；非root用户则为$\{HOME\}/.rancher/k3s）
`--kubeconfig` value | 要连接的服务器 [$KUBECONFIG]     
`--server` value     | 要连接的服务器（默认："https://127.0.0.1:6443"）[$K3S_URL]                                                    
`--token` value      | 用于将服务器或代理加入集群的现有令牌 [$K3S_TOKEN]                   
`--new-token` value  | 用于替换现有令牌的新令牌   

:::warning
使用轮换前创建的快照恢复集群时，需要提供旧的服务器令牌
:::
