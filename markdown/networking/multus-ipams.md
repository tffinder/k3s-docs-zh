---
title: Multus和IPAM插件
---

[Multus CNI](https://github.com/k8snetworkplumbingwg/multus-cni)是一个CNI插件，可将多个网络接口附加到Pod。Multus不会替代CNI插件，而是充当CNI插件多路复用器。Multus适用于某些特定场景，尤其适用于网络密集型Pod需要额外网络接口，且这些接口需要支持SR-IOV等数据平面加速技术的情况。

有关Multus的更多信息，请参阅[multus-cni](https://github.com/k8snetworkplumbingwg/multus-cni/tree/master/docs)文档。

Multus不能独立部署。它始终需要至少一个满足Kubernetes集群网络要求的常规CNI插件。该CNI插件将成为Multus的默认插件，用于为所有Pod提供主接口。使用默认选项部署K3s时，该CNI插件就是Flannel。

K3s会在`$DATA_DIR/data/cni`中查找CNI插件二进制文件。默认位置是`/var/lib/rancher/k3s/data/cni`。额外的CNI插件应安装到此位置。

在2024年10月发布的版本之前，CNI二进制文件属于K3s用户空间工具包的一部分，位于`$DATA_DIR/data/$HASH/bin`，其中的哈希值对于每个K3s版本都是唯一的。
这使得部署额外的CNI插件变得困难，因为每次升级K3s时，该路径都会变化。
如果将Multus部署到较旧版本的K3s，应使用`/var/lib/rancher/k3s/data/current/bin/`作为CNI二进制文件目录，但要注意，每次升级K3s时都需要重新部署这些插件。

### 搭配IPAM插件部署

需要使用IP地址管理（IPAM）插件，为Multus创建的额外接口分配IP地址。可以安装一个或多个IPAM；以下每个示例均展示单个IPAM插件的用法，但你可以按需将它们组合使用。

以下helm部署示例将部署一个DaemonSet，用于创建Multus Pod，将所需的CNI二进制文件安装到`/var/lib/rancher/k3s/data/cni/`，并将Multus CNI配置安装到`/var/lib/rancher/k3s/agent/etc/cni/net.d`。

:::warning
从4.3.009版本开始，rke2-multus已拆分为两个chart：一个用于CRD，另一个用于部署和配置。
将CRD拆分到独立的chart会改变它们的所有权，因此你需要在HelmChart中设置`takeOwnership: true`。
:::

<Tabs groupId="MultusIPAMplugins">
<TabItem value="host-local" default>
host-local IPAM插件从一组地址范围中分配IP地址。它将状态存储在主机本地文件系统上，因此可以确保单台主机上IP地址的唯一性。所以，我们不建议在多节点集群中使用它。此IPAM插件不需要任何额外部署。更多信息：https://www.cni.dev/plugins/current/ipam/host-local/。

要使用host-local插件，请使用以下配置部署Multus：
```yaml
apiVersion: helm.cattle.io/v1
kind: HelmChart
metadata:
  name: multus-crd
  namespace: kube-system
spec:
  repo: https://rke2-charts.rancher.io
  chart: rke2-multus-crd
  version: 4.3.204 # Always use the same version for both charts
  targetNamespace: kube-system
  takeOwnership: true
---
apiVersion: helm.cattle.io/v1
kind: HelmChart
metadata:
  name: multus
  namespace: kube-system
spec:
  repo: https://rke2-charts.rancher.io
  chart: rke2-multus
  version: 4.3.204 # Always use the same version for both charts
  targetNamespace: kube-system
  valuesContent: |-
    config:
      fullnameOverride: multus
      cni_conf:
        confDir: /var/lib/rancher/k3s/agent/etc/cni/net.d
        binDir: /var/lib/rancher/k3s/data/cni/
        kubeconfig: /var/lib/rancher/k3s/agent/etc/cni/net.d/multus.d/multus.kubeconfig
        # Comment the following line when using rke2-multus < v4.2.202
        multusAutoconfigDir: /var/lib/rancher/k3s/agent/etc/cni/net.d
```

</TabItem>
<TabItem value="Whereabouts">
[Whereabouts](https://github.com/k8snetworkplumbingwg/whereabouts)是一个IP地址管理（IPAM）CNI插件，可在整个集群范围内分配IP地址。

要使用Whereabouts IPAM插件，请使用以下配置部署Multus：
```yaml
apiVersion: helm.cattle.io/v1
kind: HelmChart
metadata:
  name: multus-crd
  namespace: kube-system
spec:
  repo: https://rke2-charts.rancher.io
  chart: rke2-multus-crd
  version: 4.3.204 # Always use the same version for both charts
  targetNamespace: kube-system
  takeOwnership: true
---
apiVersion: helm.cattle.io/v1
kind: HelmChart
metadata:
  name: multus
  namespace: kube-system
spec:
  repo: https://rke2-charts.rancher.io
  chart: rke2-multus
  version: 4.3.204 # Always use the same version for both charts
  targetNamespace: kube-system
  valuesContent: |-
    config:
      fullnameOverride: multus
      cni_conf:
        confDir: /var/lib/rancher/k3s/agent/etc/cni/net.d
        binDir: /var/lib/rancher/k3s/data/cni/
        kubeconfig: /var/lib/rancher/k3s/agent/etc/cni/net.d/multus.d/multus.kubeconfig
        # Comment the following line when using rke2-multus < v4.2.202
        multusAutoconfigDir: /var/lib/rancher/k3s/agent/etc/cni/net.d
    rke2-whereabouts:
      fullnameOverride: whereabouts
      enabled: true
      cniConf:
        confDir: /var/lib/rancher/k3s/agent/etc/cni/net.d
        binDir: /var/lib/rancher/k3s/data/cni/
```

在K3s上使用whereabouts时，必须在NetworkAttachmentDefinition的`ipam`配置中，将`configuration_path`设置为`/var/lib/rancher/k3s/agent/etc/cni/net.d/whereabouts.d/whereabouts.conf`。
例如，在搭配macvlan插件使用whereabouts作为IPAM时：
```yaml
apiVersion: k8s.cni.cncf.io/v1
kind: NetworkAttachmentDefinition
metadata:
  name: macvlan-whereabouts
spec:
  config: |-
    {
      "cniVersion": "1.0.0",
      "type": "macvlan",
      "master": "eth0",
      "mode": "bridge",
      "ipam": {
        "type": "whereabouts",
        "range": "172.17.0.0/24",
        "gateway": "172.17.0.1",
        "configuration_path": "/var/lib/rancher/k3s/agent/etc/cni/net.d/whereabouts.d/whereabouts.conf"
      }
    }
```

</TabItem>
<TabItem value="Multus DHCP daemon">
当网络中已有DHCP服务器运行时，可以部署dhcp IPAM插件。此daemonset负责定期续订DHCP租约。有关更多信息，请查阅[DHCP IPAM插件](https://www.cni.dev/plugins/current/ipam/dhcp/)的官方文档。

要使用DHCP插件，请使用以下配置部署Multus：
```yaml
apiVersion: helm.cattle.io/v1
kind: HelmChart
metadata:
  name: multus-crd
  namespace: kube-system
spec:
  repo: https://rke2-charts.rancher.io
  chart: rke2-multus-crd
  version: 4.3.204 # Always use the same version for both charts
  targetNamespace: kube-system
  takeOwnership: true
---
apiVersion: helm.cattle.io/v1
kind: HelmChart
metadata:
  name: multus
  namespace: kube-system
spec:
  repo: https://rke2-charts.rancher.io
  chart: rke2-multus
  version: 4.3.204 # Always use the same version for both charts
  targetNamespace: kube-system
  valuesContent: |-
    config:
      fullnameOverride: multus
      cni_conf:
        confDir: /var/lib/rancher/k3s/agent/etc/cni/net.d
        binDir: /var/lib/rancher/k3s/data/cni/
        kubeconfig: /var/lib/rancher/k3s/agent/etc/cni/net.d/multus.d/multus.kubeconfig
        # Comment the following line when using rke2-multus < v4.2.202
        multusAutoconfigDir: /var/lib/rancher/k3s/agent/etc/cni/net.d
    manifests:
      dhcpDaemonSet: true
```

</TabItem>
</Tabs>

### 使用Multus

部署Multus后，你可以创建NetworkAttachmentDefinition资源，并在Pod规约中引用它们，以附加额外接口。
例如，使用上述whereabouts示例时，可以通过`k8s.v1.cni.cncf.io/networks`注解，在Pod上创建`eth1`接口：
```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: multus-demo
  labels:
    app: multus-demo
spec:
  replicas: 1
  selector:
    matchLabels:
      app: multus-demo
  template:
    metadata:
      annotations:
        k8s.v1.cni.cncf.io/networks: macvlan-whereabouts@eth1
      labels:
        app: multus-demo
    spec:
      containers:
      - name: shell
        image: docker.io/rancher/mirrored-library-busybox:1.36.1
        imagePullPolicy: IfNotPresent
        command:
          - sleep
          - "3600"
```

有关更多信息和示例，请参阅上游文档。
