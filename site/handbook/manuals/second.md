# 第二台服务器来了，先给它单独取一个名字

2026 年 12 月 7 日，我在原来两张 RTX 4090 的机器之外，又接了一台有两张 RTX 5090 的 Ubuntu。两台机器的登录账号都不一样。我最怕的是改完新连接，昨天跑实验的老机器也不见了。

## 旧机器先做一次记录

在自己的电脑上记下原别名的生效配置和远端机器名。备份 SSH 配置文件，存放在只有自己能读的地方。下面的名字全部是示例。

```PowerShell
ssh -G lab-a | Select-String '^(hostname|user|identityfile|addressfamily) '
ssh lab-a 'hostname && nvidia-smi -L'
```

要接第二台，先由管理员在机器旁确认实际可用的地址、登录账号、主机公钥指纹和接入方式。我当时走的是校园网的 IPv6 路径。在自己 Windows 端准备单独的身份，由服务器控制台登记对应公钥，避免覆盖第一台要用的那份。

## 每个 Host 一段

```SSH 配置示意
Host lab-a
    HostName first.example
    User student-a
    IdentityFile ~/.ssh/id_ed25519_demo_a
    IdentitiesOnly yes

Host lab-b
    HostName second.example
    User student-b
    IdentityFile ~/.ssh/id_ed25519_demo_b
    IdentitiesOnly yes
```

如果自己有通配的 `Host *`，注意顺序。先用 `ssh -G lab-b` 检查最终采用的参数。先手动核对第二台机器的主机指纹再确认连接。不要把第一台的本机地址绑定、端口和用户照抄到第二台。

## 我最后连了两次

```PowerShell
ssh -o BatchMode=yes -o StrictHostKeyChecking=yes lab-b 'whoami && hostname && nvidia-smi -L'
$LASTEXITCODE
ssh -o BatchMode=yes -o StrictHostKeyChecking=yes lab-a 'whoami && hostname && nvidia-smi -L'
$LASTEXITCODE
```

两边分别看用户名、机器名、设备型号和退出码。只核对硬件还不够，数据和项目可能在不同的盘。分派任务时我会写「在哪一台、用哪个目录、输出放哪儿」，尤其要说明另一台的进程保持原样。

如果两次意外落在同一台，先停止后续工作。核对配置段、别名展开、用户与实际启动的终端。需要回退时仅恢复本次修改前保存的那份客户端配置，先确认原别名正常。
