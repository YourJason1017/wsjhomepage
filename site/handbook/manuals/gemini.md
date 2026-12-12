# 在 Antigravity 里确认是同一台机器

之前已经在 PowerShell 和另一个桌面助手里配过连接。我换到 Antigravity，第一个念头是还得再配一遍吗？在我当时的环境里，这几个程序都是在同一个 Windows 账户下调用 OpenSSH。真正有用的检查，是让两边拿同一个别名各查一次。

## 看执行环境

打开项目的本地终端，核对自己的主目录和程序来源。结果留在自己电脑上。若项目已经开在远端，先分清现在是本地窗口还是远端窗口。

```PowerShell
Get-Location
Get-Command ssh
ssh -G lab-gpu | Select-String '^(user|hostname|identityfile|addressfamily|bindaddress) '
```

别名展开一致，我就不再复制私钥，也不去服务器重复登记公钥。若身份文件、账号或地址不同，回到已知能用的终端，查清两边读取的用户配置是否一致。网络换过也要看先前绑定的本机地址还在不在。

## 我让它先做的三步

- 核身份。仅访问我提供的别名，已核过主机指纹的前提下用非交互模式查看用户名、机器名和当前目录。
- 核项目。由我给出项目位置，进入后检查 README 是否存在，读版本信息和最近一份结果的时间。不要遍历其他人的项目。
- 核设备。只在我确实要检查实验机器时，读取设备名称、可用空间和本任务的状态。读完先回来，不要清空显存或停止别人的任务。

```PowerShell
ssh -o BatchMode=yes -o StrictHostKeyChecking=yes lab-gpu 'whoami && hostname && pwd'
ssh -o BatchMode=yes lab-gpu 'cd ~/example-project && pwd && test -r README.md'
```

## 两个窗口都能连，怎么还会看到两份结果

有次我同时在几个工具里开着同一项目。窗口标题相似，实际一个在看本机副本，另一个在看远端运行目录。后来让它每次报告时附一个很小的说明，命令在哪儿执行、读的哪次运行、结果更新到了哪一轮。下一次就能接上。

> 这次只检查访问是否正常。不要打印网络地址和配置原文。按本机、远端、项目分开说各确认了什么。需要新权限或者要改文件的，先列出来等我决定。
