---
title: 配置选项
---

本页重点介绍首次设置K3s时常用的选项。有关更深入的说明，请参阅[高级选项与配置](../advanced.md)文档，以及[server](../cli/server.md)和[agent](../cli/agent.md)命令文档。

## 使用安装脚本进行配置

如[快速入门指南](../quick-start.md)所述，可以使用https://get.k3s.io提供的安装脚本，在基于systemd和openrc的系统上将K3s安装为服务。

可以结合使用`INSTALL_K3S_EXEC`、`K3S_`环境变量和命令标志，将配置传入服务配置中。
带前缀的环境变量、`INSTALL_K3S_EXEC`的值以及末尾的shell参数，都会持久保存到服务配置中。
安装后，可以通过编辑环境文件、编辑服务配置，或直接使用新选项重新运行安装程序来更改配置。

例如，以下命令产生的行为完全相同：注册一个不使用flannel且带有令牌的服务器：

```bash
curl -sfL https://get.k3s.io | INSTALL_K3S_EXEC="server" sh -s - --flannel-backend none --token 12345
curl -sfL https://get.k3s.io | INSTALL_K3S_EXEC="server --flannel-backend none" K3S_TOKEN=12345 sh -s -
curl -sfL https://get.k3s.io | K3S_TOKEN=12345 sh -s - server --flannel-backend none
# server is assumed below because there is no K3S_URL
curl -sfL https://get.k3s.io | INSTALL_K3S_EXEC="--flannel-backend none --token 12345" sh -s - 
curl -sfL https://get.k3s.io | sh -s - --flannel-backend none --token 12345
```

注册代理时，以下命令产生的行为完全相同：

```bash
curl -sfL https://get.k3s.io | INSTALL_K3S_EXEC="agent --server https://k3s.example.com --token mypassword" sh -s -
curl -sfL https://get.k3s.io | INSTALL_K3S_EXEC="agent" K3S_TOKEN="mypassword" sh -s - --server https://k3s.example.com
curl -sfL https://get.k3s.io | K3S_URL=https://k3s.example.com sh -s - agent --token mypassword
curl -sfL https://get.k3s.io | K3S_URL=https://k3s.example.com K3S_TOKEN=mypassword sh -s - # agent is assumed because of K3S_URL
```

有关所有环境变量的详细信息，请参阅[环境变量。](../reference/env-variables.md)

:::info 注意
如果在运行安装脚本时设置了配置，但重新运行安装脚本时未再次设置，则原始值将会丢失。

