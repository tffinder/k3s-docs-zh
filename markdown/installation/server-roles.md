---
title: 管理服务器角色
---

使用`--cluster-init`启动K3s服务器时，会运行所有控制平面组件，包括apiserver、controller-manager、scheduler和etcd。可以禁用特定组件，以便将控制平面角色和etcd角色拆分到不同节点上。

:::info
本文档仅适用于使用嵌入式etcd的情况。不使用嵌入式etcd时，所有服务器都将具有控制平面角色，并运行控制平面组件。
:::

## 专用`etcd`节点
要创建仅具有`etcd`角色的服务器，请在禁用所有控制平面组件的情况下启动K3s：
```
curl -fL https://get.k3s.io | sh -s - server --cluster-init --disable-apiserver --disable-controller-manager --disable-scheduler
```

第一个节点将启动etcd，并等待其他`etcd`和/或`control-plane`节点加入。在加入另一台启用了`control-plane`组件的服务器之前，集群将无法使用。

## 专用`control-plane`节点
:::note
专用`control-plane`节点不能作为集群中的第一台服务器；加入专用`control-plane`节点之前，必须已存在一个具有`etcd`角色的节点。
:::

要创建仅具有`control-plane`角色的服务器，请在禁用etcd的情况下启动k3s：
```bash
curl -fL https://get.k3s.io | sh -s - server --token <token> --disable-etcd --server https://<etcd-only-node>:6443 
```

创建专用服务器节点后，可以在`kubectl get node`的输出中看到所选角色：
```bash
$ kubectl get nodes
NAME           STATUS   ROLES                       AGE     VERSION
k3s-server-1   Ready    etcd                        5h39m   v1.20.4+k3s1
k3s-server-2   Ready    control-plane,master        5h39m   v1.20.4+k3s1
```

## 为现有服务器添加角色

可以移除禁用标志并重启K3s，为现有专用节点添加角色。例如，如果想为专用`etcd`节点添加`control-plane`角色，可以从systemd单元或配置文件中移除`--disable-apiserver --disable-controller-manager --disable-scheduler`标志，然后重启服务。

## 配置文件语法

与所有其他CLI标志一样，你可以使用[配置文件](configuration.md#configuration-file)禁用组件，而不必将选项作为CLI标志传入。例如，要创建专用`etcd`节点，可以将以下值放入`/etc/rancher/k3s/config.yaml`：

```yaml
cluster-init: true
disable-apiserver: true
disable-controller-manager: true
disable-scheduler: true
```
