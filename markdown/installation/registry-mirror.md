---
title: 嵌入式镜像仓库镜像
---

K3s内嵌了[Spegel](https://github.com/spegel-org/spegel)，这是一个无状态的分布式OCI镜像仓库镜像，允许在Kubernetes集群的节点之间以点对点方式共享容器镜像。分布式镜像仓库镜像默认处于禁用状态。要让K3s使用它，你必须按照以下小节中的说明，同时启用[分布式OCI镜像仓库镜像](#enabling-the-distributed-oci-registry-mirror)和[镜像仓库镜像功能](#enabling-registry-mirroring)。

## 启用分布式OCI镜像仓库镜像

要启用嵌入式镜像仓库镜像，必须在启动服务器节点时传入`--embedded-registry`标志，或在配置文件中设置`embedded-registry: true`。
此选项会启用嵌入式镜像，供集群中的所有节点使用。

在集群级别启用后，所有节点都会在6443端口上托管一个本地OCI镜像仓库，
并通过5001端口上的点对点网络发布可用镜像列表。
任何节点的containerd镜像存储中可用的镜像，都可以由其他集群成员拉取，而无需访问外部镜像仓库。
通过[离线镜像tar文件](./airgap.md?airgap-load-images=Manually+Deploy+Images)导入或[预导入](../add-ons/import-images.md#pre-import-images)的镜像会固定保留在containerd中，以确保它们始终可用，不会被Kubelet垃圾回收机制清理。

可以通过为K3s服务设置`K3S_P2P_PORT`环境变量，将点对点端口从5001更改为其他值。所有节点上的端口必须设置为相同的值。
不支持更改该端口，也不建议这样做。

### 要求

启用嵌入式镜像仓库镜像后，所有节点必须能够通过各自的内部IP地址，在TCP端口5001和6443上相互访问。
如果节点无法相互访问，拉取镜像可能会耗时更长，因为containerd会先尝试分布式镜像仓库，然后才回退到其他端点。

## 启用镜像仓库镜像功能

为某个镜像仓库启用镜像功能后，节点既可以从其他节点拉取该镜像仓库的镜像，也可以与其他节点共享该镜像仓库的镜像。
如果只在部分节点上为某个镜像仓库启用了镜像功能，而在其他节点上未启用，则只有启用了该镜像仓库的节点之间会交换来自该镜像仓库的镜像。

要为上游容器镜像仓库中的镜像启用镜像功能，节点必须在`registries.yaml`的`mirrors`部分中包含该镜像仓库的条目。
该镜像仓库条目不需要列出任何端点，只需要存在即可。
例如，要为来自`docker.io`和`registry.k8s.io`的镜像启用分布式镜像功能，请在所有集群节点上将`registries.yaml`配置为以下内容：

```yaml
mirrors:
  docker.io:
  registry.k8s.io:
```

也可以照常添加镜像仓库镜像的端点。
在以下配置中，拉取镜像时会先尝试嵌入式镜像，然后尝试`mirror.example.com`，最后尝试`docker.io`：
```yaml
mirrors:
  docker.io:
    endpoint:
      - https://mirror.example.com
```

如果你直接使用私有镜像仓库，而不是将其用作上游镜像仓库的镜像，则可以采用与公共
镜像仓库相同的方式启用分布式镜像功能，即将其列在mirrors部分中： 
```yaml
mirrors:
  mirror.example.com:
```

可以使用`"*"`通配符镜像条目，为所有镜像仓库启用分布式镜像功能。请注意，星号必须用引号括起来：
```yaml
mirrors:
  "*":
```

如果某个节点上没有为任何镜像仓库启用镜像功能，该节点就不会以任何方式参与分布式镜像仓库。

有关`registries.yaml`文件结构的更多信息，请参阅[私有镜像仓库配置](./private-registry.md)。

### 默认端点回退

默认情况下，从配置了镜像端点的镜像仓库拉取镜像时，containerd会回退到默认端点。如果你想禁用此行为，
而只从配置的镜像和/或嵌入式镜像拉取镜像，请参阅[默认端点回退](./private-registry.md#default-endpoint-fallback)
部分，该部分位于《私有镜像仓库配置》文档中。

请注意，如果你使用了`--disable-default-registry-endpoint`选项，并且希望允许直接从特定镜像仓库拉取镜像，同时禁止从其余镜像仓库直接拉取，
则可以显式提供一个端点，以允许镜像拉取回退到该镜像仓库本身：
```yaml
mirrors:
  docker.io:           # no default endpoint, pulls will fail if not available on a node
  registry.k8s.io:     # no default endpoint, pulls will fail if not available on a node
  mirror.example.com:  # explicit default endpoint, can pull from upstream if not available on a node
    endpoint:
      - https://mirror.example.com
```

### latest标签

如果没有为容器镜像指定标签，隐含的默认标签就是`latest`。此标签经常会
更新为指向镜像的最新版本。由于此标签会指向不同的修订版本，
具体取决于镜像的拉取时间，分布式镜像仓库**不会**拉取带有`latest`标签、来自
其他节点的镜像。这会强制containerd访问上游镜像仓库或镜像仓库镜像，以确保对于
`latest`标签所指向内容的认知保持一致。

这与以下[特殊`imagePullPolicy`默认设置](https://kubernetes.io/docs/concepts/containers/images/#imagepullpolicy-defaulting)保持一致：
Kubernetes在容器镜像使用`latest`标签时会采用该设置。

可以通过为K3s服务设置`K3S_P2P_ENABLE_LATEST=true`环境变量，启用对`latest`标签的镜像功能。
基于上述原因，不支持此做法，也不建议这样做。

## 安全性

### 身份验证

访问嵌入式镜像的镜像仓库API，需要有效的客户端证书，且该证书必须由集群的客户端证书颁发机构签名。

访问分布式哈希表的点对点网络，需要由服务器节点控制的预共享密钥。
节点使用预共享密钥以及由集群证书颁发机构签名的证书相互进行身份验证。

### 潜在问题

:::warning
分布式镜像仓库基于点对点原则构建，并假定所有集群成员之间具有相同的权限和信任级别。
如果这与你的集群安全策略不符，则不应启用嵌入式分布式镜像仓库。
:::

嵌入式镜像仓库可能会提供节点原本无权访问的镜像。
例如，如果你的某些镜像是从需要通过Kubernetes镜像拉取Secret或`registries.yaml`中的凭据进行身份验证的镜像仓库、项目或存储库中拉取的，
分布式镜像仓库将允许其他节点共享这些镜像，而无需向上游镜像仓库提供任何凭据。

有权向某个节点上的containerd镜像存储推送镜像的用户，可能借此“污染”其他集群节点所使用的镜像，
因为其他节点会信任该节点公布的标签，并在不向上游镜像仓库核实的情况下使用它。
如果镜像完整性很重要，则应使用镜像摘要而非标签，因为摘要无法以这种方式被污染。

## 共享离线镜像或手动加载的镜像

镜像共享基于源镜像仓库进行控制。
通过[离线tar包](./airgap.md?airgap-load-images=Manually+Deploy+Images)直接加载到containerd中的镜像、[预导入](../add-ons/import-images.md#pre-import-images)的镜像，或者使用`ctr`命令行工具直接加载到containerd镜像存储中的镜像，如果其标签表明它们来自已启用镜像功能的镜像仓库，就会在节点之间共享。

请注意，镜像看似来源于的上游镜像仓库，实际上不一定需要存在或可访问。
例如，你可以给镜像打上标签，使其看起来来自某个虚构的上游镜像仓库，然后将这些镜像导入containerd的镜像存储。
随后，只要`registries.yaml`中列出了该镜像仓库，你就可以从所有集群成员拉取这些镜像。

## 推送镜像

嵌入式镜像仓库是只读的，无法使用`docker push`或其他与OCI镜像仓库交互的常见工具直接向其推送镜像。

要手动使镜像可通过嵌入式镜像仓库获取，可以运行`ctr -n k8s.io image pull`拉取镜像，
或通过`ctr -n k8s.io image import`命令或[预导入功能](../add-ons/import-images.md#pre-import-images)，加载由`docker save`创建的镜像归档。
请注意，通过`ctr`管理镜像时，必须指定`k8s.io`命名空间，kubelet才能看到这些镜像。
