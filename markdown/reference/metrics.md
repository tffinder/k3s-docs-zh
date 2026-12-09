---
title: 指标
---

import Label from '@site/src/components/Label';

K3s提供了用于监控集群健康状况和性能的指标。

大多数指标由各个组件提供。有关更多信息，请参阅以下特定组件的文档：
* [coredns指标](https://coredns.io/plugins/metrics/)
* [etcd指标](https://etcd.io/docs/v3.5/metrics/)

其他组件也可能提供额外指标。对于上面未列出的组件，请查阅其上游项目文档。

## Supervisor指标

使用`supervisor-metrics: true`启动K3s时，K3s进程会公开指标，可通过每个节点的`/metrics`端点访问，端口为`6443`：

```sh
kubectl get --server https://NODENAME:6443 --raw /metrics
```

K3s supervisor进程公开的指标包括：
* K3s集群管理指标
* [Lasso控制器指标](https://github.com/rancher/lasso/blob/main/README.md#lasso-controller)
* [Kubernetes客户端和工作队列指标](https://github.com/kubernetes/client-go/blob/master/README.md)
* [Kubernetes节点指标](https://kubernetes.io/docs/reference/instrumentation/node-metrics/)
* [Kubernetes组件指标](https://kubernetes.io/docs/reference/instrumentation/metrics/)
* [Go运行时指标](https://pkg.go.dev/runtime/metrics#hdr-Supported_metrics)
* 如果启用了K3s嵌入式镜像仓库，还包括[Spegel指标](https://spegel.dev/docs/metrics/)和[libp2p指标](https://github.com/libp2p/go-libp2p/blob/master/README.md)

K3s在K3s主进程中运行所有Kubernetes组件。
由于Kubernetes的每个进程使用一个Prometheus指标注册表，因此可通过所有公开的指标端点获取全部组件的指标。
如果抓取所有独立的指标端点，您可能会发现收集到了重复指标。
只需抓取一个K3s指标端点，即可获取所有嵌入式Kubernetes组件的指标。

## K3s集群管理指标

### k3s_certificate_expiration_seconds

证书的剩余有效期（以秒为单位），按证书主体和用途标记。
- 类型：Gauge
- 标签：<Label>subject</Label> <Label>usage</Label>

### k3s_loadbalancer_server_connections

当前与负载均衡器服务端的连接数，按负载均衡器名称和服务端地址标记。
- 类型：Gauge
- 标签：<Label>name</Label> <Label>server</Label>

### k3s_loadbalancer_server_health

负载均衡器后端服务器的当前健康状态，按负载均衡器名称和服务器地址标记。  
状态为枚举值：0=INVALID、1=FAILED、2=STANDBY、3=UNCHECKED、4=RECOVERING、5=HEALTHY、6=PREFERRED、7=ACTIVE。
- 类型：Gauge
- 标签：<Label>name</Label> <Label>server</Label>

### k3s_loadbalancer_dial_duration_seconds

与后端服务器建立连接所需的时间（以秒为单位），按负载均衡器名称和成功/失败状态标记。
- 类型：Histogram
- 标签：<Label>name</Label> <Label>status</Label>

### k3s_etcd_snapshot_save_duration_seconds

完成etcd快照过程所需的总时间（以秒为单位），按成功/失败状态标记。
- 类型：Histogram
- 标签：<Label>status</Label>

### k3s_etcd_snapshot_save_local_duration_seconds

保存本地快照文件所需的总时间（以秒为单位），按成功/失败状态标记。
- 类型：Histogram
- 标签：<Label>status</Label>

### k3s_etcd_snapshot_save_s3_duration_seconds

将快照文件上传到S3所需的总时间（以秒为单位），按成功/失败状态标记。
- 类型：Histogram
- 标签：<Label>status</Label>

### k3s_etcd_snapshot_reconcile_duration_seconds

同步etcd快照列表所需的总时间（以秒为单位），按成功/失败状态标记。
- 类型：Histogram
- 标签：<Label>status</Label>

### k3s_etcd_snapshot_reconcile_local_duration_seconds

列出本地快照文件所需的总时间（以秒为单位），按成功/失败状态标记。
- 类型：Histogram
- 标签：<Label>status</Label>

### k3s_etcd_snapshot_reconcile_s3_duration_seconds

列出S3快照文件所需的总时间（以秒为单位），按成功/失败状态标记。
- 类型：Histogram
- 标签：<Label>status</Label>
