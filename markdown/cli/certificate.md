---
title: 证书
---

# k3s certificate

## 客户端和服务器证书

K3s客户端和服务器证书自签发之日起有效期为365天。
每次K3s启动时，都会自动续期所有已过期或距离过期不足120天的证书。
此续期操作会复用现有密钥，并延长现有证书的有效期。
如果你希望生成新的证书和密钥，而不是延长现有证书的有效期，请使用下文介绍的[`rotate`](#rotating-client-and-server-certificates)子命令。

当证书距离过期不足120天时，会创建一个`reason: CertificateExpirationWarning`的Kubernetes警告事件，并与使用该证书的Node关联。

在2025年5月发布版本（v1.33.1+k3s1、v1.32.5+k3s1、v1.31.9+k3s1、v1.30.13+k3s1）之前，告警和轮换是在距离过期90天时触发，而不是120天。

### 检查过期日期

:::info 版本限制
从2025年1月发布的以下版本起，输出格式可配置：v1.32.0+k3s1、v1.31.5+k3s1、v1.30.9+k3s1、v1.30.13+k3s1<br/>
从2025年5月发布的以下版本起，提供了包含更多信息的新格式：v1.33.1+k3s1、v1.32.5+k3s1、v1.31.9+k3s1、v1.29.13+k3s1
:::

要检查节点证书及其过期日期，请使用`k3s certificate check --output table`：

```bash
FILENAME                    SUBJECT                     USAGES       EXPIRES                  RESIDUAL TIME   STATUS
--------                    -------                     ------       -------                  -------------   ------
client-kube-proxy.crt       system:kube-proxy           ClientAuth   Jun 09, 2026 10:17 UTC   1 year          OK
client-kube-proxy.crt       k3s-client-ca@1749464211    CertSign     Jun 07, 2035 10:16 UTC   10 years        OK
client-kubelet.crt          system:node:ip-10-11-0-14   ClientAuth   Jun 09, 2026 10:17 UTC   1 year          OK
client-kubelet.crt          k3s-client-ca@1749464211    CertSign     Jun 07, 2035 10:16 UTC   10 years        OK
serving-kubelet.crt         ip-10-11-0-14               ServerAuth   Jun 09, 2026 10:17 UTC   1 year          OK
serving-kubelet.crt         k3s-server-ca@1749464211    CertSign     Jun 07, 2035 10:16 UTC   10 years        OK
client-k3s-controller.crt   system:k3s-controller       ClientAuth   Jun 09, 2026 10:17 UTC   1 year          OK
client-k3s-controller.crt   k3s-client-ca@1749464211    CertSign     Jun 07, 2035 10:16 UTC   10 years        OK
```

:::info 同一证书出现两次
每个证书文件（FILENAME列）至少包含两个证书：叶证书（或终端实体证书），即客户端/服务器证书；所有中间证书颁发机构证书；以及根证书颁发机构证书。
:::

如果输出不符合预期，请确保使用`--data-dir`标志指定了正确的数据目录（如果使用自定义数据目录），或使用`--debug`标志获取检查过程的额外输出。

### 轮换客户端和服务器证书

要手动轮换客户端和服务器证书，请使用`k3s certificate rotate`子命令：

```bash
# Stop K3s
systemctl stop k3s

# Rotate certificates
k3s certificate rotate

# Start K3s
systemctl start k3s
```

可以通过指定证书名称，轮换单个证书或一个证书列表：

```bash
k3s certificate rotate --service <SERVICE>,<SERVICE>
```

可以轮换以下证书：`admin`、`api-server`、`controller-manager`、`scheduler`、`k3s-controller`、`k3s-server`、`cloud-controller`、`etcd`、`auth-proxy`、`kubelet`、`kube-proxy`。

## 证书颁发机构（CA）证书

Kubernetes需要多个CA证书才能正常运行。有关Kubernetes如何使用CA证书的更多信息，请参阅Kubernetes的[PKI证书和要求](https://kubernetes.io/docs/setup/best-practices/certificates/#all-certificates)文档。

默认情况下，K3s在第一个server节点启动期间生成自签名CA证书。这些CA证书自签发之日起有效期为10年，并且不会自动续期。

权威CA证书和密钥存储在数据存储的bootstrap键中，使用[server令牌](token.md#server)作为PBKDF2口令，通过AES256-GCM和HMAC-SHA1加密。
K3s server启动期间，会将CA证书和密钥的副本提取到磁盘。
任何server都可以在节点加入集群时为其生成叶证书，Kubernetes的[Certificates API](https://kubernetes.io/docs/reference/access-authn-authz/certificate-signing-requests/)控制器也可以在运行时签发额外的证书。

要轮换CA证书和密钥，请使用`k3s certificate rotate-ca`命令。
此命令会执行完整性检查，确认更新后的证书和密钥可用。
如果更新后的数据符合要求，则会更新数据存储中已加密的bootstrap键，并在下次K3s启动时使用新的证书和密钥。
如果验证证书和密钥时遇到问题，会向系统日志报告错误，并取消操作，不做任何更改。

### 使用自定义CA证书

#### 关于重复使用CA的注意事项

:::warning
不建议在多个集群之间共享根CA或中间CA，也不建议将现有私有CA用作集群CA。
:::

当多个集群共享同一个信任根时，由其中一个集群签发的任何客户端或服务器证书，也会受到所有其他集群的信任，因为所有证书的证书链都追溯到同一个信任锚，即共同的根证书颁发机构。
这意味着，任何拥有某个集群的有效客户端证书（或kubeconfig）的用户，也能够向其他集群进行身份验证，而与该客户端用户或组匹配的任何RBAC规则，也会在那些其他集群中应用。
同样，由一个集群签发的服务器证书，也会受到所有其他集群，以及信任该根CA的所有其他基础设施或客户端的信任。

Kubernetes不支持使用证书吊销列表。
如果你因任何原因需要吊销证书（例如管理员的kubeconfig泄露），则必须完全替换集群的证书颁发机构，才能使该证书的信任失效。

#### 使用自定义CA证书

如果在集群中第一个Server首次启动时，在正确的位置找到了CA证书和密钥，则会跳过CA证书的自动生成。

用于预先创建所需证书和密钥的示例脚本位于[K3s仓库的`contrib/util/generate-custom-ca-certs.sh`](https://github.com/k3s-io/k3s/blob/main/contrib/util/generate-custom-ca-certs.sh)。
此脚本应在首次启动K3s之前运行，它会创建一整套由共同的根CA证书和中间CA证书签名的叶级CA证书。
如果你已有根CA或中间CA，可以使用此脚本（或在此脚本基础上进行修改）来创建正确的CA证书，从而为K3s集群配置以现有颁发机构为信任根的PKI。

自定义证书颁发机构文件必须放置在`/var/lib/rancher/k3s/server/tls`中。需要以下文件：
* `server-ca.crt`
* `server-ca.key`
* `client-ca.crt`
* `client-ca.key`
* `request-header-ca.crt`
* `request-header-ca.key`  
  *// 注意：即使未使用嵌入式etcd，也需要etcd文件。*
* `etcd/peer-ca.crt`  
* `etcd/peer-ca.key`
* `etcd/server-ca.crt`
* `etcd/server-ca.key`  
  *// 注意：这是用于签署服务账户令牌的私钥。它没有对应的证书。*
* `service.key`

#### 自定义CA拓扑

示例脚本生成的自定义CA证书具有以下拓扑：

```mermaid
graph TD
  root("Root CA")
  intermediate("Intermediate CA")
  server-ca("Server CA")
  client-ca("Client CA")
  request-header-ca("API Aggregation CA")
  etcd-peer-ca("etcd Peer CA")
  etcd-server-ca("etcd Server CA")

  root-hash>"Join token CA hash"]

  kube-server-certs[["Kubernetes servers<br/>(control-plane and kubelet listeners)"]]
  kube-client-certs[["Kubernetes clients<br/>(apiserver and kubelet clients)"]]
  request-header-certs[["Kubernetes API aggregation<br/>(apiserver proxy client)"]]
  etcd-peer-certs[["etcd peer client/server<br/>(etcd replication)"]]
  etcd-server-certs[["etcd client/server certificates<br/>(Kubernetes <-> etcd)"]]

  root -.-|SHA256| root-hash
  root ---> intermediate
  intermediate --> server-ca ==> kube-server-certs
  intermediate --> client-ca ==> kube-client-certs
  intermediate --> request-header-ca ==> request-header-certs
  intermediate --> etcd-peer-ca ==> etcd-peer-certs
  intermediate --> etcd-server-ca ==> etcd-server-certs
```

#### 使用示例脚本

:::info 重要
如果你想使用示例脚本通过现有根CA签署集群CA证书，必须在运行脚本之前将根CA文件和中间CA文件放入目标目录。
如果这些文件不存在，脚本将创建新的根CA证书和中间CA证书。
:::

如果你只想使用现有根CA证书，请提供以下文件：
* `root-ca.pem`
* `root-ca.key`

如果你想使用现有根CA证书和中间CA证书，请提供以下文件：
* `root-ca.pem`
* `intermediate-ca.pem`
* `intermediate-ca.key`

示例脚本会将提供的CA用作所有集群CA证书包的信任根，包括服务端、客户端、API聚合以及etcd对等成员/服务端。
对于高级用例，例如仅对选定的证书包使用所提供的CA，或对不同证书包使用不同的CA，应修改示例脚本以满足组织的特定需求。

要在启动K3s之前使用示例脚本生成自定义证书和密钥，请运行以下命令：
```bash
# Create the target directory for cert generation.
mkdir -p /var/lib/rancher/k3s/server/tls

# Copy your root CA cert and intermediate CA cert+key into the correct location for the script.
# For the purposes of this example, we assume you have existing root and intermediate CA files in /etc/ssl.
# If you do not have an existing root and/or intermediate CA, the script will generate them for you.
cp /etc/ssl/certs/root-ca.pem /etc/ssl/certs/intermediate-ca.pem /etc/ssl/private/intermediate-ca.key /var/lib/rancher/k3s/server/tls

# Generate custom CA certs and keys.
curl -sL https://github.com/k3s-io/k3s/raw/main/contrib/util/generate-custom-ca-certs.sh | bash -
```

如果命令成功完成，你就可以首次安装和/或启动K3s。
如果脚本生成了根CA文件和/或中间CA文件，你应该备份这些文件，以便今后需要轮换CA证书时能够重复使用。

### 轮换自定义CA证书

要轮换自定义CA证书，请使用`k3s certificate rotate-ca`子命令。
必须先将更新后的文件暂存到临时目录中，再将其加载到数据存储中，并在所有节点上重启k3s，以使用更新后的证书。

:::warning
不得覆盖`/var/lib/rancher/k3s/server/tls`中当前正在使用的数据。  
将更新后的证书和密钥暂存到单独的目录中。
:::

对于使用自定义CA证书启动的集群，只要使用相同的根CA，就可以在不中断服务的情况下续期或轮换CA证书和密钥。

如果需要新的根CA，轮换将导致服务中断。必须使用`k3s certificate rotate-ca --force`选项；所有通过[安全令牌](token.md#secure)加入的节点（包括Server）都需要重新配置，以使用新的令牌值；Pod也需要重启，以信任新的根CA。

#### 使用示例脚本

上文链接的`generate-custom-ca-certs.sh`示例脚本也可以用来在新的临时目录中生成更新后的证书，只需将文件复制到正确位置并设置`DATA_DIR`环境变量即可。
要使用示例脚本生成更新后的证书和密钥，请运行以下命令：
```bash
# Create a temporary directory for cert generation.
mkdir -p /opt/k3s/server/tls

# Copy your root CA cert and intermediate CA cert+key into the correct location for the script.
# Non-disruptive rotation requires the same root CA that was used to generate the original certificates.
# If the original files are still in the data directory, you can just run:
cp /var/lib/rancher/k3s/server/tls/root-ca.* /var/lib/rancher/k3s/server/tls/intermediate-ca.* /opt/k3s/server/tls

# Copy the current service-account signing key, so that existing service-account tokens are not invalidated.
cp /var/lib/rancher/k3s/server/tls/service.key /opt/k3s/server/tls

# Generate updated custom CA certs and keys.
curl -sL https://github.com/k3s-io/k3s/raw/main/contrib/util/generate-custom-ca-certs.sh | DATA_DIR=/opt/k3s bash -

# Load the updated CA certs and keys into the datastore.
k3s certificate rotate-ca --path=/opt/k3s/server
```

如果`rotate-ca`命令返回错误，请检查服务日志中的错误信息。
如果命令成功完成，请在集群中的所有节点上重启K3s，先重启Server，再重启Agent。

如果你使用了`--force`选项或更改了根CA，请确保所有通过[安全令牌](token.md#secure)加入的节点在重启之前已重新配置为使用新的令牌值。
令牌可能存储在`.env`文件、systemd单元或config.yaml中，具体取决于首次安装时节点的配置方式。

### 轮换自签名CA证书

要轮换K3s生成的自签名CA证书，请使用`k3s certificate rotate-ca`子命令。
必须先将更新后的文件暂存到临时目录中，再将其加载到数据存储中，并在所有节点上重启k3s，以使用更新后的证书。

:::warning
不得覆盖`/var/lib/rancher/k3s/server/tls`中当前正在使用的数据。  
将更新后的证书和密钥暂存到单独的目录中。
:::

如果集群使用默认的自签名CA证书启动，轮换将导致服务中断。所有通过[安全令牌](token.md#secure)加入的节点都需要重新配置，以信任新的CA哈希。
如果新的CA证书未由旧的CA证书交叉签名，你将需要使用`--force`选项跳过完整性检查，并且需要重启Pod以信任新的根CA。

#### 默认CA拓扑
默认的自签名CA证书具有以下拓扑：

```mermaid
graph TD
  server-ca("Server CA")
  client-ca("Client CA")
  request-header-ca("API Aggregation CA")
  etcd-peer-ca("etcd Peer CA")
  etcd-server-ca("etcd Server CA")

  root-hash>"Join token CA hash"]

  kube-server-certs[["Kubernetes servers<br/>(control-plane and kubelet listeners)"]]
  kube-client-certs[["Kubernetes clients<br/>(apiserver and kubelet clients)"]]
  request-header-certs[["Kubernetes API aggregation<br/>(apiserver proxy client)"]]
  etcd-peer-certs[["etcd peer client/server<br/>(etcd replication)"]]
  etcd-server-certs[["etcd client/server certificates<br/>(Kubernetes <-> etcd)"]]

  server-ca -.-|SHA256| root-hash
  server-ca ===> kube-server-certs
  client-ca ===> kube-client-certs
  request-header-ca ===> request-header-certs
  etcd-peer-ca ===> etcd-peer-certs
  etcd-server-ca ===> etcd-server-certs
```

轮换默认的自签名CA时，可以采用修改后的证书拓扑，引入中间CA以及由旧CA交叉签名的新根CA，从而在新旧CA之间保持连续的信任链：
```mermaid
graph TD
  server-ca-old("Server CA<br/>(old)")
  client-ca-old("Client CA<br/>(old)")
  request-header-ca-old("API Aggregation CA<br/>(old)")
  etcd-peer-ca-old("etcd Peer CA<br/>(old)")
  etcd-server-ca-old("etcd Server CA<br/>(old)")

  root-hash>"Join token CA hash"]

  server-ca-xsigned("Server CA<br/>(cross-signed)")
  client-ca-xsigned("Client CA<br/>(cross-signed)")
  request-header-ca-xsigned("API Aggregation CA<br/>(cross-signed)")
  etcd-peer-ca-xsigned("etcd Peer CA<br/>(cross-signed)")
  etcd-server-ca-xsigned("etcd Server CA<br/>(cross-signed)")

  server-ca-ssigned("Server CA<br/>(self-signed)")
  client-ca-ssigned("Client CA<br/>(self-signed)")
  request-header-ca-ssigned("API Aggregation CA<br/>(self-signed)")
  etcd-peer-ca-ssigned("etcd Peer CA<br/>(self-signed)")
  etcd-server-ca-ssigned("etcd Server CA<br/>(self-signed)")

  server-ca("Intermediate<br/>Server CA")
  client-ca("Intermediate<br/>Client CA")
  request-header-ca("Intermediate<br/>API Aggregation CA")
  etcd-peer-ca("Intermediate<br/>etcd Peer CA")
  etcd-server-ca("Intermediate<br>etcd Server CA")

  kube-server-certs[["Kubernetes servers<br/>(control-plane and kubelet listeners)"]]
  kube-client-certs[["Kubernetes clients<br/>(apiserver and kubelet clients)"]]
  request-header-certs[["Kubernetes API aggregation<br/>(apiserver proxy client)"]]
  etcd-peer-certs[["etcd peer client/server<br/>(etcd replication)"]]
  etcd-server-certs[["etcd client/server certificates<br/>(Kubernetes <-> etcd)"]]

  server-ca-ssigned -.-|SHA256| root-hash
  server-ca-ssigned --> server-ca ==> kube-server-certs
  server-ca-old --> server-ca-xsigned --> server-ca
  client-ca-ssigned --> client-ca ==> kube-client-certs
  client-ca-old --> client-ca-xsigned --> client-ca
  request-header-ca-ssigned --> request-header-ca ==> request-header-certs
  request-header-ca-old --> request-header-ca-xsigned --> request-header-ca
  etcd-peer-ca-ssigned --> etcd-peer-ca ==> etcd-peer-certs
  etcd-peer-ca-old --> etcd-peer-ca-xsigned --> etcd-peer-ca
  etcd-server-ca-ssigned --> etcd-server-ca ==> etcd-server-certs
  etcd-server-ca-old --> etcd-server-ca-xsigned --> etcd-server-ca
```

#### 使用示例脚本

用于创建由现有CA交叉签名的更新后CA证书和密钥的示例脚本位于[K3s仓库的`contrib/util/rotate-default-ca-certs.sh`](https://github.com/k3s-io/k3s/blob/main/contrib/util/rotate-default-ca-certs.sh)。

要使用示例脚本生成由现有CA交叉签名的更新后自签名证书，请运行以下命令：
```bash
# Create updated CA certs and keys, cross-signed by the current CAs.
# This script will create a new temporary directory containing the updated certs, and output the new token values.
curl -sL https://github.com/k3s-io/k3s/raw/main/contrib/util/rotate-default-ca-certs.sh | bash -

# Load the updated certs into the datastore; see the script output for the updated token values.
k3s certificate rotate-ca --path=/var/lib/rancher/k3s/server/rotate-ca
```

如果`rotate-ca`命令返回错误，请检查服务日志中的错误信息。
如果命令成功完成，请在集群中的所有节点上重启K3s，先重启Server，再重启Agent。

请确保所有通过[安全令牌](token.md#secure)加入的节点（包括其他Server节点）在重启之前已重新配置为使用新的令牌值。
令牌可能存储在`.env`文件、systemd单元或config.yaml中，具体取决于首次安装时节点的配置方式。

## 服务账户签发者密钥轮换

服务账户签发者密钥是用于签署服务账户令牌的RSA私钥。
轮换服务账户签发者密钥时，应在文件中至少保留一个旧密钥，以免现有的服务账户令牌失效。
可以使用`k3s certificate rotate-ca`仅安装同时包含新旧密钥的更新后`service.key`文件，从而独立于集群CA进行轮换。

:::warning
不得覆盖`/var/lib/rancher/k3s/server/tls`中当前正在使用的数据。  
将更新后的密钥暂存到单独的目录中。
:::

例如，要仅轮换服务账户签发者密钥，请运行以下命令：
```bash
# Create a temporary directory for cert generation
mkdir -p /opt/k3s/server/tls

# Check OpenSSL version
openssl version | grep -qF 'OpenSSL 3' && OPENSSL_GENRSA_FLAGS=-traditional

# Generate a new key
openssl genrsa ${OPENSSL_GENRSA_FLAGS:-} -out /opt/k3s/server/tls/service.key 2048

# Append the existing key to avoid invalidating current tokens
cat /var/lib/rancher/k3s/server/tls/service.key >> /opt/k3s/server/tls/service.key

# Load the updated key into the datastore
k3s certificate rotate-ca --path=/opt/k3s/server
```

看到与未更新文件有关的警告属于正常现象。如果`rotate-ca`命令返回错误，请检查服务日志中的错误信息。
如果命令成功完成，请在集群中的所有Server上重启K3s。无需重启Agent或任何Pod。

