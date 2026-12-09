---
title: 集群数据存储
---


能够使用etcd之外的数据存储运行Kubernetes，是K3s区别于其他Kubernetes发行版的特点。这一特性为Kubernetes运维人员提供了灵活性。多种数据存储选项让你可以选择最适合自身使用场景的数据存储。例如：

* 如果你的团队不具备运维etcd的专业知识，可以选择MySQL或PostgreSQL等企业级SQL数据库
* 如果需要在CI/CD环境中运行一个简单、短期使用的集群，可以使用嵌入式SQLite数据库
* 如果希望在边缘部署Kubernetes并需要高可用方案，但无法承担在边缘管理数据库的运维开销，可以使用K3s基于嵌入式etcd构建的内嵌高可用数据存储。

K3s支持以下数据存储选项：

* **嵌入式[SQLite](https://www.sqlite.org/index.html)**  
  SQLite不能用于包含多个服务器的集群。  
  SQLite是默认的数据存储；如果没有其他数据存储配置，并且磁盘上没有嵌入式etcd数据库文件，则会使用SQLite。
* **嵌入式etcd**  
  有关在多个服务器上使用嵌入式etcd的详细信息，请参阅[高可用嵌入式etcd](ha-embedded.md)文档。
  如果K3s被配置为初始化新的etcd集群、加入现有etcd集群，或者启动时磁盘上存在etcd数据库文件，则会自动选择嵌入式etcd。
* **外部数据库**  
  有关在多个服务器上使用外部数据存储的详细信息，请参阅[高可用外部数据库](ha.md)文档。  
  支持以下外部数据存储：
  * [etcd](https://etcd.io/)（已通过3.5.21版本认证）
  * [MySQL](https://www.mysql.com)（已通过8.0和8.4版本认证）
  * [MariaDB](https://mariadb.org/)（已通过10.11和11.4版本认证）
  * [PostgreSQL](https://www.postgresql.org/)（已通过15.12、16.7和17.3版本认证）

:::warning 预处理语句支持
K3s要求数据库支持预处理语句。这意味着[PgBouncer](https://www.pgbouncer.org/faq.html#how-to-use-prepared-statements-with-transaction-pooling)等连接池工具可能需要额外配置才能与K3s配合使用。
:::

:::warning 多主配置
不支持将`auto_increment_increment`或`auto_increment_offset`设置为大于1的多主数据库。Kine期望修订号从0开始，并在每次成功插入一个键时严格递增1。这会影响MySQL/MariaDB的Galera等产品。 
:::

### 外部数据存储配置参数
如果希望使用PostgreSQL、MySQL或etcd等外部数据存储，必须设置`datastore-endpoint`参数，让K3s知道如何连接它。你还可以指定参数来配置连接的身份验证和加密。下表汇总了这些参数，它们既可以作为CLI标志传入，也可以通过环境变量设置。

| CLI标志 | 环境变量 | 描述
|------------|-------------|------------------
| `--datastore-endpoint` | `K3S_DATASTORE_ENDPOINT` | 指定PostgreSQL、MySQL或etcd连接字符串。此字符串用于描述与数据存储的连接。其结构因后端而异，详见下文。 |
| `--datastore-cafile` | `K3S_DATASTORE_CAFILE` | 用于保障与数据存储安全通信的TLS证书颁发机构（CA）文件。如果数据存储通过TLS处理请求，并使用由自定义证书颁发机构签名的证书，则可以通过此参数指定该CA，以便K3s客户端正确验证证书。 |
| `--datastore-certfile` | `K3S_DATASTORE_CERTFILE` | 用于通过客户端证书向数据存储进行身份验证的TLS证书文件。要使用此功能，数据存储必须配置为支持基于客户端证书的身份验证。如果指定此参数，还必须指定`datastore-keyfile`参数。 |
| `--datastore-keyfile` | `K3S_DATASTORE_KEYFILE` | 用于通过客户端证书向数据存储进行身份验证的TLS密钥文件。有关详细信息，请参阅上面的`datastore-certfile`参数。 |

作为最佳实践，建议通过环境变量设置这些参数，而不是使用命令行参数，以免数据库凭据或其他敏感信息作为进程信息的一部分暴露。

### 数据存储端点格式与功能
如前所述，传递给`datastore-endpoint`参数的值的格式取决于数据存储后端。下面详细介绍各个受支持外部数据存储的格式和功能。

<Tabs queryString="ext-db">
<TabItem value="PostgreSQL">


  最常见的PostgreSQL datastore-endpoint参数格式如下：

  `postgres://username:password@hostname:port/database-name`

  还提供了更高级的配置参数。有关这些参数的详细信息，请参阅https://godoc.org/github.com/lib/pq。

  如果指定的数据库名称不存在，服务器将尝试创建该数据库。

  如果仅提供`postgres://`作为端点，K3s将尝试执行以下操作：

  - 使用`postgres`作为用户名和密码连接到localhost
  - 创建名为`kubernetes`的数据库

</TabItem>
<TabItem value="MySQL / MariaDB">

  最常见的MySQL和MariaDB `datastore-endpoint`参数格式如下：

  `mysql://username:password@tcp(hostname:3306)/database-name`

  还提供了更高级的配置参数。有关这些参数的详细信息，请参阅https://github.com/go-sql-driver/mysql#dsn-data-source-name

  请注意，由于K3s中的一个[已知问题](https://github.com/k3s-io/k3s/issues/1093)，你无法设置`tls`参数。虽然支持TLS通信，但例如，你不能将此参数设置为"skip-verify"来使K3s跳过证书验证。

  如果指定的数据库名称不存在，服务器将尝试创建该数据库。

  如果仅提供`mysql://`作为端点，K3s将尝试执行以下操作：

  - 使用`root`用户且不提供密码，连接到位于`/var/run/mysqld/mysqld.sock`的MySQL套接字
  - 创建名为`kubernetes`的数据库

</TabItem>

<TabItem value="etcd">

  最常见的etcd `datastore-endpoint`参数格式如下：

  `https://etcd-host-1:2379,https://etcd-host-2:2379,https://etcd-host-3:2379`

  上例假定使用一个典型的三节点etcd集群。此参数可接受一个或多个以逗号分隔的etcd URL。

</TabItem>
</Tabs>
