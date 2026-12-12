# 从 Windows 第一次连上自己的 Ubuntu

我当时已经连着校园 Wi-Fi，网页能打开，拿另一台机器的 IPv4 地址却一直等到超时。改用管理员确认的 IPv6 地址才连上。下面是我保留下来的排查顺序。例子里的 `lab-gpu` 是替换过的别名，`server.example` 和 `student` 要换成自己有权使用的主机与账号。

## 在两端各确认一件事

在 Ubuntu 本机或由管理员操作，在终端查看服务状态和自己机器的网络地址。要是服务没有启动，先在机器旁确认原因，别在外面反复试密码。

```Ubuntu
systemctl is-active ssh
systemctl is-enabled ssh
ip -brief address
```

我当时看到服务正在运行，也设成了开机启动。看 IPv6 时挑自己的可用全局地址，复制给客户端时不用带前缀长度。换过网络，地址也可能变。网页显示的公网出口和服务器自己收到的地址是两回事。

在 Windows 的 PowerShell 里确认能调用系统的 OpenSSH。用管理员提供的那个端口测试一次。例子是默认端口。

```PowerShell
Get-Command ssh
ssh -V
Test-NetConnection -ComputerName server.example -Port 22
```

## 核实这台机器是谁

先找管理员或到服务器控制台，拿到这台主机真实的 SSH 主机指纹。连接前核对域名和账号，再运行下面的命令。双栈环境中先试普通命令，只在确认使用 IPv6 时用第二行。

```PowerShell
ssh student@server.example
ssh -6 student@server.example
```

首次连接会显示服务器的指纹。通过独立渠道核对一致后再确认。密码输入过程中看不到字符很正常。若出现原有主机身份改变的警告，先停下找管理员核实，别跳过检查。

## 登录进去以后

```Ubuntu
whoami
hostname
pwd
exit
```

前三条依次核对账户、机器、目录。退出以后看到原来的 PowerShell，说明刚才的命令确实是在远端运行。以后只看一下机器名，也可以从 Windows 发一条 `ssh student@server.example hostname`，跑完自动回到本机。

## 我会怎样记一条失败

等到超时，就记录当时的网络、地址族、端口和时间。立即拒绝，要请管理员确认机器是否在提供服务。到了 Permission denied，才看用户和认证方式。我会把错误类型留在笔记里，公网上不放真实主机地址和指纹。

[OpenSSH 客户端说明](https://man.openbsd.org/ssh) · [Windows 连接测试](https://learn.microsoft.com/en-us/powershell/module/nettcpip/test-netconnection)
