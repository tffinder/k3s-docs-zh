---
title: CIS加固指南
---

本文档为K3s生产环境安装提供具体的加固指导，概述了满足互联网安全中心（CIS）Kubernetes基准控制项所需的配置和控制措施。

K3s默认应用并启用了多项安全缓解措施，无需修改即可通过多项Kubernetes CIS控制项检查。但有一些值得注意的例外，需要人工干预才能完全符合CIS基准：

1. K3s不会修改主机操作系统。任何主机级别的修改都需要手动完成。
2. 某些针对`NetworkPolicies`和`PodSecurityStandards`（v1.24及更早版本中为`PodSecurityPolicies`）的CIS策略控制项会限制集群功能。您必须在命令行标志或配置文件中添加相应选项（启用准入插件），明确选择让K3s配置这些控制项，同时还需手动应用适当的策略。下文各节将提供更多详细信息。

CIS基准的第一部分（1.1）主要涉及Pod清单的权限和所有权。由于所有核心组件都打包在单个二进制文件中，K3s的核心组件不使用这些清单。

## 主机级别的要求

主机级别的要求涉及两个方面：内核参数和etcd进程/目录配置。本节将概述这些要求。

### 确保设置了`protect-kernel-defaults`

这是一个kubelet标志，如果所需的内核参数未设置，或设置的值与kubelet默认值不同，kubelet将退出。

> **注意：**`protect-kernel-defaults`在K3s中作为顶层标志提供。

#### 设置内核参数

创建名为`/etc/sysctl.d/90-kubelet.conf`的文件，并添加以下片段。然后运行`sysctl -p /etc/sysctl.d/90-kubelet.conf`。

```bash
vm.panic_on_oom=0
vm.overcommit_memory=1
kernel.panic=10
kernel.panic_on_oops=1
```

## Kubernetes组件的配置