安装脚本不会管理[配置文件](#configuration-file)的内容。
如果希望配置独立于安装脚本，应使用配置文件，而不是向安装脚本传递环境变量或参数。
:::

## 使用二进制文件进行配置

安装脚本的主要用途是将K3s配置为系统服务运行。  
如果选择不使用安装脚本，只需从我们的[GitHub发布页面](https://github.com/k3s-io/k3s/releases/latest)下载二进制文件，将其放到PATH包含的目录中，然后执行，即可运行K3s。这种方式对长期安装来说并不是特别实用，但在进行无需将K3s作为系统服务管理的快速测试时可能很有用。
```bash
curl -Lo /usr/local/bin/k3s https://github.com/k3s-io/k3s/releases/download/v1.26.5+k3s1/k3s; chmod a+x /usr/local/bin/k3s
```

可以通过设置`K3S_`环境变量传递配置：
```bash
K3S_KUBECONFIG_MODE="644" k3s server
```

也可以使用命令标志：
```bash
k3s server --write-kubeconfig-mode=644
```

k3s代理也可以采用这种方式配置：

```bash
k3s agent --server https://k3s.example.com --token mypassword
```

有关配置K3s服务器的详细信息，请参阅[`k3s server`文档](../cli/server.md)。  
有关配置K3s代理的详细信息，请参阅[`k3s agent`文档](../cli/agent.md)。  
还可以使用`--help`标志查看所有可用选项及其对应环境变量的列表。

:::info 保持标志一致
务必确保服务器节点上的关键标志一致。例如，如果在主节点上使用了
`--disable servicelb`或`--cluster-cidr=10.200.0.0/16`标志，却没有在其他服务器节点上设置，则这些节点将无法加入集群。它们会输出如下错误：
`failed to validate server configuration: critical configuration value mismatch.`
有关哪些标志必须在服务器节点上设置为相同值的详细信息，请参阅服务器配置文档（链接见上文）。
:::

## 使用容器镜像进行配置

k3s容器镜像（[`docker.io/rancher/k3s`](https://hub.docker.com/r/rancher/k3s)）支持与GitHub发布页面上的二进制文件相同的配置方式。

## 配置文件

除了通过环境变量和CLI参数配置K3s之外，K3s还可以使用配置文件。
无论以何种方式安装或执行k3s，都会加载配置文件。

默认情况下，配置从`/etc/rancher/k3s/config.yaml`加载，补充配置文件则从`/etc/rancher/k3s/config.yaml.d/*.yaml`按字母顺序加载。
可以通过`--config` CLI标志或`K3S_CONFIG_FILE`环境变量配置此路径。
覆盖默认配置文件名时，补充配置目录的路径也会相应更改。

下面是一个基本的`server`配置文件示例：

```yaml title="/etc/rancher/k3s/config.yaml"
write-kubeconfig-mode: "0644"
tls-san:
  - "foo.local"
node-label:
  - "foo=bar"
  - "something=amazing"
cluster-init: true
```

这相当于以下CLI参数：

```bash
k3s server \
  --write-kubeconfig-mode "0644"    \
  --tls-san "foo.local"             \
  --node-label "foo=bar"            \
  --node-label "something=amazing"  \
  --cluster-init
```

通常，CLI参数会映射为相应的YAML键，可以重复指定的CLI参数则表示为YAML列表。布尔标志在YAML文件中表示为`true`或`false`。

也可以同时使用配置文件和CLI参数。在这种情况下，会从两个来源加载值，但CLI参数优先。对于`--node-label`、`--disable`等可重复参数，通过CLI传入的值会追加到配置文件中的值之后。

### 值的合并行为

如果某个键出现在多个文件中，将使用最后找到的值。可以在键后追加`+`，以将值追加到现有字符串或切片，而不是替换它。在后续文件中，此键的每次出现也都需要带上`+`，以防覆盖已累积的值。

下面是一个从多个配置文件合并值的示例：

```yaml title="/etc/rancher/k3s/config.yaml"
token: boop
node-label:
  - foo=bar
  - bar=baz
```

```yaml title="/etc/rancher/k3s/config.yaml.d/test1.yaml"
write-kubeconfig-mode: 600
node-taint:
  - alice=bob:NoExecute
```

```yaml title="/etc/rancher/k3s/config.yaml.d/test2.yaml"
write-kubeconfig-mode: 777
node-label:
  - other=what
  - foo=three
node-taint+:
  - charlie=delta:NoSchedule
```

得到的最终配置为：

```yaml
write-kubeconfig-mode: 777
token: boop
node-label:
  - other=what
  - foo=three
node-taint:
  - alice=bob:NoExecute
  - charlie=delta:NoSchedule
```

所有配置文件加载完毕后，才会应用CLI参数。通过CLI传入的可重复参数值会追加到配置文件中的值之后。例如，使用上述配置文件并运行：

```bash
k3s server --node-label foo=four --node-label bar=baz
```

会使K3s将标签`other=what,foo=three,foo=four,bar=baz`传递给kubelet。kubelet会依次应用这些键值对，因此对于重复的键会使用最后一个值，节点将以`other=what`、`foo=four`和`bar=baz`这些标签注册。对于不是键值对的可重复参数，CLI中的值会直接追加。

## 综合示例

上述所有选项都可以合并到一个示例中。

在`/etc/rancher/k3s/config.yaml`创建一个`config.yaml`文件：

```yaml
token: "secret"
debug: true
```

然后结合环境变量和标志运行安装脚本：

```bash
curl -sfL https://get.k3s.io | K3S_KUBECONFIG_MODE="644" INSTALL_K3S_EXEC="server" sh -s - --flannel-backend none
```

或者，如果已经安装了K3s二进制文件：
```bash
K3S_KUBECONFIG_MODE="644" k3s server --flannel-backend none
```

这样得到的服务器具有以下配置：
- kubeconfig文件权限为`644`
- Flannel后端设置为`none`
- 令牌设置为`secret`
- 已启用调试日志

## Kubelet配置文件

Kubernetes支持通过CLI标志和配置文件两种方式配置kubelet。
通过CLI标志配置kubelet的方式早已被弃用，但仍受支持，而且是设置基本选项最简单的方式。
某些高级kubelet配置只能通过配置文件设置。
有关详细信息，请参阅Kubernetes文档中的[kubelet](https://kubernetes.io/docs/reference/command-line-tools-reference/kubelet/)和[通过配置文件设置kubelet参数](https://kubernetes.io/docs/tasks/administer-cluster/kubelet-config-file/)。

:::info 版本限制
仅v1.32及更高版本支持kubelet补充配置文件或配置文件（下文的选项1和2）。  
对于较旧版本，应直接使用kubelet参数（下文的选项3）。
:::

K3s使用的默认kubelet配置存储在`/var/lib/rancher/k3s/agent/etc/kubelet.conf.d/00-k3s-defaults.conf`中。如果希望更改默认配置参数，可以采用以下三种方式：

1. 在`/var/lib/rancher/k3s/agent/etc/kubelet.conf.d/`中放置一个补充配置文件*（推荐）*
2. 使用标志`--kubelet-arg=config=$PATHTOFILE`，其中`$PATHTOFILE`是包含kubelet配置参数的文件路径（例如`/etc/rancher/k3s/kubelet.conf`）；或者使用标志`--kubelet-arg=config-dir=$PATHTODIR`，其中`$PATHTODIR`是一个目录路径，该目录可包含存放kubelet配置参数的文件（例如`/etc/rancher/k3s/kubelet.conf.d`）
3. 使用标志`--kubelet-arg=$FLAG`，其中`$FLAG`是kubelet配置参数（例如`image-gc-high-threshold=100`）。 

混合使用kubelet CLI标志和补充配置文件时，请注意[优先顺序](https://kubernetes.io/docs/tasks/administer-cluster/kubelet-config-file/#kubelet-configuration-merging-order)。 
