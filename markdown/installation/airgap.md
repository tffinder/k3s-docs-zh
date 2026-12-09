---
title: 离线安装
---

本指南通过三个步骤，介绍如何在离线隔离环境中安装K3s。

## 1. 加载镜像

每种镜像加载方式都有不同的要求，适用于不同的离线场景。请选择最符合你的基础设施和安全要求的方式。

<Tabs queryString="airgap-load-images">
<TabItem value="Private Registry Method">

以下步骤假定你已在离线环境中创建好节点，
正在使用随附的containerd作为容器运行时，
并且环境中有一个可用的、符合OCI规范的私有镜像仓库。

如果尚未搭建私有Docker镜像仓库，请参阅[Registry官方文档](https://distribution.github.io/distribution/about/deploying/#run-an-externally-accessible-registry)。

#### 创建镜像仓库YAML并推送镜像

1. 从你将运行的K3s版本的[发布页面](https://github.com/k3s-io/k3s/releases)获取适用于你的架构的镜像归档。
2. 使用`docker image load k3s-airgap-images-amd64.tar.zst`将tar文件中的镜像导入docker。
3. 使用`docker tag`和`docker push`为已加载的镜像重新打标签，并推送到私有镜像仓库。
4. 按照[私有镜像仓库配置](private-registry.md)指南创建并配置`registries.yaml`文件。
5. 继续执行下文的[安装K3s](#2-install-k3s)部分。

</TabItem>
<TabItem value="Manually Deploy Images">

以下步骤假定你已在离线环境中创建好节点，
正在使用随附的containerd作为容器运行时，
并且无法使用或不想使用私有镜像仓库。

此方式需要手动将必需的镜像部署到每个节点，适用于不便运行私有镜像仓库的边缘部署场景。

#### 准备镜像目录和离线镜像tar包

1. 在可以访问互联网的机器上，从你将运行的K3s版本的[发布页面](https://github.com/k3s-io/k3s/releases)下载适用于你的架构的镜像归档。例如：
  ```bash
  curl -L -o k3s-airgap-images-amd64.tar.zst "https://github.com/k3s-io/k3s/releases/download/v1.33.3%2Bk3s1/k3s-airgap-images-amd64.tar.zst"
  ```
2. 将镜像归档传输到离线节点，放入代理的镜像目录中，例如：
  ```bash
  sudo mkdir -p /var/lib/rancher/k3s/agent/images/
  sudo cp k3s-airgap-images-amd64.tar.zst /var/lib/rancher/k3s/agent/images/k3s-airgap-images-amd64.tar.zst
  ```
3. 继续执行下文的[安装K3s](#2-install-k3s)部分。

#### 启用有条件的镜像导入

每次k3s启动时都会导入镜像归档。这样做是为了确保所有镜像始终可用，即使某些镜像在上次启动后被删除或清理。不过，由于kubelet只有在所有归档处理完毕后才会启动，这会延迟启动过程。为减轻这种延迟，可以选择仅导入自上次导入后发生变化的tar包，即使重启后也如此。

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


</TabItem>
<TabItem value="Embedded Registry Mirror">

K3s包含一个符合OCI规范的嵌入式分布式镜像仓库镜像服务。
启用并正确配置后，任意节点的containerd镜像存储中可用的镜像，
都可由其他集群成员拉取，无需访问外部镜像仓库。

参与镜像分发的镜像可来自上游镜像仓库、镜像仓库镜像服务或离线镜像tar包。
有关启用嵌入式分布式镜像仓库镜像服务的详细信息，请参阅[嵌入式镜像仓库镜像服务](./registry-mirror.md)文档。

</TabItem>
</Tabs>

## 2. 安装K3s

### 前提条件

安装K3s之前，请选择上文[加载镜像](#1-load-images)中的一种方式，预先导入K3s安装所需的镜像。

#### 下载二进制文件和脚本
- 从[发布页面](https://github.com/k3s-io/k3s/releases)下载K3s二进制文件，版本应与获取离线镜像时使用的版本一致。将二进制文件放到每个离线节点的`/usr/local/bin`中，并确保其具有可执行权限。
```bash
sudo curl -Lo /usr/local/bin/k3s https://github.com/k3s-io/k3s/releases/download/v1.33.3%2Bk3s1/k3s
sudo chmod +x /usr/local/bin/k3s
```

- 从[get.k3s.io](https://get.k3s.io)下载K3s安装脚本。将安装脚本放到每个离线节点上的任意位置，并命名为`install.sh`。
```bash
curl -Lo install.sh https://get.k3s.io
chmod +x install.sh
```


<details>
<summary>**设置默认网络路由** - 无默认路由的节点必须执行</summary>

如果节点没有具备默认路由的网络接口，则必须配置默认路由；即使是经由虚拟接口的黑洞路由也可以。K3s需要默认路由才能自动检测节点的主IP，同时确保kube-proxy的ClusterIP路由正常工作。要添加虚拟路由，请执行以下操作：
```bash
ip link add dummy0 type dummy
ip link set dummy0 up
ip addr add 203.0.113.254/31 dev dummy0
ip route add default via 203.0.113.255 dev dummy0 metric 1000
```
</details>

<details>
<summary>**下载SELinux RPM** - 启用了SELinux的离线节点必须执行</summary>

如果在启用了SELinux的离线节点上运行，则必须在安装K3s之前手动安装k3s-selinux RPM。此RPM包含K3s正常运行所必需的SELinux策略。可以在[此处](https://github.com/k3s-io/k3s-selinux/releases/latest)找到最新版本的RPM。例如，在CentOS 8上：

```bash
# On internet accessible machine:
curl -LO https://github.com/k3s-io/k3s-selinux/releases/download/v1.6.stable.1/k3s-selinux-1.6-1.el8.noarch.rpm

# Transfer RPM to air-gapped machine
sudo yum install ./k3s-selinux-1.6-1.el8.noarch.rpm
```
安装k3s-selinux RPM要求操作系统中具备以下依赖项：  
    * container-selinux
    * policycoreutils
    * selinux-policy

有关详细信息，请参阅[SELinux](../advanced.md#selinux-support)部分。

</details>


### 运行安装脚本

可以按照以下说明，在一个或多个服务器上安装K3s。

<Tabs queryString="airgap-install">
<TabItem value="Single Server Configuration" default>

要在单个服务器上安装K3s，只需在服务器节点上执行以下操作：

```bash
INSTALL_K3S_SKIP_DOWNLOAD=true ./install.sh
```

要添加更多代理，请在每个代理节点上执行以下操作： 

```bash
INSTALL_K3S_SKIP_DOWNLOAD=true K3S_URL=https://<SERVER_IP>:6443 K3S_TOKEN=<YOUR_TOKEN> ./install.sh
```

</TabItem>
<TabItem value="High Availability Configuration" default>

请参阅[使用外部数据库实现高可用](../datastore/ha.md)或[使用嵌入式数据库实现高可用](../datastore/ha-embedded.md)指南。你需要调整安装命令，指定`INSTALL_K3S_SKIP_DOWNLOAD=true`，并在本地运行安装脚本，而不是通过curl运行。还需要使用`INSTALL_K3S_EXEC='args'`向k3s提供所有参数。

例如，使用外部数据库实现高可用指南的第二步提到了以下命令：

```bash
curl -sfL https://get.k3s.io | sh -s - server \
  --token=SECRET \
  --datastore-endpoint="mysql://username:password@tcp(hostname:3306)/database-name"
```

你应将此类示例修改为如下形式：

```bash
INSTALL_K3S_SKIP_DOWNLOAD=true INSTALL_K3S_EXEC='server --token=SECRET' \
K3S_DATASTORE_ENDPOINT='mysql://username:password@tcp(hostname:3306)/database-name' \
./install.sh
```

</TabItem>
</Tabs>

:::note
K3s的`--resolv-conf`标志会透传给kubelet；在主机未配置上游域名服务器的离线网络中，这可能有助于配置Pod的DNS解析。
:::

## 3. 升级

<Tabs queryString="airgap-upgrade">
<TabItem value="Manual Upgrade">

可以通过以下方式升级离线环境：

1. 从你将升级到的K3s版本的[发布页面](https://github.com/k3s-io/k3s/releases)下载新的离线镜像（tar文件）。将tar文件放入`/var/lib/rancher/k3s/agent/images/`目录，操作范围为每个
节点。删除旧的tar文件。
2. 在每个节点上复制并替换`/usr/local/bin`中的旧K3s二进制文件。复制https://get.k3s.io处的安装脚本（因为它可能已在上次发布后发生变化）。像之前一样再次运行脚本，
并使用相同的环境变量。
3. 重启K3s服务（如果安装程序未自动重启）。

</TabItem>
<TabItem value="Automated Upgrade">

K3s支持[自动升级](../upgrades/automated.md)。要在离线环境中启用此功能，必须确保私有镜像仓库中有所需镜像。

你需要与目标升级K3s版本相对应的rancher/k3s-upgrade版本。请注意，镜像标签将K3s发布版本中的`+`替换为`-`，因为Docker镜像不支持`+`。

你还需要即将部署的system-upgrade-controller清单YAML中指定版本的system-upgrade-controller和kubectl。请在[此处](https://github.com/rancher/system-upgrade-controller/releases/latest)查看system-upgrade-controller的最新发布版本，并下载system-upgrade-controller.yaml，以确定需要推送到私有镜像仓库的版本。例如，在system-upgrade-controller的v0.15.2版本中，清单YAML指定了以下镜像：

```
rancher/system-upgrade-controller:v0.15.2
rancher/kubectl:v1.30.3
```

将所需的rancher/k3s-upgrade、rancher/system-upgrade-controller和rancher/kubectl镜像添加到私有镜像仓库后，请按照[自动升级](../upgrades/automated.md)指南操作。

</TabItem>
</Tabs>
