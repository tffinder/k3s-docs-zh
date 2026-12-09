---
title: 环境变量
---

如[快速入门指南](../quick-start.md)所述，可以使用https://get.k3s.io提供的安装脚本，在基于systemd和openrc的系统上将K3s安装为服务。

此命令最简单的形式如下：

```bash
curl -sfL https://get.k3s.io | sh -
```

使用此方法安装K3s时，可以使用以下环境变量来配置安装过程：

| 环境变量 | 说明 |
|-----------------------------|---------------------------------------------|
| `INSTALL_K3S_SKIP_DOWNLOAD` | 如果设置为true，则不下载K3s哈希文件或二进制文件。 |
| `INSTALL_K3S_SYMLINK` | 默认情况下，如果路径中尚不存在相应命令，则会为kubectl、crictl和ctr二进制文件创建符号链接。如果设置为'skip'，则不创建符号链接；设置为'force'则会覆盖已有链接。 |
| `INSTALL_K3S_SKIP_ENABLE` | 如果设置为true，则不启用或启动K3s服务。 |
| `INSTALL_K3S_SKIP_START` | 如果设置为true，则不启动K3s服务。 |
| `INSTALL_K3S_VERSION` | 要从Github下载的K3s版本。如果未指定，将尝试从stable通道下载。 |
| `INSTALL_K3S_BIN_DIR` | 安装K3s二进制文件、链接和卸载脚本的目录，默认使用`/usr/local/bin`。 |
| `INSTALL_K3S_BIN_DIR_READ_ONLY` | 如果设置为true，则不向`INSTALL_K3S_BIN_DIR`写入文件，并强制设置`INSTALL_K3S_SKIP_DOWNLOAD=true`。 |
| `INSTALL_K3S_SYSTEMD_DIR` | 安装systemd服务和环境文件的目录，默认使用`/etc/systemd/system`。 |
| `INSTALL_K3S_EXEC` | 在服务中启动K3s时使用的命令及其标志。如果未指定命令且已设置`K3S_URL`，则默认为“agent”。如果未设置`K3S_URL`，则默认为“server”。有关帮助，请参阅[此示例。](../installation/configuration.md#configuration-with-install-script) |
| `INSTALL_K3S_NAME` | 要创建的systemd服务名称。如果将k3s作为服务端运行，则默认为'k3s'；如果将k3s作为代理运行，则默认为'k3s-agent'。如果指定了名称，则会为其添加'k3s-'前缀。 |
| `INSTALL_K3S_TYPE` | 要创建的systemd服务类型。如果未指定，将根据K3s执行命令确定默认值。 |
| `INSTALL_K3S_SELINUX_WARN` | 如果设置为true，则在找不到k3s-selinux策略时仍继续安装。 |
| `INSTALL_K3S_SKIP_SELINUX_RPM` | 如果设置为true，则跳过自动安装k3s RPM的步骤。 |
| `INSTALL_K3S_CHANNEL_URL` | 用于获取K3s下载URL的通道URL。默认为https://update.k3s.io/v1-release/channels。 |
| `INSTALL_K3S_CHANNEL` | 用于获取K3s下载URL的通道。默认为“stable”。可选项包括：`stable`、`latest`、`testing`。 |

此示例展示了在何处将上述环境变量作为选项放置（位于管道符之后）：

```bash
curl -sfL https://get.k3s.io | INSTALL_K3S_CHANNEL=latest sh -
```

以`K3S_`开头的环境变量将被保留，供systemd和openrc服务使用。

如果设置了`K3S_URL`但未显式设置执行命令，则命令默认为“agent”。

运行代理时，还必须设置`K3S_TOKEN`。

现在，除了检查容器运行时软件包使用的默认路径外，K3s还会使用`PATH`查找其他容器运行时。要使用此功能，必须修改K3s服务的PATH环境变量，添加包含容器运行时二进制文件的目录。

建议您修改以下两个环境文件中的一个：

- /etc/default/k3s # 或k3s-agent
- /etc/sysconfig/k3s # 或k3s-agent

以下示例将把`PATH`添加到`/etc/default/k3s`中：

```bash
echo PATH=$PATH >> /etc/default/k3s
```

:::warning
修改`PATH`时应谨慎，避免将不受信任的二进制文件放入以root身份运行的服务所使用的路径中。
:::
