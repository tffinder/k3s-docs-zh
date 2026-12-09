---
title: Helm
---

Helm是Kubernetes首选的包管理工具。Helm Chart为Kubernetes YAML清单文档提供模板语法。借助Helm，开发人员或集群管理员可以创建称为Chart的可配置模板，而不必只使用静态清单。有关创建自己的Chart目录的更多信息，请查看[https://helm.sh/docs/intro/quickstart/](https://helm.sh/docs/intro/quickstart/)上的文档。

K3s无需任何特殊配置即可支持Helm。只需确保已按照[集群访问](../cluster-access.md)文档正确设置kubeconfig路径。 

K3s包含一个[Helm控制器](https://github.com/k3s-io/helm-controller/)，它使用HelmChart自定义资源定义（CRD）来管理Helm Chart的安装、升级/重新配置和卸载。结合[自动部署AddOn清单](../installation/packaged-components.md)，只需在磁盘上创建一个文件，即可自动在集群中安装Helm Chart。

## 使用Helm控制器

[HelmChart自定义资源](https://github.com/k3s-io/helm-controller#helm-controller)涵盖了通常传递给`helm`命令行工具的大多数选项。

K3s还支持通过`helm-controller-arg`直接向`helm-controller`进程传递参数。
当你希望全局调整控制器行为时，这会很有用。

例如，要自定义分配给Helm作业Pod的CPU和内存资源：

```yaml
# /etc/rancher/k3s/config.yaml
helm-controller-arg:
  - 'job-resources={"requests": {"cpu": "0.2", "memory": "64M"}, "limits": {"cpu": "1", "memory": "256M"}}'
```

你可以在CLI形式中多次指定`helm-controller-arg`，也可以在配置文件中将其指定为YAML列表。

:::info 版本限制
`helm-controller-arg`标志自K3s 2026年7月发布版本起可用：v1.36.3+k3s1、v1.35.7+k3s1、v1.34.10+k3s1、v1.33.13+k3s2
:::


### HelmChart字段定义

:::note
`name`字段除了应遵循Kubernetes的[对象名称和ID](https://kubernetes.io/docs/concepts/overview/working-with-objects/names/)规则外，还应遵循Helm Chart命名约定。有关详细信息，请参阅[Helm最佳实践文档](https://helm.sh/docs/chart_best_practices/conventions/#chart-names)。
:::

| 字段 | 默认值 | 描述 | 等效的Helm参数/标志 |
|-------|---------|-------------|-------------------------------|
| metadata.name | | Helm Chart名称 | NAME |
| spec.chart | | 仓库中的Helm Chart名称，或指向Chart归档文件（.tgz）的完整HTTPS URL | CHART |
| spec.chartContent | | Base64编码的Chart归档文件.tgz，会覆盖spec.chart | CHART |
| spec.targetNamespace | default | Helm Chart的目标命名空间 | `--namespace` |
| spec.createNamespace | false | 如果目标命名空间不存在，则创建它 | `--create-namespace` |
| spec.version | | Helm Chart版本（从仓库安装时使用） | `--version` |
| spec.repo | | Helm Chart仓库URL | `--repo` |
| spec.repoCA | | 使用此CA证书包验证已启用HTTPS的服务器证书。应为包含一个或多个PEM编码CA证书的字符串。 | `--ca-file` |
| spec.repoCAConfigMap | | 对包含Helm应信任的CA证书的ConfigMap的引用。可以与`repoCA`一起使用，也可以代替它 | `--ca-file` |
| spec.plainHTTP | false | 使用不安全的HTTP连接下载Chart。 | `--plain-http` |
| spec.insecureSkipTLSVerify | false | 下载Chart时跳过TLS证书检查。 | `--insecure-skip-tls-verify` |
| spec.helmVersion | v3 | 要使用的Helm版本。目前仅支持`v3`。 |  |
| spec.bootstrap | false | 如果集群引导需要此Chart（例如Cloud Controller Manager等），则设置为True |  |
| spec.jobImage | | 指定安装Helm Chart时使用的镜像。例如rancher/klipper-helm:v0.3.0。 | |
| spec.podSecurityContext | | 用于Helm作业Pod的自定义[`v1.PodSecurityContext`](https://kubernetes.io/docs/reference/generated/kubernetes-api/v1.32/#podsecuritycontext-v1-core) | |
| spec.securityContext | | 用于Helm作业Pod中容器的自定义[`v1.SecurityContext`](https://kubernetes.io/docs/reference/generated/kubernetes-api/v1.32/#securitycontext-v1-core) | |
| spec.backOffLimit | 1000 | 指定将作业判定为失败前的重试次数。 | |
| spec.timeout | 300s | Helm操作的超时时间，以[时长字符串](https://pkg.go.dev/time#ParseDuration)表示（`300s`、`10m`、`1h`等） | `--timeout` |
| spec.failurePolicy | reinstall | 设置为`abort`时，将中止Helm操作，等待运维人员手动干预。 | |
| spec.authSecret | | 对类型为`kubernetes.io/basic-auth`的Secret的引用，其中保存Chart仓库的基本身份验证凭据。 | |
| spec.authPassCredentials | false | 将基本身份验证凭据传递给所有域。 | `--pass-credentials` |
| spec.dockerRegistrySecret | | 对类型为`kubernetes.io/dockerconfigjson`的Secret的引用，其中保存用作Chart仓库的基于OCI的镜像仓库的Docker身份验证凭据。 | |
| spec.set | | 覆盖简单的Chart值。这些值的优先级高于通过valuesContent设置的选项。 | `--set` / `--set-string` |
| spec.valuesContent | | 通过内联YAML内容覆盖复杂的Chart值 | `--values` |
| spec.valuesSecrets | | 通过引用外部Secret覆盖复杂的Chart值 | `--values` |

放在`/var/lib/rancher/k3s/server/static/`中的内容，可以在集群内部通过Kubernetes APIServer匿名访问。
此URL可以使用`spec.chart`字段中的特殊变量`%{KUBERNETES_API}%`进行模板化。 
例如，打包的Traefik组件从以下位置加载其Chart：`https://%{KUBERNETES_API}%/static/charts/traefik-VERSION.tgz`。

Chart值按以下顺序使用，优先级从低到高：
1. Chart默认值
1. HelmChart `spec.valuesContent`
2. HelmChart `spec.valuesSecrets`，按列出的Secret名称和键的顺序
3. HelmChartConfig `spec.valuesContent`
4. HelmChartConfig `spec.valuesSecrets`，按列出的Secret名称和键的顺序
5. HelmChart `spec.set`

下面的示例展示了如何从Bitnami Chart仓库部署Apache，并覆盖一些默认Chart值。请注意，HelmChart资源本身位于`kube-system`命名空间中，但Chart的资源将部署到`web`命名空间，该命名空间在同一个清单中创建。如果你希望将HelmChart资源与其部署的资源分开，这种方式会很有用。

```yaml
apiVersion: v1
kind: Namespace
metadata:
  name: web
---
apiVersion: helm.cattle.io/v1
kind: HelmChart
metadata:
  name: apache
  namespace: kube-system
spec:
  repo: https://charts.bitnami.com/bitnami
  chart: apache
  targetNamespace: web
  valuesContent: |-
    service:
      type: ClusterIP
    ingress:
      enabled: true
      hostname: www.example.com
    metrics:
      enabled: true
```

从需要身份验证的私有仓库部署Helm Chart的示例：

```yaml
apiVersion: helm.cattle.io/v1
kind: HelmChart
metadata:
  namespace: kube-system
  name: example-app
spec:
  targetNamespace: example-namespace
  createNamespace: true
  version: v1.2.3
  chart: example-app
  repo: https://secure-repo.example.com
  authSecret:
    name: example-repo-auth
  repoCAConfigMap:
    name: example-repo-ca
  valuesContent: |-
    image:
      tag: v1.2.2
---
apiVersion: v1
kind: Secret
metadata:
  namespace: kube-system
  name: example-repo-auth
type: kubernetes.io/basic-auth
stringData:
  username: user
  password: pass
---
apiVersion: v1
kind: ConfigMap
metadata:
  namespace: kube-system
  name: example-repo-ca
data:
  ca.crt: |-
    -----BEGIN CERTIFICATE-----
    <YOUR CERTIFICATE>
    -----END CERTIFICATE-----
```

### 从Secret获取Chart值

Chart值可以从外部管理的Secret中读取，而不必存储在`spec.set`或`spec.valuesContent`字段中。
向不支持通过`existingSecret`模式引用现有Secret的Chart传递凭据等机密信息时，应采用这种方式。

与其他Secret（`spec.authSecret`和`spec.dockerRegistrySecret`）一样，`spec.valuesSecrets`中引用的Secret必须与HelmChart位于同一命名空间。

列出的每个`valuesSecrets`条目都具有以下字段：

| 字段 | 描述 |
|-------|-------------|
| name | Secret的名称。必填。 
| keys | 用于读取值的键列表，值按列出的顺序使用。必填。 |
| ignoreUpdates | 将此Secret标记为可选，并且在Secret更改时不更新Chart。可选，默认为`false`。 |

* 如果将`ignoreUpdates`设置为`false`或未指定，则Secret及列出的所有键都必须存在。对所引用的值Secret的任何更改都会导致Chart使用新值进行更新。  
* 如果将`ignoreUpdates`设置为`true`，则在创建Chart时，或因相关资源的任何其他更改而更新Chart时，如果此Secret存在，就会使用它。对Secret的更改不会导致Chart更新。

使用包含两个键的现有Secret部署Helm Chart的示例：

```yaml
apiVersion: helm.cattle.io/v1
kind: HelmChart
metadata:
  namespace: kube-system
  name: example-app
spec:
  targetNamespace: example-namespace
  createNamespace: true
  version: v1.2.3
  chart: example-app
  repo: https://repo.example.com
  valuesContent: |-
    image:
      tag: v1.2.2
  valuesSecrets:
    - name: example-app-custom-values
      ignoreUpdates: false
      keys:
        - someValues
        - moreValues
---
apiVersion: v1
kind: Secret
metadata:
  namespace: kube-system
  name: example-app-custom-values
stringData:
  moreValues: |-
    database:
      address: db.example.com
      username: user
      password: pass
  someValues: |-
    adminUser:
      create: true
      username: admin
      password: secret
```

## 使用HelmChartConfig自定义打包组件

为了允许覆盖以HelmChart形式部署的打包组件（例如Traefik）的值，K3s支持通过HelmChartConfig资源自定义部署。HelmChartConfig资源必须与对应HelmChart的名称和命名空间匹配，并且支持提供额外的`valuesContent`，它将作为额外的值文件传递给`helm`命令。

### HelmChartConfig字段定义

| 字段 | 描述 |
|-------|-------------|
| metadata.name | Helm Chart名称，必须与HelmChart资源名称匹配。 |
| spec.valuesContent | 通过YAML文件内容覆盖复杂的默认Chart值。 |
| spec.valuesSecrets | 通过外部Secret覆盖复杂的默认Chart值。 |
| spec.failurePolicy | 设置为`abort`时，将中止Helm操作，等待运维人员手动干预。 |

:::note
如上所述，HelmChart的`spec.set`值会覆盖HelmChart和HelmChartConfig的`spec.valuesContent`与`spec.valuesSecrets`设置。
:::

例如，要自定义打包的Traefik Ingress配置，可以创建名为`/var/lib/rancher/k3s/server/manifests/traefik-config.yaml`的文件，并填入以下内容：

```yaml
apiVersion: helm.cattle.io/v1
kind: HelmChartConfig
metadata:
  name: traefik
  namespace: kube-system
spec:
  valuesContent: |-
    image:
      repository: docker.io/library/traefik
      tag: 3.3.5
    ports:
      web:
        forwardedHeaders:
          trustedIPs:
            - 10.0.0.0/8
```
