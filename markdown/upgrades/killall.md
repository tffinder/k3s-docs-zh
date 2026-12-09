---
title: 停止K3s
---


为了在升级期间保持高可用性，K3s服务停止时，K3s容器仍会继续运行。


## K3s服务

安装脚本支持在systemd和OpenRC下停止和重启K3s。

<Tabs>
<TabItem value="systemd">

要停止Server：
```sh
sudo systemctl stop k3s
```

要重启Server：
```sh
sudo systemctl start k3s
```

要停止Agent：
```sh
sudo systemctl stop k3s-agent
```

要重启Agent：
```sh
sudo systemctl start k3s-agent
```

</TabItem>
<TabItem value="OpenRC">

要停止Server：
```sh
sudo rc-service k3s stop
```

要重启Server：
```sh
sudo rc-service k3s restart
```

要停止Agent：
```sh
sudo rc-service k3s-agent stop
```

要重启Agent：
```sh
sudo rc-service k3s-agent restart
```

</TabItem>
</Tabs>


## Killall脚本

要停止所有K3s容器并重置containerd状态，可以使用`k3s-killall.sh`脚本。

killall脚本会清理容器、K3s目录和网络组件，同时移除iptables链及所有关联规则。集群数据不会被删除。

要在Server节点上运行killall脚本，请执行：

```bash
/usr/local/bin/k3s-killall.sh
```
