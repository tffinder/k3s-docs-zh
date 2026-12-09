---
title: 升级
---

### 升级K3s集群

[手动升级](manual.md)介绍了几种手动升级集群的方法。它也可作为通过[Terraform](https://developer.hashicorp.com/terraform)等第三方基础设施即代码工具执行升级的基础。

[自动升级](automated.md)介绍了如何使用Rancher的[system-upgrade-controller](https://github.com/rancher/system-upgrade-controller)执行Kubernetes原生的自动升级。

### 特定版本的注意事项

- **Traefik：**如果未禁用Traefik，K3s v1.31及更早版本会安装Traefik v2，而K3s v1.32及更高版本会安装Traefik v3。要从较旧的Traefik v2升级到Traefik v3，请参阅[Traefik文档](https://doc.traefik.io/traefik/migrate/v2-to-v3/)。

- **K3s引导数据：**如果你在高可用配置中使用K3s和外部SQL数据存储，且Server（控制平面）节点启动时未使用`--token` CLI标志，那么以后若不指定令牌，就无法再向集群添加额外的K3s Server。请务必保留此令牌的副本，因为从备份恢复时需要用到它。此前，K3s在使用外部SQL数据存储时并不强制要求使用令牌。 
    - 受影响的版本为&lt;= v1.19.12+k3s1、v1.20.8+k3s1、v1.21.2+k3s1；已修复的版本为v1.19.13+k3s1、v1.20.9+k3s1、v1.21.3+k3s1。

    - 可以按以下方式从已加入集群的任意Server上获取令牌值：
```bash
cat /var/lib/rancher/k3s/server/token
```
