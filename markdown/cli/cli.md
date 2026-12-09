---
title: CLI工具
---

K3s二进制文件包含许多附加工具，可帮助你管理集群。

命令 | 说明
--------|------------------
`k3s server`| 运行K3s Server节点，除了启动数据存储和Agent组件外，还会启动Kubernetes的`apiserver`、`scheduler`、`controller-manager`和`cloud-controller-manager`组件。有关更多信息，请参阅[`k3s server`命令文档](server.md)。
`k3s agent`|  运行K3s Agent节点，启动`containerd`、`flannel`、`kube-router`网络策略控制器，以及Kubernetes的`kubelet`和`kube-proxy`组件。有关更多信息，请参阅[`k3s agent`命令文档](agent.md)。
`k3s kubectl`| 运行内嵌的[`kubectl`命令](https://kubernetes.io/docs/reference/kubectl)。这是用于与Kubernetes apiserver交互的CLI。如果未设置`KUBECONFIG`环境变量，它会自动尝试使用位于`/etc/rancher/k3s/k3s.yaml`的kubeconfig。
`k3s crictl`| 运行内嵌的[`crictl`命令](https://github.com/kubernetes-sigs/cri-tools/blob/master/docs/crictl.md)。这是用于与Kubernetes容器运行时接口（CRI）交互的CLI，可用于调试。
`k3s ctr`| 运行内嵌的[`ctr`命令](https://github.com/projectatomic/containerd/blob/master/docs/cli.md)。这是用于containerd的CLI；containerd是K3s使用的容器守护进程。可用于调试。
`k3s token` | 管理引导令牌。有关更多信息，请参阅[`k3s token`命令文档](token.md)。
`k3s etcd-snapshot` | 按需备份K3s集群数据并上传到S3。有关更多信息，请参阅[`k3s etcd-snapshot`命令文档](etcd-snapshot.md)。
`k3s secrets-encrypt` | 配置K3s，使其在将Secret存储到集群时进行加密。有关更多信息，请参阅[`k3s secrets-encrypt`命令文档](secrets-encrypt.md)。
`k3s certificate` | 管理K3s证书。有关更多信息，请参阅[`k3s certificate`命令文档](certificate.md)。
`k3s completion` | 为k3s生成Shell补全脚本
`k3s help`| 显示命令列表或某个命令的帮助信息
