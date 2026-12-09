---
title: Secret加密
---

# Secret加密配置

K3s支持启用Secret静态加密。首次启动server时，传入`--secrets-encryption`标志将自动执行以下操作：

- 生成AES-CBC密钥
- 使用生成的密钥生成加密配置文件
- 将配置作为encryption-provider-config传递给KubeAPI

:::tip 

对于现有server，必须重启才能启用Secret加密。  
如果通过脚本安装，请使用`curl -sfL https://get.k3s.io | sh -s - server --secrets-encryption`，也可以使用[配置选项](../installation/configuration.md#configuration-with-install-script)中介绍的其他方法。

:::


## 选择加密提供程序

:::info 版本限制
自2025年4月发布的以下版本起可用：v1.30.12+k3s1、v1.31.8+k3s1、v1.32.4+k3s1、v1.33.0+k3s1
:::

使用`--secrets-encryption-provider`标志，可以选择要使用的加密提供程序。默认为`aescbc`。 

K3s支持以下加密提供程序：
- `aescbc`：使用PKCS#7填充的AES-CBC
- `secretbox`：XSalsa20和Poly1305

#### 迁移提供程序
可以按照以下步骤，从`aescbc`提供程序迁移到`secretbox`提供程序：
1. 确保你的K3s版本支持`secretbox`提供程序。
2. 在K3s配置文件中更新/添加`secrets-encryption-provider`标志，将其设置为`secretbox`。
3. 按照下面的[加密密钥轮换](../cli/secrets-encrypt.md#encryption-key-rotation)一节轮换加密密钥。


## 生成的加密配置文件

使用`--secrets-encryption`启动server时，K3s将在`/var/lib/rancher/k3s/server/cred/encryption-config.json`生成加密配置文件。

下面是使用默认`aescbc`提供程序生成的加密配置文件示例：

```json
{
  "kind": "EncryptionConfiguration",
  "apiVersion": "apiserver.config.k8s.io/v1",
  "resources": [
    {
      "resources": [
        "secrets"
      ],
      "providers": [
        {
          "aescbc": {
            "keys": [
              {
                "name": "aescbckey",
                "secret": "xxxxxxxxxxxxxxxxxxx"
              }
            ]
          }
        },
        {
          "identity": {}
        }
      ]
    }
  ]
}
```

## Secret加密工具

K3s包含一个实用工具`secrets-encrypt`，可以自动控制以下内容：

- 禁用/启用Secret加密
- 添加新的加密密钥
- 轮换和删除加密密钥
- 重新加密Secret

有关更多信息，请参阅[`k3s secrets-encrypt`命令文档](../cli/secrets-encrypt.md)。
