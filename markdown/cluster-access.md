---
title: 集群访问
---

存储在`/etc/rancher/k3s/k3s.yaml`中的管理员kubeconfig文件可用于访问Kubernetes集群。
此文件授予`system:admin`用户和`system:masters`组的访问权限，Kubernetes以硬编码方式赋予该用户和组对集群内所有资源的无限制访问权限。

K3s附带的`kubectl`命令已配置为默认从此路径加载配置。
如果安装了kubectl或helm等上游Kubernetes命令行工具，则需要为其配置正确的kubeconfig路径。
可以通过导出`KUBECONFIG`环境变量或使用`--kubeconfig`命令行标志来实现。
有关详细信息，请参阅以下示例。

* 导出KUBECONFIG环境变量：
  ```bash
  export KUBECONFIG=/etc/rancher/k3s/k3s.yaml
  kubectl get pods --all-namespaces
  helm ls --all-namespaces
  ```
* 在命令中指定kubeconfig文件的位置：
  ```bash
  kubectl --kubeconfig /etc/rancher/k3s/k3s.yaml get pods --all-namespaces
  helm --kubeconfig /etc/rancher/k3s/k3s.yaml ls --all-namespaces
  ```

### 使用kubectl从外部访问集群

将`/etc/rancher/k3s/k3s.yaml`复制到位于集群外部的机器上，保存为`~/.kube/config`。
然后将`server`字段的值替换为K3s服务器的IP或名称。 
现在，`kubectl`就可以管理你的K3s集群了。

:::info
K3s每次启动时都会自动更新管理员kubeconfig中的证书。
如果复制了此文件，则需要手动更新这些副本，以确保其中的内嵌证书不会过期。
:::
