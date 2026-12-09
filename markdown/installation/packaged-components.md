---
title: 管理打包组件
---

## 自动部署清单（AddOn）

在服务器节点上，`/var/lib/rancher/k3s/server/manifests`中的任何文件都会以类似`kubectl apply`的方式自动部署到Kubernetes，这既发生在启动时，也发生在磁盘上的文件更改时。从此目录删除文件并不会从集群中删除相应资源。

清单以`kube-system`命名空间中的`AddOn`自定义资源进行跟踪。应用清单文件时遇到的任何错误或警告，都可以通过对相应`AddOn`使用`kubectl describe`来查看；也可以使用`kubectl get event -n kube-system`查看该命名空间的所有事件，包括部署控制器产生的事件。

### 打包组件

K3s附带多个打包组件，它们通过manifests目录作为AddOn部署：`coredns`、`traefik`、`local-storage`和`metrics-server`。内嵌的`servicelb` LoadBalancer控制器没有清单文件，但出于历史原因，可以像禁用`AddOn`一样禁用它。

打包组件的清单由K3s管理，不应修改。每次启动K3s时，这些文件都会被重新写入磁盘，以确保其完整性。

### 用户AddOn

你可以将其他文件放到manifests目录中，作为`AddOn`部署。每个文件可以包含多个Kubernetes资源，并使用`---` YAML文档分隔符分隔。有关在清单中组织资源的详细信息，请参阅Kubernetes文档中的[管理资源](https://kubernetes.io/docs/concepts/cluster-administration/manage-deployment/)部分。

#### 文件命名要求

清单目录中每个文件的`AddOn`名称派生自该文件的基本名称。 
请确保manifests目录（或其任何子目录）中的所有文件名称唯一，并符合Kubernetes的[对象命名限制](https://kubernetes.io/docs/concepts/overview/working-with-objects/names/)。
还应注意不要与默认K3s打包组件所使用的名称冲突，即使这些组件已被禁用。

如果文件名包含下划线，就会报告如下错误：
> `Failed to process config: failed to process /var/lib/rancher/k3s/server/manifests/example_manifest.yaml:
   Addon.k3s.cattle.io "example_manifest" is invalid: metadata.name: Invalid value: "example_manifest": 
   a lowercase RFC 1123 subdomain must consist of lower case alphanumeric characters, '-' or '.', and must start and end with an alphanumeric character
   (e.g. 'example.com', regex used for validation is '[a-z0-9]([-a-z0-9]*[a-z0-9])?(\\.[a-z0-9]([-a-z0-9]*[a-z0-9])?)*')`

:::danger
如果有多个服务器节点，并在不止一个服务器上放置了额外的AddOn清单，你需要自行确保这些节点上的文件保持同步。K3s不会在节点之间同步AddOn内容；如果不同服务器尝试部署相互冲突的清单，也无法保证其行为正确。
:::

## 禁用清单

有两种方式可以禁用manifests目录中特定内容的部署。

### 使用`--disable`标志

上文列出的打包组件对应的AddOn，以及放入`manifests`目录的任何额外清单对应的AddOn，都可以使用`--disable`标志禁用。被禁用的AddOn会被主动从集群中卸载，其源文件也会从`manifests`目录中删除。

例如，要禁止在新集群中安装traefik，或从现有集群中卸载它并移除其清单，可以使用`--disable=traefik`启动K3s。可以用逗号分隔多个名称，或重复指定该标志，以禁用多个项目。

### 使用.skip文件

对于`/var/lib/rancher/k3s/server/manifests`下的任何文件，都可以创建一个`.skip`文件，使K3s忽略对应的清单。`.skip`文件的内容无关紧要，系统只检查其是否存在。请注意，在AddOn已创建之后再创建`.skip`文件，不会删除或以其他方式修改该AddOn或其创建的资源；系统只是将相应清单文件视为不存在。

例如，在首次启动K3s之前，于manifests目录中创建一个空的`traefik.yaml.skip`文件，将使K3s跳过部署`traefik.yaml`：
```bash
$ ls /var/lib/rancher/k3s/server/manifests
ccm.yaml      local-storage.yaml  rolebindings.yaml  traefik.yaml.skip
coredns.yaml  traefik.yaml

$ kubectl get pods -A
NAMESPACE     NAME                                     READY   STATUS    RESTARTS   AGE
kube-system   local-path-provisioner-64ffb68fd-xx98j   1/1     Running   0          74s
kube-system   metrics-server-5489f84d5d-7zwkt          1/1     Running   0          74s
kube-system   coredns-85cb69466-vcq7j                  1/1     Running   0          74s
```

如果在创建`traefik.skip`文件之前已经部署了Traefik，Traefik会保持原样，且不会受到今后K3s升级时更新的影响。

## Helm AddOn

有关通过自动部署清单管理Helm chart的信息，请参阅[Helm](../add-ons/helm.md)部分。



