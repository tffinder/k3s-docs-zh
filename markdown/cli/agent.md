---
title: agent
---

# k3s agent

本节将介绍如何配置K3s agent。

请注意，server也运行agent，因此本页列出的所有标志同样适用于server。

本页将选项作为CLI标志进行说明，但也可以将它们作为配置文件选项传入。有关使用YAML配置文件的更多信息，请参阅[配置文件](../installation/configuration.md#configuration-file)文档。

### 日志记录

| 标志                    | 默认值 | 描述                                                          |
| ----------------------- | ------- | -------------------------------------------------------------------- |
| `-v` value              | 0       | 日志详细级别的数值                                   |
| `--vmodule` value       | N/A     | 以逗号分隔的FILE_PATTERN=LOG_LEVEL设置列表，用于按文件筛选日志 |
| `--log value, -l` value | N/A     | 将日志写入文件                                                          |
| `--alsologtostderr`     | N/A     | 在写入文件的同时也将日志输出到标准错误（如果设置）                       |

### 集群选项

| 标志                       | 环境变量 | 描述                          |
| -------------------------- | -------------------- | ------------------------------------ |
| `--token value, -t` value  | `K3S_TOKEN`          | 用于身份验证的令牌      |
| `--token-file` value       | `K3S_TOKEN_FILE`     | 用于身份验证的令牌文件 |
| `--server value, -s` value | `K3S_URL`            | 要连接的server                 |

### 监听器

| 标志 |  默认值 | 描述 |
| --- |  --- | --- |
| `--bind-address` | 0.0.0.0 | k3s绑定地址  |

### 数据

| 标志                         | 默认值                | 描述          |
| ---------------------------- | ---------------------- | -------------------- |
| `--data-dir value, -d` value | "/var/lib/rancher/k3s" | 用于保存状态的文件夹 |

### 节点

| 标志                        | 环境变量 | 描述                                                                                   |
| --------------------------- | -------------------- | --------------------------------------------------------------------------------------------- |
| `--node-name` value         | `K3S_NODE_NAME`      | 节点名称                                                                                     |
| `--with-node-id`            | N/A                  | 将ID附加到节点名称后                                                                        |
| `--node-label` value        | N/A                  | 使用一组标签注册并启动kubelet                                           |
| `--node-taint` value        | N/A                  | 使用一组污点注册kubelet                                                        |
| `--protect-kernel-defaults` | N/A                  | 内核调优行为。如果设置，当内核可调参数与kubelet默认值不同时报错。 |
|   `--selinux` | `K3S_SELINUX` | 在containerd中启用SELinux |
|   `--lb-server-port` value | `K3S_LB_SERVER_PORT` | supervisor客户端负载均衡器的本地端口。如果supervisor和apiserver未部署在同一位置，还会使用一个比此端口小1的额外端口，作为apiserver客户端负载均衡器的端口。（默认值：6444） |

### 运行时

| 标志                                 | 默认值                            | 描述                                                        |
| ------------------------------------ | ---------------------------------- | ------------------------------------------------------------------ |
| `--container-runtime-endpoint` | N/A | 禁用嵌入式containerd，并使用给定路径上的CRI套接字；与--docker一起使用时，此选项设置docker套接字路径 |
| `--default-runtime` | N/A | 设置containerd中的默认运行时 |
| `--image-service-endpoint` | N/A | 禁用嵌入式containerd镜像服务，并使用给定路径上的远程镜像服务套接字。如果未指定，则默认为--container-runtime-endpoint。 |
| `--pause-image` value                | "docker.io/rancher/pause:3.1"      | 用于containerd或docker沙箱的自定义pause镜像            |
| `--private-registry` value           | "/etc/rancher/k3s/registries.yaml" | 私有镜像仓库配置文件                                |

### 网络

| 标志                        | 环境变量 | 描述                               |
| --------------------------- | -------------------- | ----------------------------------------- |
| `--node-ip value, -i` value | N/A                  | 为节点通告的IP地址          |
| `--node-external-ip` value  | N/A                  | 为节点通告的外部IP地址 |
| `--node-internal-dns` | N/A | 为节点通告的内部DNS地址 |
| `--node-external-dns` | N/A | 为节点通告的外部DNS地址 |
| `--resolv-conf` value       | `K3S_RESOLV_CONF`    | Kubelet的resolv.conf文件                  |
| `--flannel-iface` value     | N/A                  | 覆盖默认的flannel接口        |
| `--flannel-conf` value      | N/A                  | 覆盖默认的flannel配置文件      |
| `--flannel-cni-conf` value  | N/A                  | 覆盖默认的flannel CNI配置文件  |

### 自定义标志

| 标志                     | 描述                            |
| ------------------------ | -------------------------------------- |
| `--kubelet-arg` value    | kubelet进程的自定义标志    |
| `--kube-proxy-arg` value | kube-proxy进程的自定义标志 |

### 实验性

| 标志         | 描述                           |
| ------------ | ------------------------------------- |
| `--rootless` | 以rootless模式运行                          |
| `--docker`   | 使用cri-dockerd替代containerd |
| `--enable-pprof` | 在supervisor端口上启用pprof端点 |
| `--prefer-bundled-bin` | 优先使用捆绑的用户空间二进制文件，而非主机二进制文件 |
| `--disable-default-registry-endpoint` | 请参阅“[默认端点回退](../installation/private-registry.md#default-endpoint-fallback)”
| `--vpn-auth` | 请参阅“[与Tailscale VPN提供商集成](../networking/distributed-multicloud.md#integration-with-the-tailscale-vpn-provider-experimental)”  |
| `--vpn-auth-file` | 请参阅“[与Tailscale VPN提供商集成](../networking/distributed-multicloud.md#integration-with-the-tailscale-vpn-provider-experimental)” |

### 已弃用

| 标志                     | 环境变量 | 描述                  |
| ------------------------ | -------------------- | ---------------------------- |
| `--no-flannel`           | N/A                  | 使用`--flannel-backend=none` |
| `--cluster-secret` value | `K3S_CLUSTER_SECRET` | 使用`--token`                |

### agent的节点标签和污点

K3s agent可以通过`--node-label`和`--node-taint`选项进行配置，以向节点添加标签和污点。节点注册后，这两个选项的行为不同：

- `--node-taint`仅在节点向集群注册时应用。在K3s配置中添加、更改或移除污点，对已注册的节点没有影响。
- `--node-label`在节点注册时应用，并在每次K3s启动时再次应用。标签只会被添加或更新，永远不会被移除：
  - 从K3s配置中移除的标签，不会从节点上移除。
  - 仍然保留在K3s配置中的标签，会在下次K3s启动时恢复为其配置值，即使在此期间曾使用`kubectl`更改或移除该标签。

以下示例展示了如何添加标签和污点：

```bash
     --node-label foo=bar \
     --node-label hello=world \
     --node-taint key1=value1:NoExecute
```

如果希望在节点注册后更改节点标签和污点，应使用`kubectl`。使用`kubectl`移除或更改标签时，也应在K3s配置中移除或更改它，否则下次重启时会将其重新设置回来。有关如何添加[污点](https://kubernetes.io/docs/concepts/configuration/taint-and-toleration/)和[节点标签](https://kubernetes.io/docs/tasks/configure-pod-container/assign-pods-nodes/#add-a-label-to-a-node)的详细信息，请参阅Kubernetes官方文档。

### K3s agent CLI帮助

> 如果下面的选项出现在方括号中，例如`[$K3S_URL]`，则表示可以通过同名环境变量传入该选项。

```bash
NAME:
   k3s agent - Run node agent

USAGE:
   k3s agent [OPTIONS]

OPTIONS:
   --config FILE, -c FILE                     (config) Load configuration from FILE (default: "/etc/rancher/k3s/config.yaml") [$K3S_CONFIG_FILE]
   --debug                                    (logging) Turn on debug logs [$K3S_DEBUG]
   -v value                                   (logging) Number for the log level verbosity (default: 0)
   --vmodule value                            (logging) Comma-separated list of FILE_PATTERN=LOG_LEVEL settings for file-filtered logging
   --log value, -l value                      (logging) Log to file
   --alsologtostderr                          (logging) Log to standard error as well as file (if set)
   --token value, -t value                    (cluster) Token to use for authentication [$K3S_TOKEN]
   --token-file value                         (cluster) Token file to use for authentication [$K3S_TOKEN_FILE]
   --server value, -s value                   (cluster) Server to connect to [$K3S_URL]
   --data-dir value, -d value                 (agent/data) Folder to hold state (default: "/var/lib/rancher/k3s") [$K3S_DATA_DIR]
   --node-name value                          (agent/node) Node name [$K3S_NODE_NAME]
   --with-node-id                             (agent/node) Append id to node name
   --node-label value                         (agent/node) Registering and starting kubelet with set of labels
   --node-taint value                         (agent/node) Registering kubelet with set of taints
   --image-credential-provider-bin-dir value  (agent/node) The path to the directory where credential provider plugin binaries are located (default: "/var/lib/rancher/credentialprovider/bin")
   --image-credential-provider-config value   (agent/node) The path to the credential provider plugin config file (default: "/var/lib/rancher/credentialprovider/config.yaml")
   --selinux                                  (agent/node) Enable SELinux in containerd [$K3S_SELINUX]
   --lb-server-port value                     (agent/node) Local port for supervisor client load-balancer. If the supervisor and apiserver are not colocated an additional port 1 less than this port will also be used for the apiserver client load-balancer. (default: 6444) [$K3S_LB_SERVER_PORT]
   --protect-kernel-defaults                  (agent/node) Kernel tuning behavior. If set, error if kernel tunables are different than kubelet defaults.
   --container-runtime-endpoint value         (agent/runtime) Disable embedded containerd and use the CRI socket at the given path; when used with --docker this sets the docker socket path
   --default-runtime value                    (agent/runtime) Set the default runtime in containerd
   --image-service-endpoint value             (agent/runtime) Disable embedded containerd image service and use remote image service socket at the given path. If not specified, defaults to --container-runtime-endpoint.
   --pause-image value                        (agent/runtime) Customized pause image for containerd or docker sandbox (default: "rancher/mirrored-pause:3.6")
   --snapshotter value                        (agent/runtime) Override default containerd snapshotter (default: "overlayfs")
   --private-registry value                   (agent/runtime) Private registry configuration file (default: "/etc/rancher/k3s/registries.yaml")
   --disable-default-registry-endpoint        (agent/containerd) Disables containerd fallback default registry endpoint when a mirror is configured for that registry
   --nonroot-devices                          (agent/containerd) Allows non-root pods to access devices by setting device_ownership_from_security_context=true in the containerd CRI config
   --node-ip value, -i value                  (agent/networking) IPv4/IPv6 addresses to advertise for node
   --bind-address value                       (listener) k3s bind address (default: 0.0.0.0)
   --node-external-ip value                   (agent/networking) IPv4/IPv6 external IP addresses to advertise for node
   --node-internal-dns value                  (agent/networking) internal DNS addresses to advertise for node
   --node-external-dns value                  (agent/networking) external DNS addresses to advertise for node
   --resolv-conf value                        (agent/networking) Kubelet resolv.conf file [$K3S_RESOLV_CONF]
   --flannel-iface value                      (agent/networking) Override default flannel interface
   --flannel-conf value                       (agent/networking) Override default flannel config file
   --flannel-cni-conf value                   (agent/networking) Override default flannel cni config file
   --kubelet-arg value                        (agent/flags) Customized flag for kubelet process
   --kube-proxy-arg value                     (agent/flags) Customized flag for kube-proxy process
   --enable-pprof                             (experimental) Enable pprof endpoint on supervisor port
   --rootless                                 (experimental) Run rootless
   --prefer-bundled-bin                       (experimental) Prefer bundled userspace binaries over host binaries
   --docker                                   (agent/runtime) (experimental) Use cri-dockerd instead of containerd
   --vpn-auth value                           (agent/networking) (experimental) Credentials for the VPN provider. It must include the provider name and join key in the format name=<vpn-provider>,joinKey=<key>[,controlServerURL=<url>][,extraArgs=<args>] [$K3S_VPN_AUTH]
   --vpn-auth-file value                      (agent/networking) (experimental) File containing credentials for the VPN provider. It must include the provider name and join key in the format name=<vpn-provider>,joinKey=<key>[,controlServerURL=<url>][,extraArgs=<args>] [$K3S_VPN_AUTH_FILE]
   --disable-apiserver-lb                     (agent/networking) (experimental) Disable the agent client-side load-balancer and connect directly to the configured server address
```
