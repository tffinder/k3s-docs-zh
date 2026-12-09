---
title: 卷与存储
---

部署需要保留数据的应用程序时，需要创建持久存储。持久存储允许你将应用程序数据存储在运行该应用程序的Pod之外。这种存储方式使你能够保留应用程序数据，即使应用程序的Pod发生故障也是如此。

持久卷（PV）是Kubernetes集群中的一块存储，而持久卷声明（PVC）则是对存储的请求。有关PV和PVC工作原理的详细信息，请参阅Kubernetes官方[存储文档。](https://kubernetes.io/docs/concepts/storage/volumes/)

K3s作为符合标准的Kubernetes发行版，使用[容器存储接口（CSI）](https://github.com/container-storage-interface/spec/blob/master/spec.md)和[云提供商接口（CPI）](https://kubernetes.io/docs/tasks/administer-cluster/running-cloud-controller/)管理持久存储。

本页介绍如何使用本地存储提供程序或[Longhorn](#setting-up-longhorn)设置持久存储。


## 设置本地存储提供程序
K3s自带Rancher的Local Path Provisioner，它能够使用节点上的本地路径创建持久卷。请注意，这确实会将Pod永久绑定到承载该卷的节点；有关更多信息，请参阅[上游项目文档](https://github.com/rancher/local-path-provisioner/blob/master/README.md#usage)。

默认情况下，持久卷创建在主机文件系统的`/var/lib/rancher/k3s/storage`目录下（如果以rootless模式运行，则为`${HOME}/.rancher/k3s/storage`）。

### 自定义默认本地存储路径

你可以在server节点上传递`--default-local-storage-path`选项，自定义Local Path Provisioner存储持久卷数据的默认路径。还可以针对各个节点进一步自定义；详情请参阅官方文档。

安装或运行K3s server时，可以通过命令行标志进行配置：

```bash
curl -sfL https://get.k3s.io | sh -s - server --default-local-storage-path /opt/local-path-provisioner
```

也可以在`/etc/rancher/k3s/config.yaml`配置文件中定义：

```yaml
# /etc/rancher/k3s/config.yaml
default-local-storage-path: "/opt/local-path-provisioner"
```

### 使用示例

创建一个由hostPath提供存储的持久卷声明，以及一个使用它的Pod：

### pvc.yaml

```yaml
apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: local-path-pvc
  namespace: default
spec:
  accessModes:
    - ReadWriteOnce
  storageClassName: local-path
  resources:
    requests:
      storage: 2Gi
```

### pod.yaml

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: volume-test
  namespace: default
spec:
  containers:
  - name: volume-test
    image: nginx:stable-alpine
    imagePullPolicy: IfNotPresent
    volumeMounts:
    - name: volv
      mountPath: /data
    ports:
    - containerPort: 80
  volumes:
  - name: volv
    persistentVolumeClaim:
      claimName: local-path-pvc
```

应用yaml：

```bash
kubectl create -f pvc.yaml
kubectl create -f pod.yaml
```

确认PV和PVC已创建：

```bash
kubectl get pv
kubectl get pvc
```

两者的状态都应为Bound。

## 设置Longhorn

:::warning

Longhorn不支持ARM32。

::: 


K3s支持[Longhorn](https://github.com/longhorn/longhorn)，这是一个用于Kubernetes的开源分布式块存储系统。要使用它，必须首先在集群中的每个节点上满足[安装要求](https://longhorn.io/docs/latest/deploy/install/#installation-requirements)。

下面介绍一个简单示例。有关更多信息，请参阅[官方文档](https://longhorn.io/docs/latest/)。

应用longhorn.yaml以安装Longhorn：

```bash
kubectl apply -f https://raw.githubusercontent.com/longhorn/longhorn/v1.13.0/deploy/longhorn.yaml
```

Longhorn将安装在`longhorn-system`命名空间中。

创建一个持久卷声明，以及一个使用它的Pod：

### pvc.yaml

```yaml
apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: longhorn-volv-pvc
spec:
  accessModes:
    - ReadWriteOnce
  storageClassName: longhorn
  resources:
    requests:
      storage: 2Gi
```

### pod.yaml

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: volume-test
  namespace: default
spec:
  containers:
  - name: volume-test
    image: nginx:stable-alpine
    imagePullPolicy: IfNotPresent
    volumeMounts:
    - name: volv
      mountPath: /data
    ports:
    - containerPort: 80
  volumes:
  - name: volv
    persistentVolumeClaim:
      claimName: longhorn-volv-pvc
```

应用yaml以创建PVC和Pod：

```bash
kubectl create -f pvc.yaml
kubectl create -f pod.yaml
```

确认PV和PVC已创建：

```bash
kubectl get pv
kubectl get pvc
```

两者的状态都应为Bound。
