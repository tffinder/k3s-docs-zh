---
title: 私有镜像仓库配置
---

可以配置Containerd连接私有镜像仓库，并按kubelet的需要从中拉取镜像。

启动时，K3s会检查`/etc/rancher/k3s/registries.yaml`是否存在。如果存在，在生成containerd配置时就会使用此文件中的镜像仓库配置。
* 如果希望使用私有镜像仓库作为docker.io等公共镜像仓库的镜像服务，则需要在每个要使用该镜像服务的节点上配置`registries.yaml`。
* 如果私有镜像仓库需要身份验证、使用自定义TLS证书或不使用TLS，则需要在每个将从该镜像仓库拉取镜像的节点上配置`registries.yaml`。

请注意，服务器节点默认可被调度。如果没有为服务器节点设置污点，并且将在其上运行工作负载，
请确保也在每个服务器上创建`registries.yaml`文件。

## 默认端点回退

Containerd为所有镜像仓库都设有一个隐式的“默认端点”。
即使`registries.yaml`中为该镜像仓库列出了其他端点，默认端点始终会作为最后的选择进行尝试。
从默认端点拉取时，不会应用重写规则。
例如，拉取`registry.example.com:5000/rancher/mirrored-pause:3.6`时，containerd会使用默认端点`https://registry.example.com:5000/v2`。
* `docker.io`的默认端点是`https://index.docker.io/v2`。  
* 所有其他镜像仓库的默认端点为`https://<REGISTRY>/v2`，其中`<REGISTRY>`是镜像仓库主机名以及可选的端口。  

镜像名称的第一个部分必须包含至少一个句点或冒号，才会被识别为镜像仓库。
出于历史原因，名称中未指定镜像仓库的镜像会被隐式识别为来自`docker.io`。

启动节点时，可以使用`--disable-default-registry-endpoint`选项。
设置此选项后，containerd将不会回退到默认镜像仓库端点，而只会从配置的镜像服务端点拉取，
以及从分布式镜像仓库拉取（如果已启用）。

如果集群位于无法访问上游镜像仓库的完全离线隔离环境中，可能就需要这种行为，
或者，你希望仅由部分节点从上游镜像仓库拉取。

禁用默认镜像仓库端点仅对通过`registries.yaml`配置的镜像仓库生效。
如果未通过`registries.yaml`中的镜像服务条目显式配置某个镜像仓库，仍会使用默认回退行为。

## 镜像仓库配置文件

该文件包含两个顶级键，每个镜像仓库都有相应的子键：

```yaml
mirrors:
  <REGISTRY>:
    endpoint:
      - https://<REGISTRY>/v2
configs:
  <REGISTRY>:
    auth:
      username: <BASIC AUTH USERNAME>
      password: <BASIC AUTH PASSWORD>
      auth: <BASE64 USERNAME:PASSWORD>
    tls:
      ca_file: <PATH TO SERVER CA>
      cert_file: <PATH TO CLIENT CERT>
      key_file: <PATH TO CLIENT KEY>
      insecure_skip_verify: <SKIP TLS CERT VERIFICATION BOOLEAN>
```

### 镜像服务

mirrors部分定义镜像仓库的名称和端点，例如：

```
mirrors:
  registry.example.com:
    endpoint:
      - "https://registry.example.com:5000"
```

每个镜像服务都必须有一个名称和一组端点。从镜像仓库拉取镜像时，containerd会尝试这些端点URL以及默认端点，并使用第一个可用的端点。

#### 重定向

