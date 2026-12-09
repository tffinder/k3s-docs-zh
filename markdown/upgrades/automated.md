---
title: 自动升级
---

## 概述

可以使用Rancher的system-upgrade-controller管理K3s集群升级。这是一种Kubernetes原生的集群升级方式。它使用[`Plan`](https://github.com/rancher/system-upgrade-controller/blob/master/doc/plan.md#planspec)自定义资源，以声明方式描述要升级哪些节点，以及升级到哪个版本。

计划定义升级策略和要求，还通过[标签选择器](https://kubernetes.io/docs/concepts/overview/working-with-objects/labels/)定义应升级哪些节点。下文提供了具有适合升级K3s集群的默认设置的计划。有关更高级的计划配置选项，请参阅上面链接的Plan文档。

系统升级控制器通过监视计划并选择节点，在这些节点上运行升级[Job](https://kubernetes.io/docs/concepts/workloads/controllers/jobs-run-to-completion/)，以安排升级。Job成功运行完成后，控制器会为运行该Job的节点添加相应标签。

:::warning
如果K3s集群由Rancher管理，应使用Rancher UI管理升级。
- 如果K3s集群是导入（注册）到Rancher中的，Rancher默认会管理system-upgrade-controller部署和计划。除非已在Rancher中禁用版本管理，否则不要执行本页中的步骤。  
  有关更多信息，请参阅[已注册RKE2和K3s集群的附加功能](https://ranchermanager.docs.rancher.com/how-to-guides/new-user-guides/kubernetes-clusters-in-rancher-setup/register-existing-clusters#_additional_features_for_registered_rke2_and_k3s_clusters)。
- 如果K3s集群由Rancher创建，Rancher将使用system agent管理版本升级。不要执行本页中的步骤。
- 如果K3s集群*不由*Rancher管理，可以执行以下步骤。
:::

## 使用系统升级控制器

要实现自动升级，必须执行以下操作：

1. 将system-upgrade-controller安装到集群中
1. 创建计划，描述要升级哪些节点组以及如何升级。

有关system-upgrade-controller的设计与架构，或其与K3s集成方式的更多详细信息，请参阅以下Git仓库：

- [system-upgrade-controller](https://github.com/rancher/system-upgrade-controller)
- [k3s-upgrade](https://github.com/k3s-io/k3s-upgrade)

:::tip
尝试升级到新的K3s版本时，需要遵守[Kubernetes版本偏差策略](https://kubernetes.io/releases/version-skew-policy)。请确保计划在升级时不会跳过中间的次要版本。system-upgrade-controller本身不会阻止对Kubernetes版本进行不受支持的变更。
:::

### 安装

 system-upgrade-controller清单会安装自定义资源定义、Deployment、服务账户、集群角色绑定和ConfigMap。要安装这些组件，请运行以下命令：

```bash
kubectl apply -f https://github.com/rancher/system-upgrade-controller/releases/latest/download/crd.yaml -f https://github.com/rancher/system-upgrade-controller/releases/latest/download/system-upgrade-controller.yaml
```
可以通过前面提到的ConfigMap对控制器进行配置和自定义，但必须删除控制器Pod才能应用这些更改。

### 配置
始终应先升级Server节点，再升级Agent节点。
因此，建议至少创建两个计划：一个用于升级Server（控制平面）节点，另一个用于升级Agent节点。
可以根据需要创建更多计划，以控制升级在各节点上的逐步推出过程。
创建计划后，控制器会获取这些计划并开始升级集群。  

以下两个示例计划以stable[发布通道](manual.md#release-channels)为目标，会持续将集群升级到当前稳定版本：

```yaml
# Server plan
apiVersion: upgrade.cattle.io/v1
kind: Plan
metadata:
  name: server-plan
  namespace: system-upgrade
spec:
  concurrency: 1
  cordon: true
  nodeSelector:
    matchExpressions:
    - key: node-role.kubernetes.io/control-plane
      operator: In
      values:
      - "true"
  serviceAccountName: system-upgrade
  upgrade:
    image: rancher/k3s-upgrade
  channel: https://update.k3s.io/v1-release/channels/stable
---
# Agent plan
apiVersion: upgrade.cattle.io/v1
kind: Plan
metadata:
  name: agent-plan
  namespace: system-upgrade
spec:
  concurrency: 1
  cordon: true
  nodeSelector:
    matchExpressions:
    - key: node-role.kubernetes.io/control-plane
      operator: DoesNotExist
  prepare:
    args:
    - prepare
    - server-plan
    image: rancher/k3s-upgrade
  serviceAccountName: system-upgrade
  upgrade:
    image: rancher/k3s-upgrade
  channel: https://update.k3s.io/v1-release/channels/stable
```

关于这些计划，有以下几点需要特别说明：

1. 必须在部署控制器的同一个命名空间中创建计划。
2. `concurrency`字段指定可以同时升级的节点数量。 
3. server-plan通过指定标签选择器，选择带有`node-role.kubernetes.io/control-plane`标签的节点，从而以Server节点为目标。agent-plan则通过指定标签选择器，选择不带该标签的节点，从而以Agent节点为目标。
4. agent-plan中的`prepare`步骤会使该计划的升级Job等待server-plan完成后才执行。此逻辑内置于prepare步骤使用的镜像中，并非system-upgrade-controller本身的一部分。
5. 两个计划的`channel`字段均设置为stable发布通道的URL。这会使控制器监视该URL，并在其解析为新版本时升级集群。这种方式能够很好地与[发布通道](manual.md#release-channels)配合使用。因此，可以使用以下通道来配置计划，确保集群始终自动升级到最新的K3s稳定版本。或者，也可以省略`channel`字段，并将`version`字段设置为某个特定的K3s版本：
   ```yaml
   apiVersion: upgrade.cattle.io/v1
   kind: Plan
   # ...
   spec:
     # ...
     version: v1.33.4+k3s1
   ```

控制器一旦发现计划的目标版本已确定，无论该版本是来自version字段还是通过轮询通道服务器得到的，都会开始升级。
修改计划后，控制器会重新评估该计划，并确定是否需要再次升级。
如果配置了通道，也会定期轮询该URL，以检查是否有新版本。

可以通过kubectl查看计划和Job，以监视升级进度：
```bash
kubectl -n system-upgrade get plans -o wide
kubectl -n system-upgrade get jobs
```

### 安排升级时间

通过在计划规约中设置`window`字段，可以将计划限制为仅在特定时间窗口内执行。
时间窗口字段与[kured调度选项](https://kured.dev/docs/configuration/#setting-a-schedule)兼容，并采用相同的格式。
例如：
```yaml
apiVersion: upgrade.cattle.io/v1
kind: Plan
# ...
spec:
  # ...
  window:
    days:
      - monday
      - tuesday
      - wednesday
      - thursday
      - friday
    startTime: 19:00
    endTime: 21:00
    timeZone: UTC
```

在时间窗口之外，不会创建用于执行计划升级的Job。Job一旦创建，即使时间窗口已结束，也可能继续运行。

## 防止降级

Kubernetes不支持降级控制平面组件。升级计划使用的k3s-upgrade镜像会拒绝降级K3s，从而导致计划失败。在计划中配置了`cordon: true`的节点，在失败后将保持禁止调度状态。

以下是一个集群示例，展示了失败的升级Pod和处于禁止调度状态的节点：

```shell-session
$ kubectl get pods -n system-upgrade
NAME                                                              READY   STATUS    RESTARTS   AGE
apply-k3s-server-on-ip-172-31-0-16-with-7af95590a5af8e8c3-2cdc6   0/1     Error     0          9m25s
apply-k3s-server-on-ip-172-31-10-23-with-7af95590a5af8e8c-9xvwg   0/1     Error     0          14m
apply-k3s-server-on-ip-172-31-13-213-with-7af95590a5af8e8-8j72v   0/1     Error     0          18m
system-upgrade-controller-7c4b84d5d9-kkzr6                        1/1     Running   0          20m
$ kubectl get nodes
NAME               STATUS                     ROLES                       AGE   VERSION
ip-172-31-0-16     Ready,SchedulingDisabled   control-plane,etcd,master   19h   v1.27.4+k3s1
ip-172-31-10-23    Ready,SchedulingDisabled   control-plane,etcd,master   19h   v1.27.4+k3s1
ip-172-31-13-213   Ready,SchedulingDisabled   control-plane,etcd,master   19h   v1.27.4+k3s1
ip-172-31-2-13     Ready                      <none>                      19h   v1.27.4+k3s1
```

可以使用以下任一方法，让处于禁止调度状态的节点恢复服务：
* 更改计划中的版本或通道，将目标版本设置为与集群当前运行的版本相同或更新的版本，使计划能够成功执行。
* 删除计划，并手动解除节点的禁止调度状态。
  使用`kubectl get plan -n system-upgrade`查找计划名称，然后使用`kubectl delete plan -n system-upgrade PLAN_NAME`将其删除。删除计划后，使用`kubectl uncordon NODE_NAME`逐一解除各节点的禁止调度状态。

## 安全性
启动的升级Job必须拥有很高的权限，才能对底层节点进行更改。默认情况下，其配置如下：
- 主机的`IPC`、`NET`和`PID`命名空间
- `CAP_SYS_BOOT`能力
- 将主机根目录以读写权限挂载到`/host`

