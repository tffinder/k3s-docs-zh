---
title: server
---

# k3s server

本节介绍如何配置K3s Server。

请注意，Server也会运行Agent，因此Server也支持[`k3s agent`文档](agent.md)中列出的所有配置选项。

本页将选项作为CLI标志进行说明，但也可以将它们作为配置文件选项传入。有关使用YAML配置文件的更多信息，请参阅[配置文件](../installation/configuration.md#configuration-file)文档。

## 关键配置值

以下选项必须在集群中的所有Server上设置为相同值。否则，使用嵌入式etcd时会导致新Server无法加入集群，使用外部数据存储时则会导致集群运行不正常。

* `--agent-token`
* `--cluster-cidr`
* `--cluster-dns`
* `--cluster-domain`
* `--disable-cloud-controller`
* `--disable-helm-controller`
* `--disable-network-policy`
* `--disable=servicelb` *注意：其他打包组件可以按Server分别禁用*
* `--egress-selector-mode`
* `--embedded-registry`
* `--flannel-backend`
* `--flannel-external-ip`
* `--flannel-ipv6-masq`
* `--secrets-encryption`
* `--secrets-encryption-provider`
* `--service-cidr`

## 常用选项

### 数据库

| 标志                                  | 环境变量     | 默认值                                | 说明                                                                   |
|---------------------------------------|--------------------------|----------------------------------------|-------------------------------------------------------------------------------|
| `--datastore-endpoint` value          | `K3S_DATASTORE_ENDPOINT` |                                        | 指定etcd、NATS、MySQL、Postgres或SQLite的数据源名称               |
| `--datastore-cafile` value            | `K3S_DATASTORE_CAFILE`   |                                        | 用于保护数据存储后端通信的TLS证书颁发机构文件 |
| `--datastore-certfile` value          | `K3S_DATASTORE_CERTFILE` |                                        | 用于保护数据存储后端通信的TLS证书文件         |
| `--datastore-keyfile` value           | `K3S_DATASTORE_KEYFILE`  |                                        | 用于保护数据存储后端通信的TLS密钥文件                   |
| `--etcd-expose-metrics`               |                          | false                                  | 向客户端接口公开etcd指标                                       |
| `--etcd-disable-snapshots`            |                          | false                                  | 禁用自动etcd快照                                              |
| `--etcd-snapshot-name` value          |                          | "etcd-snapshot-&lt;unix-timestamp&gt;" | 设置etcd快照的基础名称。                                          |
| `--etcd-snapshot-schedule-cron` value |                          | "0 */12 \* \* \*"                      | 以cron表达式指定的快照间隔时间。例如，每5小时为'0 */5 _ \* _'         |
| `--etcd-snapshot-retention` value     |                          | 5                                      | 每个Server节点上保留的本地快照数量                       |
| `--etcd-snapshot-dir` value           |                          | $\{data-dir\}/server/db/snapshots      | 保存数据库快照的目录                                                |
| `--etcd-snapshot-restrictions` value  |                          |                                        | 强制限制快照配置；设置后，选定的默认值不能通过'etcd-snapshot'选项覆盖（有效值：'snapshot-dir'、's3-endpoint'、's3-bucket'、's3-folder'、's3-proxy'、'all'中的零个或多个） |

### S3 etcd快照存储

| 标志                                  | 环境变量     | 默认值                                | 说明                                                                   |
|---------------------------------------|--------------------------|----------------------------------------|-------------------------------------------------------------------------------|
| `--etcd-s3`                           |                          |                                        | 启用备份到S3                                                           |
| `--etcd-s3-endpoint` value            |                          | "s3.amazonaws.com"                     | S3端点URL                                                               |
| `--etcd-s3-endpoint-ca` value         |                          |                                        | 用于连接S3端点的S3自定义CA证书                                   |
| `--etcd-s3-skip-ssl-verify`           |                          |                                        | 禁用S3 SSL证书验证                                        |
| `--etcd-s3-access-key` value          | `AWS_ACCESS_KEY_ID`      |                                        | S3访问密钥                                                                 |
| `--etcd-s3-secret-key` value          | `AWS_SECRET_ACCESS_KEY`  |                                        | S3私有密钥                                                                 |
| `--etcd-s3-session-token` value       | `AWS_SESSION_TOKEN`      |                                        | S3会话令牌                                                              |
| `--etcd-s3-bucket` value              |                          |                                        | S3存储桶名称                                                                |
| `--etcd-s3-bucket-lookup-type` value  |                          |                                        | S3存储桶查找类型，可选值为'auto'、'dns'、'path'；未设置时默认为'auto' |
| `--etcd-s3-region` value              |                          | "us-east-1"                            | S3区域/存储桶位置（可选）                                        |
| `--etcd-s3-folder` value              |                          |                                        | S3文件夹                                                                     |
| `--etcd-s3-retention` value           |                          | 5                                      | 在所配置的区域、存储桶和前缀下保留的S3快照数量                              |
| `--etcd-s3-proxy` value               |                          |                                        | 连接S3时使用的代理服务器，会覆盖所有与代理相关的环境变量 |
| `--etcd-s3-config-secret` value       |                          |                                        | 用于配置S3的kube-system命名空间中的Secret名称，仅在启用etcd-s3且未设置其他etcd-s3选项时使用 |
| `--etcd-s3-insecure`                  |                          |                                        | 禁止通过HTTPS访问S3                                                        |
| `--etcd-s3-timeout` value             |                          | 5m0s                                   | S3超时时间（默认值：5m0s）                                                    |

### 集群选项

| 标志                        | 环境变量   | 说明                                                       |
|-----------------------------|------------------------|-------------------------------------------------------------------|
| `--token` value, `-t` value | `K3S_TOKEN`            | 用于将Server或Agent加入集群的共享机密         |
| `--token-file` value        | `K3S_TOKEN_FILE`       | 包含cluster-secret/token的文件                          |
| `--agent-token` value       | `K3S_AGENT_TOKEN`      | 用于将Agent加入集群的共享机密，不能用于Server |
| `--agent-token-file` value  | `K3S_AGENT_TOKEN_FILE` | 包含Agent机密的文件                                  |
| `--server` value            | `K3S_URL`              | 要连接的Server，用于加入集群                      |
| `--cluster-init`            | `K3S_CLUSTER_INIT`     | 使用嵌入式etcd初始化新集群                      |
| `--cluster-reset`           | `K3S_CLUSTER_RESET`    | 忘记所有对等成员，并成为新集群的唯一成员          |

### 管理员Kubeconfig选项

| 标志                                 | 环境变量    | 说明                                                                                                                                                                                                                                      |
|--------------------------------------|-------------------------|--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| `--write-kubeconfig value, -o` value | `K3S_KUBECONFIG_OUTPUT` | 将管理员客户端的kubeconfig写入此文件                                                                                                                                                                                                   |
| `--write-kubeconfig-mode` value      | `K3S_KUBECONFIG_MODE`   | 使用此[权限模式](https://en.wikipedia.org/wiki/Chmod)写入kubeconfig。kubeconfig文件归root所有，默认以600模式写入。将模式改为644后，主机上的其他非特权用户也可以读取该文件。 |
| `--write-kubeconfig-group` value     | `K3S_KUBECONFIG_GROUP`  | 设置所写入kubeconfig的所属组。结合`--write-kubeconfig-mode`使用，可以在文件仍归root所有的情况下，让k3s管理员访问kubeconfig文件。                                                                                                                                                                                                                          |

## 高级选项

### 日志记录

| 标志                    | 默认值 | 说明                                                                       |
|-------------------------|---------|-----------------------------------------------------------------------------------|
| `--debug`               | N/A     | 启用调试日志                                                                |
| `-v` value              | 0       | 日志详细级别的数值                                                |
| `--vmodule` value       | N/A     | 以逗号分隔的FILE_PATTERN=LOG_LEVEL设置列表，用于按文件筛选日志 |
| `--log value, -l` value | N/A     | 将日志写入文件                                                                       |
| `--alsologtostderr`     | N/A     | 除写入文件外，也将日志输出到标准错误（如果已设置日志文件）                                    |

### 监听器

| 标志                        | 默认值                  | 说明                                                                                                                                                                         |
|-----------------------------|--------------------------|-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| `--bind-address` value      | 0.0.0.0                  | k3s绑定地址                                                                                                                                                                    |
| `--https-listen-port` value | 6443                     | HTTPS监听端口                                                                                                                                                                   |
| `--advertise-address` value | node-external-ip/node-ip | apiserver为其服务端点通告的IPv4/IPv6地址<br/>请注意，主`service-cidr` IP地址范围必须与通告地址属于同一地址族 |
| `--advertise-port` value    | listen-port/0            | apiserver用于向集群成员通告的端口                                                                                                                     |
| `--tls-san` value           | N/A                      | 在TLS证书中添加额外的主机名或IPv4/IPv6地址作为使用者备用名称                                                                                        |
| `--tls-san-security` | true | 拒绝添加与kubernetes apiserver服务、Server节点或tls-san选项值无关的使用者备用名称，从而保护Server的TLS证书  |

### 数据

| 标志                         | 默认值                                                      | 说明          |
| ---------------------------- | ------------------------------------------------------------ | -------------------- |
| `--data-dir value, -d` value | `/var/lib/rancher/k3s`，非root用户则为`${HOME}/.rancher/k3s` | 保存状态的文件夹 |

### Secret加密

| 标志                   | 默认值 | 说明                      |
|------------------------|---------|----------------------------------|
| `--secrets-encryption` | false   | 启用Secret静态加密 |
| `--secrets-encryption-provider` | aescbc | 要使用的加密提供程序 |


### 网络

| 标志                              | 默认值         | 说明  |
|-----------------------------------|-----------------|--------------|
| `--cluster-cidr` value            | "10.42.0.0/16"  | 用于Pod IP的IPv4/IPv6网络CIDR   |
| `--service-cidr` value            | "10.43.0.0/16"  | 用于Service的IPv4/IPv6网络CIDR   |
| `--service-node-port-range` value | "30000-32767"   | 为通过NodePort公开的Service预留的端口范围                             |
| `--cluster-dns` value             | "10.43.0.10"    | coredns服务的IPv4集群IP。应在你的service-cidr范围内                                     |
| `--cluster-domain` value          | "cluster.local" | 集群域名                                 |
| `--flannel-backend` value         | "vxlan"         | 可选值为'none'、'vxlan'、'ipsec'（已弃用）、'host-gw'、'wireguard-native'或'wireguard'（已弃用）                                            |
| `--flannel-ipv6-masq`             | "N/A"           | 为Pod启用IPv6地址伪装              |
| `--flannel-external-ip`           | "N/A"           | 将节点外部IP地址用于Flannel流量                                                                                    |
| `--servicelb-namespace` value     | "kube-system"   | servicelb组件Pod所在的命名空间                                                                              |
| `--egress-selector-mode` value    | "agent"         | 必须为以下值之一：<ul><li>disabled：apiserver不使用Agent隧道与节点通信。要求Server运行Agent，并且能够直接连接到Agent上的kubelet，否则apiserver将无法访问服务端点，也无法执行kubectl exec和kubectl logs。</li><li>agent：apiserver使用Agent隧道与节点通信。节点允许来自回环地址的隧道连接。要求Server也运行Agent，否则apiserver将无法访问服务端点。这是k3s以往使用的默认值。</li><li> pod：apiserver使用Agent隧道与节点及服务端点通信，通过监视Node，将端点连接路由到正确的Agent。节点允许来自回环地址或分配给该节点的CIDR的隧道连接。</li><li>  cluster：apiserver使用Agent隧道与节点及服务端点通信，通过监视Endpoints，将端点连接路由到正确的Agent。节点允许来自回环地址或所配置集群CIDR范围的隧道连接。</li></ul> |


### 存储类

| 标志                                 | 说明                                                    |
|--------------------------------------|----------------------------------------------------------------|
| `--default-local-storage-path` value | 本地制备器存储类的默认本地存储路径（默认值：`/var/lib/rancher/k3s/storage`） |

### Kubernetes组件

| 标志                         | 说明                                                                                         |
|------------------------------|-----------------------------------------------------------------------------------------------------|
| `--disable` value            | 请参阅“[使用`--disable`标志](../installation/packaged-components.md#using-the---disable-flag)” |
| `--disable-scheduler`        | 禁用Kubernetes默认调度器                                                                |
| `--disable-cloud-controller` | 禁用k3s默认云控制器管理器                                                        |
| `--disable-kube-proxy`       | 禁止运行kube-proxy                                                                          |
| `--disable-network-policy`   | 禁用k3s默认网络策略控制器                                                       |
| `--disable-helm-controller`  | 禁用Helm控制器                                                                             |


### Kubernetes进程的自定义标志

| 标志                                        | 说明                                               |
|---------------------------------------------|-----------------------------------------------------------|
| `--etcd-arg` value                          | etcd进程的自定义标志                          |
| `--kube-apiserver-arg` value                | kube-apiserver进程的自定义标志                |
| `--kube-scheduler-arg` value                | kube-scheduler进程的自定义标志                |
| `--kube-controller-manager-arg` value       | kube-controller-manager进程的自定义标志       |
| `--kube-cloud-controller-manager-arg` value | kube-cloud-controller-manager进程的自定义标志 |
| `--kubelet-arg` value                       | kubelet进程的自定义标志                       |
| `--kube-proxy-arg` value                    | kube-proxy进程的自定义标志                    |

### 实验性选项

| 标志                   | 说明                                                                                             |
|------------------------|---------------------------------------------------------------------------------------------------------|
| `--rootless`           | 以无root权限模式运行                                                                                            |
| `--enable-pprof`       | 在supervisor端口上启用pprof端点                                                                |
| `--docker`             | 使用cri-dockerd代替containerd                                                                   |
| `--prefer-bundled-bin` | 优先使用随附的用户空间二进制文件，而非主机上的二进制文件                                                    |
| `--disable-agent`      | 请参阅“[运行无Agent的Server](../advanced.md#running-agentless-servers-experimental)” |
| `--embedded-registry`  | 请参阅“[嵌入式镜像仓库镜像](../installation/registry-mirror.md)”                                    |
| `--vpn-auth` | 请参阅“[与Tailscale VPN提供商集成](../networking/distributed-multicloud.md#integration-with-the-tailscale-vpn-provider-experimental)”  |
| `--vpn-auth-file` | 请参阅“[与Tailscale VPN提供商集成](../networking/distributed-multicloud.md#integration-with-the-tailscale-vpn-provider-experimental)” |

### 已弃用的选项

| 标志                                    | 环境变量 | 说明                                                                     |
|-----------------------------------------|----------------------|---------------------------------------------------------------------------------|
| `--no-flannel`                          | N/A                  | 使用`--flannel-backend=none`                                                    |
| `--no-deploy` value                     | N/A                  | 使用`--disable`                                                                 |
| `--cluster-secret` value                | `K3S_CLUSTER_SECRET` | 使用`--token`                                                                   |
| `--flannel-backend` wireguard           | N/A                  | 使用`--flannel-backend=wireguard-native`                                        |
| `--flannel-backend` value=option1=value | N/A                  | 使用`--flannel-conf`指定包含后端配置的flannel配置文件 |


## K3s Server CLI帮助

> 如果下面的某个选项后出现方括号内容，例如`[$K3S_TOKEN]`，则表示可以通过该名称的环境变量传入该选项。

```bash
NAME:
   k3s server - Run management server

USAGE:
   k3s server [OPTIONS]

OPTIONS:
   --config FILE, -c FILE                     (config) Load configuration from FILE (default: "/etc/rancher/k3s/config.yaml") [$K3S_CONFIG_FILE]
   --debug                                    (logging) Turn on debug logs [$K3S_DEBUG]
   -v value                                   (logging) Number for the log level verbosity (default: 0)
   --vmodule value                            (logging) Comma-separated list of FILE_PATTERN=LOG_LEVEL settings for file-filtered logging
   --log value, -l value                      (logging) Log to file
   --alsologtostderr                          (logging) Log to standard error as well as file (if set)
   --bind-address value                       (listener) k3s bind address (default: 0.0.0.0)
   --https-listen-port value                  (listener) HTTPS listen port (default: 6443)
   --advertise-address value                  (listener) IPv4/IPv6 address that apiserver uses to advertise to members of the cluster (default: node-external-ip/node-ip)
   --advertise-port value                     (listener) Port that apiserver uses to advertise to members of the cluster (default: listen-port) (default: 0)
   --tls-san value                            (listener) Add additional hostnames or IPv4/IPv6 addresses as Subject Alternative Names on the server TLS cert
   --tls-san-security                         (listener) Protect the server TLS cert by refusing to add Subject Alternative Names not associated with the kubernetes apiserver service, server nodes, or values of the tls-san option (default: true)
   --data-dir value, -d value                 (data) Folder to hold state default /var/lib/rancher/k3s or ${HOME}/.rancher/k3s if not root [$K3S_DATA_DIR]
   --cluster-cidr value                       (networking) IPv4/IPv6 network CIDRs to use for pod IPs (default: 10.42.0.0/16)
   --service-cidr value                       (networking) IPv4/IPv6 network CIDRs to use for service IPs (default: 10.43.0.0/16)
   --service-node-port-range value            (networking) Port range to reserve for services with NodePort visibility (default: "30000-32767")
   --cluster-dns value                        (networking) IPv4 Cluster IP for coredns service. Should be in your service-cidr range (default: 10.43.0.10)
   --cluster-domain value                     (networking) Cluster Domain (default: "cluster.local")
   --flannel-backend value                    (networking) Backend (valid values: 'none', 'vxlan', 'host-gw', 'wireguard-native' (default: "vxlan")
   --flannel-ipv6-masq                        (networking) Enable IPv6 masquerading for pod
   --flannel-external-ip                      (networking) Use node external IP addresses for Flannel traffic
   --egress-selector-mode value               (networking) One of 'agent', 'cluster', 'pod', 'disabled' (default: "agent")
   --servicelb-namespace value                (networking) Namespace of the pods for the servicelb component (default: "kube-system")
   --write-kubeconfig value, -o value         (client) Write kubeconfig for admin client to this file [$K3S_KUBECONFIG_OUTPUT]
   --write-kubeconfig-mode value              (client) Write kubeconfig with this mode [$K3S_KUBECONFIG_MODE]
   --write-kubeconfig-group value             (client) Write kubeconfig with this group [$K3S_KUBECONFIG_GROUP]
   --helm-controller-arg value                (helm) Customized configuration for helm-controller process
   --token value, -t value                    (cluster) Shared secret used to join a server or agent to a cluster [$K3S_TOKEN]
   --token-file value                         (cluster) File containing the token [$K3S_TOKEN_FILE]
   --agent-token value                        (cluster) Shared secret used to join agents to the cluster, but not servers [$K3S_AGENT_TOKEN]
   --agent-token-file value                   (cluster) File containing the agent secret [$K3S_AGENT_TOKEN_FILE]
   --server value, -s value                   (cluster) Server to connect to, used to join a cluster [$K3S_URL]
   --cluster-init                             (cluster) Initialize a new cluster using embedded Etcd [$K3S_CLUSTER_INIT]
   --cluster-reset                            (cluster) Forget all peers and become sole member of a new cluster [$K3S_CLUSTER_RESET]
   --cluster-reset-restore-path value         (db) Path to snapshot file to be restored
   --kube-apiserver-arg value                 (flags) Customized flag for kube-apiserver process
   --etcd-arg value                           (flags) Customized flag for etcd process
   --kube-controller-manager-arg value        (flags) Customized flag for kube-controller-manager process
   --kube-scheduler-arg value                 (flags) Customized flag for kube-scheduler process
   --kube-cloud-controller-manager-arg value  (flags) Customized flag for kube-cloud-controller-manager process
   --datastore-endpoint value                 (db) Specify etcd, NATS, MySQL, Postgres, or SQLite (default) data source name [$K3S_DATASTORE_ENDPOINT]
   --datastore-cafile value                   (db) TLS Certificate Authority file used to secure datastore backend communication [$K3S_DATASTORE_CAFILE]
   --datastore-certfile value                 (db) TLS certification file used to secure datastore backend communication [$K3S_DATASTORE_CERTFILE]
   --datastore-keyfile value                  (db) TLS key file used to secure datastore backend communication [$K3S_DATASTORE_KEYFILE]
   --etcd-expose-metrics                      (db) Expose etcd metrics to client interface. (default: false)
   --etcd-disable-snapshots                   (db) Disable automatic etcd snapshots
   --etcd-snapshot-name value                 (db) Set the base name of etcd snapshots (default: etcd-snapshot-<unix-timestamp>) (default: "etcd-snapshot")
   --etcd-snapshot-schedule-cron value        (db) Snapshot interval time in cron spec. eg. every 5 hours '0 */5 * * *' (default: "0 */12 * * *")
   --etcd-snapshot-retention value            (db) Number of local snapshots to retain on each server node (default: 5)
   --etcd-snapshot-dir value                  (db) Directory to save db snapshots. (default: ${data-dir}/server/db/snapshots)
   --etcd-snapshot-compress                   (db) Compress etcd snapshot
   --etcd-s3                                  (db) Enable backup to S3
   --etcd-s3-endpoint value                   (db) S3 endpoint url (default: "s3.amazonaws.com")
   --etcd-s3-endpoint-ca value                (db) S3 custom CA cert to connect to S3 endpoint
   --etcd-s3-skip-ssl-verify                  (db) Disables S3 SSL certificate validation
   --etcd-s3-access-key value                 (db) S3 access key [$AWS_ACCESS_KEY_ID]
   --etcd-s3-secret-key value                 (db) S3 secret key [$AWS_SECRET_ACCESS_KEY]
   --etcd-s3-bucket value                     (db) S3 bucket name
   --etcd-s3-region value                     (db) S3 region / bucket location (optional) (default: "us-east-1")
   --etcd-s3-folder value                     (db) S3 folder
   --etcd-s3-proxy value                      (db) Proxy server to use when connecting to S3, overriding any proxy-releated environment variables
   --etcd-s3-config-secret value              (db) Name of secret in the kube-system namespace used to configure S3, if etcd-s3 is enabled and no other etcd-s3 options are set
   --etcd-s3-insecure                         (db) Disables S3 over HTTPS
   --etcd-s3-timeout value                    (db) S3 timeout (default: 5m0s)
   --default-local-storage-path value         (storage) Default local storage path for local provisioner storage class
   --disable value                            (components) Do not deploy packaged components and delete any deployed components (valid items: coredns, servicelb, traefik, local-storage, metrics-server, runtimes)
   --disable-scheduler                        (components) Disable Kubernetes default scheduler
   --disable-cloud-controller                 (components) Disable k3s default cloud controller manager
   --disable-kube-proxy                       (components) Disable running kube-proxy
   --disable-network-policy                   (components) Disable k3s default network policy controller
   --disable-helm-controller                  (components) Disable Helm controller
   --embedded-registry                        (experimental/components) Enable embedded distributed container registry; requires use of embedded containerd; when enabled agents will also listen on the supervisor port
   --supervisor-metrics                       (experimental/components) Enable serving k3s internal metrics on the supervisor port; when enabled agents will also listen on the supervisor port
   --node-name value                          (agent/node) Node name [$K3S_NODE_NAME]
   --with-node-id                             (agent/node) Append id to node name
   --node-label value                         (agent/node) Registering and starting kubelet with set of labels
   --node-taint value                         (agent/node) Registering kubelet with set of taints
   --image-credential-provider-bin-dir value  (agent/node) The path to the directory where credential provider plugin binaries are located (default: "/var/lib/rancher/credentialprovider/bin")
   --image-credential-provider-config value   (agent/node) The path to the credential provider plugin config file (default: "/var/lib/rancher/credentialprovider/config.yaml")
   --docker                                   (agent/runtime) (experimental) Use cri-dockerd instead of containerd
   --container-runtime-endpoint value         (agent/runtime) Disable embedded containerd and use the CRI socket at the given path; when used with --docker this sets the docker socket path
   --default-runtime value                    (agent/runtime) Set the default runtime in containerd
   --image-service-endpoint value             (agent/runtime) Disable embedded containerd image service and use remote image service socket at the given path. If not specified, defaults to --container-runtime-endpoint.
   --disable-default-registry-endpoint        (agent/containerd) Disables containerd fallback default registry endpoint when a mirror is configured for that registry
   --nonroot-devices                          (agent/containerd) Allows non-root pods to access devices by setting device_ownership_from_security_context=true in the containerd CRI config
   --pause-image value                        (agent/runtime) Customized pause image for containerd or docker sandbox (default: "rancher/mirrored-pause:3.6")
   --snapshotter value                        (agent/runtime) Override default containerd snapshotter (default: "overlayfs")
   --private-registry value                   (agent/runtime) Private registry configuration file (default: "/etc/rancher/k3s/registries.yaml")
   --system-default-registry value            (agent/runtime) Private registry to be used for all system images [$K3S_SYSTEM_DEFAULT_REGISTRY]
   --node-ip value, -i value                  (agent/networking) IPv4/IPv6 addresses to advertise for node
   --node-external-ip value                   (agent/networking) IPv4/IPv6 external IP addresses to advertise for node
   --node-internal-dns value                  (agent/networking) internal DNS addresses to advertise for node
   --node-external-dns value                  (agent/networking) external DNS addresses to advertise for node
   --resolv-conf value                        (agent/networking) Kubelet resolv.conf file [$K3S_RESOLV_CONF]
   --flannel-iface value                      (agent/networking) Override default flannel interface
   --flannel-conf value                       (agent/networking) Override default flannel config file
   --flannel-cni-conf value                   (agent/networking) Override default flannel cni config file
   --vpn-auth value                           (agent/networking) (experimental) Credentials for the VPN provider. It must include the provider name and join key in the format name=<vpn-provider>,joinKey=<key>[,controlServerURL=<url>][,extraArgs=<args>] [$K3S_VPN_AUTH]
   --vpn-auth-file value                      (agent/networking) (experimental) File containing credentials for the VPN provider. It must include the provider name and join key in the format name=<vpn-provider>,joinKey=<key>[,controlServerURL=<url>][,extraArgs=<args>] [$K3S_VPN_AUTH_FILE]
   --kubelet-arg value                        (agent/flags) Customized flag for kubelet process
   --kube-proxy-arg value                     (agent/flags) Customized flag for kube-proxy process
   --protect-kernel-defaults                  (agent/node) Kernel tuning behavior. If set, error if kernel tunables are different than kubelet defaults.
   --secrets-encryption                       Enable secret encryption at rest
   --enable-pprof                             (experimental) Enable pprof endpoint on supervisor port
   --rootless                                 (experimental) Run rootless
   --prefer-bundled-bin                       (experimental) Prefer bundled userspace binaries over host binaries
   --selinux                                  (agent/node) Enable SELinux in containerd [$K3S_SELINUX]
   --lb-server-port value                     (agent/node) Local port for supervisor client load-balancer. If the supervisor and apiserver are not colocated an additional port 1 less than this port will also be used for the apiserver client load-balancer. (default: 6444) [$K3S_LB_SERVER_PORT]
```
