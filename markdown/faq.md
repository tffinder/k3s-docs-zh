---
title: 常见问题
---

常见问题会定期更新，旨在解答用户最常提出的K3s相关问题。

### K3s适合替代Kubernetes吗？

K3s是经过CNCF认证的Kubernetes发行版，可以完成标准Kubernetes集群所需的所有任务。它只是一个更轻量的版本。有关详细信息，请参阅文档[主页](./introduction.md)。

### 如何使用自己的Ingress替代Traefik？

只需使用`--disable=traefik`启动K3s服务器，然后部署你的ingress即可。

### K3s支持Windows吗？

目前K3s尚不原生支持Windows，但我们愿意在未来考虑这一方向。

### 服务器和代理究竟是什么？

有关服务器和代理各组成组件的详细说明，请参阅[架构页面](./architecture.md)。

### 如何从源码构建？

请参阅K3s的[BUILDING.md](https://github.com/k3s-io/k3s/blob/main/BUILDING.md)，其中提供了相关说明。

### K3s日志在哪里？

K3s日志的位置取决于K3s的运行方式以及节点的操作系统。

* 从命令行运行时，日志会输出到stdout和stderr。
* 在openrc下运行时，日志会生成在`/var/log/k3s.log`。
* 在Systemd下运行时，日志会发送到Journald，可以使用`journalctl -u k3s`查看。
* Pod日志位于`/var/log/pods`。
* Containerd日志位于`/var/lib/rancher/k3s/agent/containerd/containerd.log`。

启动K3s时使用`--debug`标志（或在配置文件中设置`debug: true`），可以生成更详细的日志。

Kubernetes使用名为`klog`的日志框架，该框架为一个进程内的所有组件使用同一套日志配置。
由于K3s在单个进程内运行所有Kubernetes组件，因此无法为各个Kubernetes组件分别配置不同的日志级别或输出目标。
使用`-v=<level>`或`--vmodule=<module>=<level>`组件参数很可能无法达到预期效果。 

有关更多日志选项，请参阅[其他日志来源](./advanced.md#additional-logging-sources)。

### 可以在Docker中运行K3s吗？

可以，有多种方式可以在Docker中运行K3s。有关详细信息，请参阅[高级选项](./advanced.md#running-k3s-in-docker)。

### K3s服务器令牌与代理令牌有什么区别？

有关管理K3s加入令牌的详细信息，请参阅[`k3s token`命令文档](./cli/token.md)。

### 不同K3s版本之间的兼容性如何？

通常适用[Kubernetes版本偏差策略](https://kubernetes.io/releases/version-skew-policy/)。

简而言之，服务器版本可以高于代理版本，但代理版本不能高于服务器版本。

### 遇到问题时，可以到哪里寻求帮助？
 
如果在部署K3s时遇到问题，应执行以下操作：

1) 查看[已知问题](./known-issues.md)页面。

2) 检查是否已完成所有[额外的操作系统准备工作](./installation/requirements.md#operating-systems)。运行`k3s check-config`并确保检查通过。

3) 在K3s的[Issues](https://github.com/k3s-io/k3s/issues)和[Discussions](https://github.com/k3s-io/k3s/discussions)中搜索与你的问题相符的内容。

<!--lint disable no-dead-urls-->
4) 加入[Rancher Slack](https://slack.rancher.io/)的K3s频道寻求帮助。

5) 在K3s Github上提交一个[新Issue](https://github.com/k3s-io/k3s/issues/new/choose)，描述你的配置和遇到的问题。
