---
title: 安装
---

本节包含在各种环境中安装K3s的说明。开始安装K3s之前，请确保已满足[要求](requirements.md)。

[配置选项](configuration.md)为安装K3s时可用的选项提供指导。

[私有镜像仓库配置](private-registry.md)介绍如何使用`registries.yaml`配置容器镜像仓库的身份验证和镜像服务。

[嵌入式镜像仓库镜像服务](registry-mirror.md)介绍如何启用嵌入式分布式镜像仓库镜像服务，以便在节点之间点对点共享镜像。

[离线安装](airgap.md)详细介绍如何在无法直接访问互联网的环境中设置K3s。

[管理服务器角色](server-roles.md)详细介绍如何使用专用的`control-plane`或`etcd`服务器设置K3s。

[管理打包组件](packaged-components.md)详细介绍如何禁用打包组件，或通过自动部署清单安装自己的组件。

[卸载K3s](uninstall.md)详细介绍如何从主机中移除K3s。
