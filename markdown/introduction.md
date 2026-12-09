---
slug: /
title: K3s - 轻量级Kubernetes
---

轻量级Kubernetes。易于安装，内存占用减半，所有功能尽在一个不到100 MB的二进制文件中。

非常适合：

* 边缘计算
* 家庭实验室
* 物联网（IoT）
* 持续集成（CI）
* 开发
* 单板计算机（ARM）
* 离线隔离环境
* 嵌入式K8s
* 无法花精力攻读“K8s集群学博士”的场景

# 什么是K3s？

K3s是完全符合Kubernetes规范的发行版，具有以下增强功能：

* 以单个二进制文件或最小化容器镜像的形式分发。
* 默认使用基于sqlite3的轻量级数据存储作为存储后端。也可以使用etcd3、MySQL和Postgres。
* 由简单的启动器封装，负责处理TLS和选项中的诸多复杂细节。
* 默认安全，为轻量级环境提供合理的默认设置。
* 所有Kubernetes控制平面组件的运行都封装在单个二进制文件和进程中，使K3s能够自动执行和管理证书分发等复杂的集群操作。
* 最大程度减少了外部依赖；仅要求具备现代内核和cgroup挂载。
* 打包所需依赖，轻松创建“开箱即用”的集群：
    * containerd / cri-dockerd容器运行时（CRI）
    * Flannel容器网络接口（CNI）
    * CoreDNS集群DNS
    * Traefik Ingress控制器
    * ServiceLB负载均衡控制器
    * Kube-router网络策略控制器
    * Local-path-provisioner持久卷控制器
    * Spegel分布式容器镜像仓库镜像
    * 主机实用工具（iptables、socat等）

# 名称从何而来？

我们希望Kubernetes安装后的内存占用能减半。Kubernetes这个单词有10个字母，通常简写为K8s。因此，只有Kubernetes一半大小的东西，应该是一个有5个字母、简写为K3s的单词。K3s没有全称，也没有官方发音。
