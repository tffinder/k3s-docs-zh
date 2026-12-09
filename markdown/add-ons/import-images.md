---
title: 导入镜像
---

容器镜像由containerd镜像存储在每个节点上进行本地缓存。镜像可以根据Pod的需要从镜像仓库拉取，也可以通过镜像拉取预加载，或从镜像tar包导入。

## 按需拉取镜像

默认情况下，当Pod需要镜像且节点上尚不存在该镜像时，Kubernetes会自动拉取镜像。可以使用Pod的[镜像拉取策略](https://kubernetes.io/docs/concepts/containers/images/#image-pull-policy)字段更改此行为。使用默认的`IfNotPresent`策略时，containerd将从上游（默认）或你的[私有镜像仓库](../installation/private-registry.md)拉取镜像，并将其存储在镜像存储中。用户无需进行任何额外配置即可按需拉取镜像。

## 预先导入镜像

如果将Kubernetes的`imagePullPolicy`配置为`Never`，则必须预先将镜像导入节点。你可能出于安全考虑，或为了缩短K3s节点的启动时间而采用这种配置。

### 按条件导入镜像

默认情况下，每次k3s启动时都会导入镜像归档文件。这样做是为了确保所有镜像始终可用，即使某些镜像自上次启动以来已被删除或清理。但是，这会延迟启动，因为只有在处理完所有归档文件后才会启动kubelet。为了减轻这种延迟，可以选择仅导入自上次导入以来发生更改的tar包，即使重启后也是如此。

要启用此功能，请在镜像目录中创建一个`.cache.json`文件：
```bash
touch /var/lib/rancher/k3s/agent/images/.cache.json
```
处理文件时，缓存文件将存储归档文件的元数据。此后重启K3s时，只要归档文件的大小和修改时间保持不变，就不会导入其中的镜像。

:::warning
启用此功能后，将无法确保每次k3s启动时所有镜像都可用。如果某个镜像自上次启动以来已被删除或清理，请手动重新导入该镜像。可采用以下任一方式：
* 使用`ctr image import`手动导入归档文件。
* 使用`touch`修改包含该镜像的归档文件的时间戳。
* 清空`.cache.json`文件的内容，然后重启k3s。
:::

### 导入机制

K3s包含两种将镜像预先导入containerd镜像存储的机制：

<Tabs groupId="import-images" queryString>
<TabItem value="Online image importing" default>

用户可以在`/var/lib/rancher/k3s/agent/images`目录中放置一个文本文件，其中每行包含一个镜像名称，以此触发将镜像拉取到containerd镜像存储中。可以在K3s启动前放置此文本文件，也可以在K3s运行时创建/修改它。K3s将通过CRI API依次拉取镜像，并可选择使用[registries.yaml](../installation/private-registry.md)配置。

例如：

```bash
mkdir /var/lib/rancher/k3s/agent/images
cp example.txt /var/lib/rancher/k3s/agent/images
```

其中`example.txt`包含：

```
docker.io/library/redis:latest
docker.io/library/mysql:latest
```

几秒钟后，`redis`和`mysql`镜像将在该节点的containerd镜像存储中可用。 

使用`sudo k3s ctr images list`查询containerd镜像存储。

</TabItem>
<TabItem value="Offline image importing">

用户可以将镜像tar包放在`/var/lib/rancher/k3s/agent/images`目录中，直接将镜像导入containerd镜像存储。可以在K3s启动前放置tar包，也可以在K3s运行时创建/修改它。K3s将在必要时解压缩镜像tar包，提取镜像并将其加载到containerd镜像存储中。

例如：

```bash
sudo mkdir -p /var/lib/rancher/k3s/agent/images
sudo curl -L -o /var/lib/rancher/k3s/agent/images/k3s-airgap-images-amd64.tar.zst https://github.com/k3s-io/k3s/releases/download/v1.33.1%2Bk3s1/k3s-airgap-images-amd64.tar.zst
```

几秒钟后，镜像tar包中包含的镜像将在该节点的containerd镜像存储中可用。 

使用`sudo k3s ctr images list`查询containerd镜像存储。

这就是离线环境中使用的方法。有关详细信息，请遵循[离线安装文档](../installation/airgap.md)。

</TabItem>
</Tabs>

## 设置镜像仓库

K3s支持两种镜像仓库方案：

* [私有镜像仓库配置](../installation/private-registry.md)介绍了如何使用`registries.yaml`配置容器镜像仓库的身份验证和镜像。

* [嵌入式镜像仓库镜像](../installation/registry-mirror.md)介绍了如何启用嵌入式分布式镜像仓库镜像功能，以便在节点之间以点对点方式共享镜像。