以下配置应放入[配置文件](../installation/configuration.md#configuration-file)中，其中包含加固Kubernetes组件所需的所有修复措施。


<Tabs groupId="pod-sec" queryString>
<TabItem value="v1.29 and Newer" default>

```yaml
protect-kernel-defaults: true
secrets-encryption: true
kube-apiserver-arg:
  - "enable-admission-plugins=NodeRestriction,EventRateLimit"
  - 'admission-control-config-file=/var/lib/rancher/k3s/server/psa.yaml'
  - 'audit-log-path=/var/lib/rancher/k3s/server/logs/audit.log'
  - 'audit-policy-file=/var/lib/rancher/k3s/server/audit.yaml'
  - 'audit-log-maxage=30'
  - 'audit-log-maxbackup=10'
  - 'audit-log-maxsize=100'
  - 'service-account-extend-token-expiration=false'
kube-controller-manager-arg:
  - 'terminated-pod-gc-threshold=100'
kubelet-arg:
  - 'streaming-connection-idle-timeout=5m'
  - "tls-cipher-suites=TLS_ECDHE_ECDSA_WITH_AES_256_GCM_SHA384,TLS_ECDHE_RSA_WITH_AES_256_GCM_SHA384,TLS_ECDHE_ECDSA_WITH_AES_128_GCM_SHA256,TLS_ECDHE_RSA_WITH_AES_128_GCM_SHA256,TLS_ECDHE_ECDSA_WITH_CHACHA20_POLY1305,TLS_ECDHE_RSA_WITH_CHACHA20_POLY1305"
```

</TabItem>
<TabItem value="v1.25 - v1.28" default>

```yaml
protect-kernel-defaults: true
secrets-encryption: true
kube-apiserver-arg:
  - "enable-admission-plugins=NodeRestriction,EventRateLimit"
  - 'admission-control-config-file=/var/lib/rancher/k3s/server/psa.yaml'
  - 'audit-log-path=/var/lib/rancher/k3s/server/logs/audit.log'
  - 'audit-policy-file=/var/lib/rancher/k3s/server/audit.yaml'
  - 'audit-log-maxage=30'
  - 'audit-log-maxbackup=10'
  - 'audit-log-maxsize=100'
kube-controller-manager-arg:
  - 'terminated-pod-gc-threshold=10'
kubelet-arg:
  - 'streaming-connection-idle-timeout=5m'
  - "tls-cipher-suites=TLS_ECDHE_ECDSA_WITH_AES_256_GCM_SHA384,TLS_ECDHE_RSA_WITH_AES_256_GCM_SHA384,TLS_ECDHE_ECDSA_WITH_AES_128_GCM_SHA256,TLS_ECDHE_RSA_WITH_AES_128_GCM_SHA256,TLS_ECDHE_ECDSA_WITH_CHACHA20_POLY1305,TLS_ECDHE_RSA_WITH_CHACHA20_POLY1305"
```

</TabItem>

<TabItem value="v1.24 and Older" default>

```yaml
protect-kernel-defaults: true
secrets-encryption: true
kube-apiserver-arg:
  - 'enable-admission-plugins=NodeRestriction,PodSecurityPolicy,NamespaceLifecycle,ServiceAccount'
  - 'audit-log-path=/var/lib/rancher/k3s/server/logs/audit.log'
  - 'audit-policy-file=/var/lib/rancher/k3s/server/audit.yaml'
  - 'audit-log-maxage=30'
  - 'audit-log-maxbackup=10'
  - 'audit-log-maxsize=100'
kube-controller-manager-arg:
  - 'terminated-pod-gc-threshold=10'
kubelet-arg:
  - 'streaming-connection-idle-timeout=5m'
  - 'make-iptables-util-chains=true'
  - "tls-cipher-suites=TLS_ECDHE_ECDSA_WITH_AES_256_GCM_SHA384,TLS_ECDHE_RSA_WITH_AES_256_GCM_SHA384,TLS_ECDHE_ECDSA_WITH_AES_128_GCM_SHA256,TLS_ECDHE_RSA_WITH_AES_128_GCM_SHA256,TLS_ECDHE_ECDSA_WITH_CHACHA20_POLY1305,TLS_ECDHE_RSA_WITH_CHACHA20_POLY1305"
```

</TabItem>
</Tabs>

## Kubernetes运行时要求

符合CIS基准的运行时要求主要围绕Pod安全（通过PSP或PSA）、网络策略以及API Server审计日志。本节将概述这些要求。

默认情况下，K3s不包含任何Pod安全策略或网络策略。不过，K3s自带一个控制器，如果创建了网络策略，该控制器就会强制实施这些策略。K3s默认不启用审计，因此必须手动创建审计日志配置和审计策略。默认情况下，K3s运行时启用的准入控制器包括`PodSecurity`和`NodeRestriction`等。

### Pod安全

<Tabs groupId="pod-sec" queryString>
<TabItem value="v1.25 and Newer" default>

K3s v1.25及更新版本支持使用[Pod安全准入（PSA）](https://kubernetes.io/docs/concepts/security/pod-security-admission/)来控制Pod安全。向K3s server传入以下标志即可启用PSA：
```
--kube-apiserver-arg="admission-control-config-file=/var/lib/rancher/k3s/server/psa.yaml"
```

应将策略写入`/var/lib/rancher/k3s/server`目录下名为`psa.yaml`的文件。 

以下是一个符合要求的PSA示例：
```yaml
apiVersion: apiserver.config.k8s.io/v1
kind: AdmissionConfiguration
plugins:
- name: PodSecurity
  configuration:
    apiVersion: pod-security.admission.config.k8s.io/v1beta1
    kind: PodSecurityConfiguration
    defaults:
      enforce: "restricted"
      enforce-version: "latest"
      audit: "restricted"
      audit-version: "latest"
      warn: "restricted"
      warn-version: "latest"
    exemptions:
      usernames: []
      runtimeClasses: []
      namespaces: [kube-system, compliance-operator-system]
```
</TabItem>
<TabItem value="v1.24 and Older" default>

K3s v1.24及更早版本支持使用[Pod安全策略（PSP）](https://kubernetes.io/docs/concepts/security/pod-security-policy/)来控制Pod安全。向K3s server传入以下标志即可启用PSP：

```
--kube-apiserver-arg="enable-admission-plugins=NodeRestriction,PodSecurityPolicy"
```
这会在保留`NodeRestriction`插件的同时启用`PodSecurityPolicy`。 

启用PSP后，可以应用策略，以满足CIS基准第5.2节中描述的必要控制项。

以下是一个符合要求的PSP示例：

```yaml
apiVersion: policy/v1beta1
kind: PodSecurityPolicy
metadata:
  name: restricted-psp
spec:
  privileged: false                # CIS - 5.2.1
  allowPrivilegeEscalation: false  # CIS - 5.2.5
  requiredDropCapabilities:        # CIS - 5.2.7/8/9
    - ALL
  volumes:
    - 'configMap'
    - 'emptyDir'
    - 'projected'
    - 'secret'
    - 'downwardAPI'
    - 'csi'
    - 'persistentVolumeClaim'
    - 'ephemeral'
  hostNetwork: false               # CIS - 5.2.4
  hostIPC: false                   # CIS - 5.2.3
  hostPID: false                   # CIS - 5.2.2
  runAsUser:
    rule: 'MustRunAsNonRoot'       # CIS - 5.2.6
  seLinux:
    rule: 'RunAsAny'
  supplementalGroups:
    rule: 'MustRunAs'
    ranges:
      - min: 1
        max: 65535
  fsGroup:
    rule: 'MustRunAs'
    ranges:
      - min: 1
        max: 65535
  readOnlyRootFilesystem: false
```

要使上述PSP生效，我们需要创建一个ClusterRole和一个ClusterRoleBinding。还需要包含一个"系统无限制策略"，供需要额外权限的系统级Pod使用，以及一项额外的策略，允许使用servicelb正常运行所需的sysctl。

将上述配置与下一节介绍的[网络策略](#networkpolicies)合并后，可以作为单个文件放入`/var/lib/rancher/k3s/server/manifests`目录。以下是一个`policy.yaml`文件示例： 

```yaml
apiVersion: policy/v1beta1
kind: PodSecurityPolicy
metadata:
  name: restricted-psp
spec:
  privileged: false
  allowPrivilegeEscalation: false
  requiredDropCapabilities:
    - ALL
  volumes:
    - 'configMap'
    - 'emptyDir'
    - 'projected'
    - 'secret'
    - 'downwardAPI'
    - 'csi'
    - 'persistentVolumeClaim'
    - 'ephemeral'
  hostNetwork: false
  hostIPC: false
  hostPID: false
  runAsUser:
    rule: 'MustRunAsNonRoot'
  seLinux:
    rule: 'RunAsAny'
  supplementalGroups:
    rule: 'MustRunAs'
    ranges:
      - min: 1
        max: 65535
  fsGroup:
    rule: 'MustRunAs'
    ranges:
      - min: 1
        max: 65535
  readOnlyRootFilesystem: false
---
apiVersion: policy/v1beta1
kind: PodSecurityPolicy
metadata:
  name: system-unrestricted-psp
  annotations:
    seccomp.security.alpha.kubernetes.io/allowedProfileNames: '*'
spec:
  allowPrivilegeEscalation: true
  allowedCapabilities:
  - '*'
  fsGroup:
    rule: RunAsAny
  hostIPC: true
  hostNetwork: true
  hostPID: true
  hostPorts:
  - max: 65535
    min: 0
  privileged: true
  runAsUser:
    rule: RunAsAny
  seLinux:
    rule: RunAsAny
  supplementalGroups:
    rule: RunAsAny
  volumes:
  - '*'
---
apiVersion: policy/v1beta1
kind: PodSecurityPolicy
metadata:
  name: svclb-psp
  annotations:
    seccomp.security.alpha.kubernetes.io/allowedProfileNames: '*'
spec:
  allowPrivilegeEscalation: false
  allowedCapabilities:
  - NET_ADMIN
  allowedUnsafeSysctls:
  - net.ipv4.ip_forward
  - net.ipv6.conf.all.forwarding
  fsGroup:
    rule: RunAsAny
  hostPorts:
  - max: 65535
    min: 0
  runAsUser:
    rule: RunAsAny
  seLinux:
    rule: RunAsAny
  supplementalGroups:
    rule: RunAsAny
---
apiVersion: rbac.authorization.k8s.io/v1
kind: ClusterRole
metadata:
  name: psp:restricted-psp
rules:
- apiGroups:
  - policy
  resources:
  - podsecuritypolicies
  verbs:
  - use
  resourceNames:
  - restricted-psp
---
apiVersion: rbac.authorization.k8s.io/v1
kind: ClusterRole
metadata:
  name: psp:system-unrestricted-psp
rules:
- apiGroups:
  - policy
  resources:
  - podsecuritypolicies
  resourceNames:
  - system-unrestricted-psp
  verbs:
  - use
---
apiVersion: rbac.authorization.k8s.io/v1
kind: ClusterRole
metadata:
  name: psp:svclb-psp
rules:
- apiGroups:
  - policy
  resources:
  - podsecuritypolicies
  resourceNames:
  - svclb-psp
  verbs:
  - use
---
apiVersion: rbac.authorization.k8s.io/v1
kind: ClusterRoleBinding
metadata:
  name: default:restricted-psp
roleRef:
  apiGroup: rbac.authorization.k8s.io
  kind: ClusterRole
  name: psp:restricted-psp
subjects:
- kind: Group
  name: system:authenticated
  apiGroup: rbac.authorization.k8s.io
---
apiVersion: rbac.authorization.k8s.io/v1
kind: ClusterRoleBinding
metadata:
  name: system-unrestricted-node-psp-rolebinding
roleRef:
  apiGroup: rbac.authorization.k8s.io
  kind: ClusterRole
  name: psp:system-unrestricted-psp
subjects:
- apiGroup: rbac.authorization.k8s.io
  kind: Group
  name: system:nodes
---
apiVersion: rbac.authorization.k8s.io/v1
kind: RoleBinding
metadata:
  name: system-unrestricted-svc-acct-psp-rolebinding
  namespace: kube-system
roleRef:
  apiGroup: rbac.authorization.k8s.io
  kind: ClusterRole
  name: psp:system-unrestricted-psp
subjects:
- apiGroup: rbac.authorization.k8s.io
  kind: Group
  name: system:serviceaccounts
---
apiVersion: rbac.authorization.k8s.io/v1
kind: RoleBinding
metadata:
  name: svclb-psp-rolebinding
  namespace: kube-system
roleRef:
  apiGroup: rbac.authorization.k8s.io
  kind: ClusterRole
  name: psp:svclb-psp
subjects:
- kind: ServiceAccount
  name: svclb
---
kind: NetworkPolicy
apiVersion: networking.k8s.io/v1
metadata:
  name: intra-namespace
  namespace: kube-system
spec:
  podSelector: {}
  ingress:
    - from:
      - namespaceSelector:
          matchLabels:
            name: kube-system
---
kind: NetworkPolicy
apiVersion: networking.k8s.io/v1
metadata:
  name: intra-namespace
  namespace: default
spec:
  podSelector: {}
  ingress:
    - from:
      - namespaceSelector:
          matchLabels:
            name: default
---
kind: NetworkPolicy
apiVersion: networking.k8s.io/v1
metadata:
  name: intra-namespace
  namespace: kube-public
spec:
  podSelector: {}
  ingress:
    - from:
      - namespaceSelector:
          matchLabels:
            name: kube-public
```

</TabItem>
</Tabs>


> **注意：**CNI、DNS和Ingress等Kubernetes关键附加组件以Pod的形式在`kube-system`命名空间中运行。因此，此命名空间会采用限制较少的策略，以使这些组件能够正常运行。

### 网络策略（NetworkPolicies）

CIS要求所有命名空间都应用网络策略，以合理限制进入命名空间和Pod的流量。

网络策略应放在`/var/lib/rancher/k3s/server/manifests`目录中，它们会在启动时自动部署。

下面是一个符合要求的网络策略示例。

```yaml
kind: NetworkPolicy
apiVersion: networking.k8s.io/v1
metadata:
  name: intra-namespace
  namespace: kube-system
spec:
  podSelector: {}
  ingress:
    - from:
      - namespaceSelector:
          matchLabels:
            kubernetes.io/metadata.name: kube-system
```

应用这些限制后，除非明确放行，否则DNS会被阻止。以下网络策略允许DNS流量。

```yaml
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: default-network-dns-policy
  namespace: <NAMESPACE>
spec:
  ingress:
  - ports:
    - port: 53
      protocol: TCP
    - port: 53
      protocol: UDP
  podSelector:
    matchLabels:
      k8s-app: kube-dns
  policyTypes:
  - Ingress
```

如果未创建允许访问的网络策略，metrics-server和Traefik Ingress控制器默认会被阻止。请确保使用以下示例yaml：
```yaml
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: allow-all-metrics-server
  namespace: kube-system
spec:
  podSelector:
    matchLabels:
      k8s-app: metrics-server
  ingress:
  - {}
  policyTypes:
  - Ingress
---
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: allow-all-svclbtraefik-ingress
  namespace: kube-system
spec:
  podSelector: 
    matchLabels:
      svccontroller.k3s.cattle.io/svcname: traefik
  ingress:
  - {}
  policyTypes:
  - Ingress
---
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: allow-all-traefik-v121-ingress
  namespace: kube-system
spec:
  podSelector:
    matchLabels:
      app.kubernetes.io/name: traefik
  ingress:
  - {}
  policyTypes:
  - Ingress
```

:::info
对于另外创建的命名空间，运维人员必须照常管理其网络策略。
:::


### API服务器审计配置

CIS要求1.2.22至1.2.25与API服务器的审计日志配置有关。默认情况下，K3s不会创建日志目录和审计策略，因为审计要求取决于每个用户的策略和环境。

理想情况下，必须在启动K3s之前创建日志目录。建议设置严格的访问权限，以避免泄露潜在的敏感信息。

```bash
sudo mkdir -p -m 700 /var/lib/rancher/k3s/server/logs
```

下面提供了一个用于记录请求元数据的初始审计策略。应将此策略写入`/var/lib/rancher/k3s/server`目录中名为`audit.yaml`的文件。有关API服务器策略配置的详细信息，请参阅Kubernetes[文档](https://kubernetes.io/docs/tasks/debug/debug-cluster/audit/)。

```yaml
apiVersion: audit.k8s.io/v1
kind: Policy
rules:
- level: Metadata
```

这两项配置都必须作为参数传递给API服务器，如下所示：

<Tabs>
<TabItem value="config">

```yaml
kube-apiserver-arg:
  - 'admission-control-config-file=/var/lib/rancher/k3s/server/psa.yaml'
  - 'audit-log-path=/var/lib/rancher/k3s/server/logs/audit.log'
  - 'audit-policy-file=/var/lib/rancher/k3s/server/audit.yaml'
  - 'audit-log-maxage=30'
  - 'audit-log-maxbackup=10'
  - 'audit-log-maxsize=100'
  - 'service-account-extend-token-expiration=false'
```
</TabItem>
<TabItem value="cmdline">

```bash
--kube-apiserver-arg='audit-log-path=/var/lib/rancher/k3s/server/logs/audit.log'
--kube-apiserver-arg='audit-policy-file=/var/lib/rancher/k3s/server/audit.yaml'
```
</TabItem>

</Tabs>

必须重启K3s才能加载新配置。

```bash
sudo systemctl daemon-reload
sudo systemctl restart k3s.service
```

## 手动操作
以下是K3s应用上述配置后目前仍未通过的控制项。这些控制项需要手动干预，才能完全符合CIS基准。

### 控制项1.1.20
确保Kubernetes PKI证书文件权限设置为600或更严格（手动）

<details>
<summary>修复措施</summary>
K3s PKI证书文件存储在`/var/lib/rancher/k3s/server/tls/`中，权限为644。
要进行修复，请运行以下命令：
```bash
chmod -R 600 /var/lib/rancher/k3s/server/tls/*.crt
```
</details>

### 控制项1.2.9 
确保已设置准入控制插件EventRateLimit

<details>
<summary>修复措施</summary>
遵循[Kubernetes文档](https://kubernetes.io/docs/reference/access-authn-authz/admission-controllers/#eventratelimit)，并在配置文件中设置所需限制。
对于此项及其他psa配置，本文档使用/var/lib/rancher/k3s/server/psa.yaml。
然后，编辑K3s配置文件/etc/rancher/k3s/config.yaml，并设置以下参数。
```yaml
kube-apiserver-arg:
  - "enable-admission-plugins=NodeRestriction,EventRateLimit"
  - "admission-control-config-file=/var/lib/rancher/k3s/server/psa.yaml"
```
</details>

### 控制项1.2.11
确保已设置准入控制插件AlwaysPullImages

<details>
<summary>修复措施</summary>
根据CIS指南，此项可放宽要求，
“此设置可能影响离线或隔离的集群，这些集群已预加载镜像，并且
无法访问镜像仓库来拉取正在使用的镜像。此设置不适用于
采用此配置的集群。”
编辑K3s配置文件/etc/rancher/k3s/config.yaml，并设置以下参数。
```yaml
kube-apiserver-arg:
  - "enable-admission-plugins=...,AlwaysPullImages,..."
```
</details>

### 控制项1.2.21 
确保已适当设置--request-timeout参数

<details>
<summary>修复措施</summary>
根据CIS指南，此项可放宽要求，
“建议根据实际情况设置此限制，仅在必要时才更改默认的60秒限制”。
编辑K3s配置文件/etc/rancher/k3s/config.yaml
并根据需要设置以下参数。例如，
```yaml
kube-apiserver-arg:
  - "request-timeout=300s"
```
</details>

### 控制项4.2.13 
确保已对Pod PID数量设置限制 

<details>
<summary>修复措施</summary>
为此参数确定适当的值并进行设置。
如果使用K3s配置文件/etc/rancher/k3s/config.yaml，请编辑该文件，将`podPidsLimit`设置为
```yaml
kubelet-arg:
  - "pod-max-pids=<value>"
```
</details>

### 控制项5.X

所有5.X控制项都与Kubernetes策略配置有关。K3s默认不强制执行这些控制项。 

有关如何创建和应用这些策略的更多信息，请参阅[CIS 1.8第5节](self-assessment-1.8.md#51-rbac-and-service-accounts)。

#### 控制项5.1.5

:::note
只有cis-1.9需要执行修复措施才能获得通过评分
:::

<details>
<summary>修复措施</summary>
凡是Kubernetes工作负载需要对Kubernetes API服务器进行特定访问的地方，都应创建明确的服务账户。
至少对以下内容应用补丁：
```bash
kubectl patch serviceaccount --namespace default default --patch '{"automountServiceAccountToken": false}'
kubectl patch serviceaccount --namespace kube-node-lease default --patch '{"automountServiceAccountToken": false}'
kubectl patch serviceaccount --namespace kube-public default --patch '{"automountServiceAccountToken": false}'
```
</details>


## 结论

如果你已遵循本指南，你的K3s集群将配置为符合CIS Kubernetes基准。你可以查阅[CIS 2.0自我评估指南](self-assessment-2.0.md)，了解该基准各项检查的预期要求，以及如何在自己的集群上执行相同检查。