如果将私有镜像仓库用作另一个镜像仓库的镜像服务，例如配置[拉取缓存](https://docs.docker.com/registry/recipes/mirror/)时，
镜像拉取会被透明地重定向到列出的端点。原始镜像仓库名称会通过`ns`查询参数传递给镜像服务端点。

例如，如果为`docker.io`配置了镜像服务：

```yaml
mirrors:
  docker.io:
    endpoint:
      - "https://registry.example.com:5000"
```

那么拉取`docker.io/rancher/mirrored-pause:3.6`时，实际会透明地以`registry.example.com:5000/rancher/mirrored-pause:3.6`拉取该镜像。

#### 重写

每个镜像服务都可以有一组重写规则，这些规则使用正则表达式，在从镜像服务拉取镜像时匹配并转换镜像名称。
如果私有镜像仓库中的组织/项目结构与其所镜像的仓库不同，这会很有用。
重写规则只匹配并转换镜像名称，不会转换标签。

例如，以下配置会将镜像`docker.io/rancher/mirrored-pause:3.6`透明地以`registry.example.com:5000/mirrorproject/rancher-images/mirrored-pause:3.6`拉取：

```yaml
mirrors:
  docker.io:
    endpoint:
      - "https://registry.example.com:5000"
    rewrite:
      "^rancher/(.*)": "mirrorproject/rancher-images/$1"
```

如果希望在直接从某个镜像仓库拉取时应用重写规则，即该仓库并未被用作其他上游仓库的镜像服务，则必须提供一个与默认端点不匹配的镜像服务端点。
`registries.yaml`中与默认端点相同的镜像服务端点会被忽略；如果未禁用回退，默认端点始终最后尝试，且不应用重写规则。

例如，如果镜像仓库位于`https://registry.example.com/`，并且希望在显式拉取`registry.example.com/rancher/mirrored-pause:3.6`时应用重写规则，可以添加一个列明端口的镜像服务端点。
由于该镜像服务端点与默认端点不匹配——**`"https://registry.example.com:443/v2" != "https://registry.example.com/v2"`**——尽管它实际上与默认端点相同，仍会被接受为镜像服务，并应用重写规则。

```yaml
mirrors:
  registry.example.com:
    endpoint:
      - "https://registry.example.com:443"
    rewrite:
      "^rancher/(.*)": "mirrorproject/rancher-images/$1"
```


请注意，使用镜像服务和重写规则时，镜像仍会以原始名称存储。
例如，即使镜像是以不同名称从镜像服务拉取的，`crictl image ls`仍会显示节点上可用的镜像为`docker.io/rancher/mirrored-pause:3.6`。

### 配置

`configs`部分定义每个镜像服务的TLS和凭据配置。可以为每个镜像服务定义`auth`和/或`tls`。 

`tls`部分包含以下内容：

| 指令              | 描述                                                                          |
|------------------------|--------------------------------------------------------------------------------------|
| `cert_file`            | 用于向镜像仓库进行身份验证的客户端证书路径      |
| `key_file`             | 用于向镜像仓库进行身份验证的客户端密钥路径              |
| `ca_file`              | 定义用于验证镜像仓库服务器证书文件的CA证书路径 |
| `insecure_skip_verify` | 布尔值，定义是否应跳过该镜像仓库的TLS验证          |

`auth`部分由用户名/密码或身份验证令牌组成：

| 指令  | 描述                                             |
|------------|---------------------------------------------------------|
| `username` | 私有镜像仓库基本身份验证的用户名            |
| `password` | 私有镜像仓库基本身份验证的用户密码        |
| `auth`     | username:password的base64编码 |

以下是在不同模式下使用私有镜像仓库的基本示例：

### 通配符支持

可以在`mirrors`和`configs`部分中使用`"*"`通配符条目，为所有镜像仓库提供默认配置。
只有在没有该镜像仓库专属条目时，才会使用默认配置。请注意，星号必须加引号。

在以下示例中，所有镜像仓库都会使用本地镜像仓库镜像服务。除`docker.io`外，所有镜像仓库的TLS验证都会被禁用。
```yaml
mirrors:
  "*":
    endpoint:
      - "https://registry.example.com:5000"
configs:
  "docker.io":
  "*":
    tls:
      insecure_skip_verify: true
```

:::note
只有`configs`中`"*"`条目的`tls`设置会用作默认值。通配符条目**不**支持`auth`部分：凭据会根据正在拉取镜像的镜像仓库名称查找，绝不会从`"*"`继承。
要向镜像仓库进行身份验证，请为该特定镜像仓库主机名（包括端口，如果有）添加带有`auth`的`configs`条目。
:::

### 使用TLS

以下示例展示使用TLS时，如何在每个节点上配置`/etc/rancher/k3s/registries.yaml`。

<Tabs>
<TabItem value="With Authentication">

```yaml
mirrors:
  docker.io:
    endpoint:
      - "https://registry.example.com:5000"
configs:
  "registry.example.com:5000":
    auth:
      username: xxxxxx # this is the registry username
      password: xxxxxx # this is the registry password
    tls:
      cert_file: # path to the cert file used in the registry
      key_file:  # path to the key file used in the registry
      ca_file:   # path to the ca file used in the registry
```

</TabItem>
<TabItem value="Without Authentication">

```yaml
mirrors:
  docker.io:
    endpoint:
      - "https://registry.example.com:5000"
configs:
  "registry.example.com:5000":
    tls:
      cert_file: # path to the cert file used in the registry
      key_file:  # path to the key file used in the registry
      ca_file:   # path to the ca file used in the registry
```
</TabItem>
</Tabs>

### 不使用TLS

以下示例展示_不_使用TLS时，如何在每个节点上配置`/etc/rancher/k3s/registries.yaml`。

<Tabs>
<TabItem value="Private Registry With Authentication">

```yaml
mirrors:
  docker.io:
    endpoint:
      - "http://registry.example.com:5000"
configs:
  "registry.example.com:5000":
    auth:
      username: xxxxxx # this is the registry username
      password: xxxxxx # this is the registry password
```

</TabItem>
<TabItem value="Docker Hub With Authentication">

```yaml
mirrors:
  docker.io:
    endpoint:
      - "https://index.docker.io/v2"
configs:
  "https://index.docker.io/v2":
    auth:
      username: xxxxxx # Docker Hub username
      password: xxxxxx # Docker Hub password or PAT (Personal Access Token)
```
</TabItem>
<TabItem value="Without Authentication">

```yaml
mirrors:
  docker.io:
    endpoint:
      - "http://registry.example.com:5000"
```
</TabItem>
</Tabs>

> 不使用TLS通信时，需要为端点指定`http://`，否则会默认使用https。
 
要使镜像仓库更改生效，需要在每个节点上重启K3s。

## 排查镜像拉取问题

当Kubernetes在拉取镜像时遇到问题，kubelet显示的错误可能只反映最终返回的错误，
该错误来自针对默认端点进行的拉取尝试，因此看起来像是没有使用已配置的端点。

请查看节点上的containerd日志`/var/lib/rancher/k3s/agent/containerd/containerd.log`，获取有关失败根本原因的详细信息。请注意，必须查看Pod被调度到的节点上的日志。可以执行`kubectl get pod -o wide -n NAMESPACE POD`并检查NODE列，确认Pod被调度到了哪个节点。

## 向私有镜像仓库添加镜像

将镜像同步到私有镜像仓库，需要一台安装了Docker或其他能够拉取和推送镜像的第三方工具的主机。  
以下步骤假定你有一台安装了dockerd和docker CLI工具的主机，并且能够访问docker.io和你的私有镜像仓库。

1. 从GitHub获取你所使用版本的`k3s-images.txt`文件。
2. 从docker.io拉取k3s-images.txt文件中列出的每个K3s镜像。  
   示例：`docker pull docker.io/rancher/mirrored-pause:3.6`
3. 为镜像重新打上指向私有镜像仓库的标签。  
   示例：`docker tag docker.io/rancher/mirrored-pause:3.6 registry.example.com:5000/rancher/mirrored-pause:3.6`
4. 将镜像推送到私有镜像仓库。  
   示例：`docker push registry.example.com:5000/rancher/mirrored-pause:3.6`
