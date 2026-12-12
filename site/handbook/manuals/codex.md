# Codex 能不能复用我已经配好的 SSH

手动能连，不一定代表桌面端发起的命令也能连。我的第一步是从刚才能用的 PowerShell 里检查，然后让 Codex 在它自己的本地终端做一遍同样的只读检查。两边先不改设置。

## 别名实际指向哪儿

```PowerShell
Get-Command ssh -All
ssh -G lab-gpu | Select-String '^(hostname|user|port|identityfile|identitiesonly|addressfamily|bindaddress) '
```

`ssh -G` 打印最终采用的设置，不会登录主机。关注同一个别名究竟展开成哪个账号、主机、端口、身份文件，以及有没有遗留的地址绑定。不要把这份完整输出公开。若程序运行在另一台机器、云端或容器里，就不能假设它读的是本机配置。

## 先让自己手动连通

完成主机指纹核对，确认管理员已经登记自己的公钥。加密的私钥可以由你自己的系统密钥代理保管和解锁。要是当前命令只能靠交互输密码完成，我会先自己把本地登录配通，再把事情交给桌面助手。

## 验证不需要中途输入

```PowerShell
ssh -o BatchMode=yes -o StrictHostKeyChecking=yes -o ConnectTimeout=10 lab-gpu 'whoami && hostname && pwd'
$LASTEXITCODE
```

这里要求这台主机已经核验过，连接中不会临时询问密码。成功要同时看退出码和远端返回的身份。普通登录能用、这一步不行，先检查同一终端的 `ssh-add -l` 是否能看到所需身份、别名指向的文件是否正确。别把私钥发到聊天里。

## 第一次怎么让 Codex 做

> 从当前电脑用我已配置的 SSH 别名 lab-gpu 连接，只确认远端身份和工作目录。不要输出具体网络地址，不读取私钥，不修改配置，不运行实验。失败就把发生在哪一步和简短错误告诉我。

我拿到结果先和自己手动看到的对一次。下一轮再查指定项目是否存在、哪一版脚本在运行。能连上不等于我已经允许它替我停进程、同步数据或者重新训练。

[配置项解释](https://man.openbsd.org/ssh_config) · [Windows 密钥管理](https://learn.microsoft.com/zh-cn/windows-server/administration/openssh/openssh_keymanagement)
