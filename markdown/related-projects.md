---
title: 相关项目
---

欢迎采用K3s发行版的项目加入，帮助扩大社区。这些项目有助于：

- 探索K3s的能力和潜在应用场景。
- 将K3s功能扩展到不同的平台和环境。
- 简化创建大型高可用（HA）K3s集群的过程。

## k3s-ansible

如果您希望引导部署多节点K3s集群，并且熟悉ansible，可以查看[k3s-io/k3s-ansible](https://github.com/k3s-io/k3s-ansible)仓库。这组ansible playbook提供了在节点上安装K3s的便捷方式，让您能够专注于集群配置，而非安装过程。

## k3sup

另一个可以简化K3s集群搭建过程的项目是[k3sup](https://github.com/alexellis/k3sup)。该项目使用golang编写，只需能够通过ssh访问节点即可。它还提供了使用外部数据存储部署K3s的便捷方式，而不仅限于嵌入式etcd。

## autok3s

另一个部署工具[autok3s](https://github.com/cnrancher/autok3s)提供了图形用户界面，可用于在多种云提供商、虚拟机和本地机器上部署k3s集群。此工具适合希望通过图形界面部署K3s集群的用户。 

## hetzner-k3s

如果您在Hetzner Cloud上进行部署，可以查看[hetzner-k3s](https://github.com/vitobotta/hetzner-k3s)。此命令行工具使用Crystal编写，负责处理在Hetzner Cloud上搭建K3s集群所需的额外步骤。
