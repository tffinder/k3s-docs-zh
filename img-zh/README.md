# K3s架构图中文译制

本目录提供五张与原图同名的中文SVG。译制时逐张查看了`checks/`中的英文Chrome截图，并由模型自行翻译标签，没有调用翻译服务或复制现有中文图。

## 交付图

| 文件 | 内容 |
| --- | --- |
| `how-it-works-k3s-revised.svg` | K3s服务器、代理进程及组件的工作原理 |
| `k3s-architecture-single-server.svg` | 内嵌SQLite的单服务器架构 |
| `k3s-architecture-ha-embedded.svg` | 内嵌etcd的高可用架构 |
| `k3s-architecture-ha-external.svg` | 外部数据库的高可用架构 |
| `k3s-production-setup.svg` | 生产环境中的注册、节点池与外部数据库 |

将这五张SVG复制到站点的`img-zh/`目录，并由集成端更新中文文档的图像引用即可。每张图均自包含，不需要额外复制背景图片。原来的`upstream/static/img/`与`site/img/`文件均未修改。

## 译制方式

- 读取`upstream/static/img/`中对应SVG，保留原始矢量内容和`viewBox`，追加覆盖英文标签的背景色矩形与可选择的中文`text`元素。
- 原图的全部`path`、`line`、`polyline`、`polygon`、`circle`、`ellipse`元素均保留。生成器逐类核对元素数目，不重新绘制节点、连线或箭头，也不推断新的技术关系。
- 标签位置以原图在Chrome中设置`width=1350`、`height=900`、`preserveAspectRatio=xMidYMid meet`后得到的截图为参照。生成器根据每张图原始`viewBox`计算缩放与居中偏移的逆变换，将截图位置准确映射回原坐标。因此输出仍能以原图比例无损缩放。
- 底色使用源图中的`#FFF4D2`、`#FFE8A4`与白色。遮罩只覆盖文字区域，避开节点边界、连接端口和箭头。生产部署图下方“Node Pool”被分为两个独立遮罩，以保留其间穿过的数据库连接线；中文“节点池”放到该线左侧。
- 使用本地系统字体回退：Microsoft YaHei、PingFang SC、Noto Sans CJK SC、sans-serif。无字体文件、CDN、脚本或外部图像依赖。原SVG背景以内联矢量形式保留，避免SVG作为`img`加载时无法显示外部背景引用的问题。
- 每张图包含中文`title`、`desc`、无障碍标识及英文源文件的SHA-256摘要。

## 翻译约定

| 原标签 | 中文 |
| --- | --- |
| K3s Server / K3s Servers | K3s服务器 |
| K3s Agent / K3s Agents | K3s代理 / K3s代理节点 |
| Server Node / Agent Node | 服务器节点 / 代理节点 |
| Load Balancer | 负载均衡器 |
| External Traffic / K3s User | 外部流量 / K3s用户 |
| Process | 进程 |
| API Server | API服务器 |
| Tunnel Proxy | 隧道代理 |
| Scheduler | 调度器 |
| Controller Manager | 控制器管理器 |
| Embedded SQLite / etcd Database | 嵌入式SQLite / etcd数据库 |
| External Database | 外部数据库 |
| Node Pool / Register | 节点池 / 注册 |
| Fixed Registration Address | 固定注册地址 |
| also called worker nodes | 也称为工作节点 |
| Example configuration for nodes running your apps and services | 运行应用和服务的节点配置示例 |

Pod、Kine、Kubelet、containerd、Flannel、Kube Proxy、Supervisor、SQLite、etcd、MySQL、PostgreSQL等组件或产品名称，以及`kubectl get pods`命令保留原样。生产部署图中的编号1、2、N保持原样。

特别保留源图的细节：单服务器图及两张高可用图的右侧负载均衡器仅连接图中原有的两个代理节点；两张高可用图中的中间代理到下方代理的箭头不做删改；内嵌etcd图中的服务器双向同步及服务器到代理的全部连接不做简化。

## 复现与检查

在工作区根目录运行：

```sh
node diagram-src/build-diagrams.js
```

`build-diagrams.js`只读取英文原SVG，所有写入均位于本目录。手工翻译及位置参数直接保存在此脚本中，脚本只负责排版与校验。

`preview.html?diagram=文件名.svg`以1350×900的等比图像框显示中文图，便于与英文Chrome截图对照。若执行环境允许启动本机Chrome，可运行：

```sh
node diagram-src/build-diagrams.js --render
```

该选项只在本目录创建PNG校样及临时浏览器配置，完成后清理临时配置。本次由主代理通过现有Chrome流程协助渲染校样，译制代理已逐张查看五张中文图，并与英文源图核对。工作原理图中原“Proxy”字母y的尾部曾有两行像素残留，已用9×3像素的局部遮罩清除，重渲染后再次确认残留消失且相邻箭头尖完整。

检查已通过：五张SVG均可解析为有效XML；原始viewBox及每个几何元素的完整属性保持一致；中文覆盖层存在，源图摘要正确，无外部资源引用和可执行SVG元素；五张Chrome校样的中文标签均清晰，无裁切、遮线或遮挡箭头。页面集成后仍建议在实际阅读宽度下检查图中文字大小。
