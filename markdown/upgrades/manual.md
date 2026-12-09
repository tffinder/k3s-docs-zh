---
title: 手动升级
---

可以使用安装脚本升级K3s，也可以手动安装所需版本的二进制文件。

:::note
升级时，先逐个升级Server节点，然后升级所有Agent节点。
:::

### 发布通道

通过安装脚本或使用[自动升级](automated.md)功能执行的升级，可以关联到不同的发布通道。可用通道如下：

| 通道        |   说明  |
|----------------|---------|
| stable         | （默认）建议在生产环境中使用stable通道。这些版本已经过一段时间的社区测试。 |
| latest         | latest始终指向按照semver排序规则确定的、可用的最高非预发布版本。这些版本尚未经过一段时间的社区测试。 |
| v1.33（示例）| 每个Kubernetes次要版本都有一个关联的发布通道，包括已终止支持的版本。这些通道会选择相应次要版本中可用的最新发布版本，不一定是稳定版本。 |

有关完整且最新的通道列表，可以访问[k3s通道服务API](https://update.k3s.io/v1-release/channels)。有关通道工作原理的更多技术细节，请参阅[channelserver项目](https://github.com/rancher/channelserver)。

:::warning
尝试升级到新的K3s版本时，需要遵守[Kubernetes版本偏差策略](https://kubernetes.io/releases/version-skew-policy/)。请确保计划在升级时不会跳过中间的次要版本。system-upgrade-controller本身不会阻止对Kubernetes版本进行不受支持的变更。
:::

### 使用安装脚本升级K3s

要从旧版本升级K3s，可以使用最初运行安装脚本时所用的相同配置选项，再次运行安装脚本。

:::info 注意
安装脚本会使用`INSTALL_K3S_EXEC`变量、`K3S_`变量和末尾的Shell参数，生成systemd单元和环境文件。
如果最初运行安装脚本时设置了配置，但再次运行安装脚本时未重新设置，则原有值将丢失。

[配置文件](../installation/configuration.md#configuration-file)的内容不由安装脚本管理。
如果希望配置独立于安装脚本，应使用配置文件，而不是向安装脚本传递环境变量或参数。
:::

运行安装脚本将执行以下操作：

1. 下载新的k3s二进制文件
2. 更新systemd单元或openrc初始化脚本，以反映传递给安装脚本的参数
3. 重启k3s服务

:::note
即使K3s已停止，Pod中的容器仍会继续运行。安装脚本在重启k3s之前不会驱逐节点上的Pod，也不会将节点设置为禁止调度。如果你的工作负载对API Server的短暂中断敏感，应在重新运行安装脚本以升级k3s或修改配置之前，使用`kubectl`手动对节点执行[驱逐Pod并禁止调度](https://kubernetes.io/docs/reference/kubectl/generated/kubectl_drain/)操作，并在之后解除禁止调度状态。
:::

例如，要升级到当前稳定版本：

```sh
curl -sfL https://get.k3s.io | <EXISTING_K3S_ENV> sh -s - <EXISTING_K3S_ARGS>
```

如果想升级到特定通道（例如latest）中的更新版本，可以指定通道：
```sh
curl -sfL https://get.k3s.io | INSTALL_K3S_CHANNEL=latest <EXISTING_K3S_ENV> sh -s - <EXISTING_K3S_ARGS>
```

如果想升级到特定版本，可以运行以下命令：

```sh
curl -sfL https://get.k3s.io | INSTALL_K3S_VERSION=vX.Y.Z+k3s1 <EXISTING_K3S_ENV> sh -s - <EXISTING_K3S_ARGS>
```

:::tip 
如果想下载新版本的k3s，但不启动它，可以使用`INSTALL_K3S_SKIP_START=true`环境变量。
:::

### 使用二进制文件升级K3s

要手动升级K3s，可以下载所需版本的K3s二进制文件，并用新文件替换现有二进制文件。

1. 从[发布页面](https://github.com/k3s-io/k3s/releases)下载所需版本的K3s二进制文件
2. 将下载的二进制文件复制到`/usr/local/bin/k3s`（或你希望使用的位置）
3. 重启k3s或k3s-agent服务，或者重启k3s进程（二进制文件）

:::note
即使K3s已停止，Pod中的容器仍会继续运行。通常可以安全地重启K3s，而无需驱逐Pod或将节点设置为禁止调度。如果你的工作负载对API Server的短暂中断敏感，应在重启K3s之前，使用`kubectl`手动对节点执行[驱逐Pod并禁止调度](https://kubernetes.io/docs/reference/kubectl/generated/kubectl_drain/)操作，并在之后解除禁止调度状态。
:::
