# Claude 桌面端之前，先把密钥配对

当时我先确认了网络可达，手动登录已经能走到输入密码的界面。下一步才是让远端认识我这台电脑的公钥。已经有一份能用的身份、不需要隔离的情况下，先复用它试验，没必要每装一个客户端就再造一对。

## 在自己的电脑上留好私钥

在 Windows 打开 PowerShell，先检查目标文件是否已存在。如果已经有同名文件，就停下来确认用途，另取文件名。下面给的是一个全新的示例名字。

```PowerShell
Test-Path "$HOME\.ssh\id_ed25519_lab_demo"
Test-Path "$HOME\.ssh\id_ed25519_lab_demo.pub"
```

确认两项都是 False、目录存在且确实需要新身份，再执行下面这条。按提示设置口令。生成的两个同名文件中，只有 `.pub` 结尾的那一个可以交给授权管理员。

```PowerShell
ssh-keygen -t ed25519 -f "$HOME\.ssh\id_ed25519_lab_demo" -C "lab-demo"
ssh-keygen -lf "$HOME\.ssh\id_ed25519_lab_demo.pub"
```

## 在自己的 Ubuntu 账号登记公钥

优先按所在团队的公钥登记流程办理。自己管理的账号，可在已核验的终端里把完整公钥作为单独一行追加到 `~/.ssh/authorized_keys`。保留原有记录。确认目录和文件归自己所有，目录通常仅本人可访问，文件也只留本人读写。原终端先别关，另开窗口验一次。

## 把容易弄混的字段放到一起

在 Windows 用户目录的 `.ssh/config` 里加入独立的主机段。先保存原文件，已有同名段只在确认后修改，别把两台机器的配置接在同一个别名下面。

```SSH 配置示意
Host lab-gpu
    HostName server.example
    User student
    IdentityFile ~/.ssh/id_ed25519_lab_demo
    IdentitiesOnly yes
```

我会自己试一次 `ssh lab-gpu hostname`。确认主机身份后，再看 Claude 当前的桌面环境是否真的允许调用本地终端，能否访问同一份配置。仅聊天的窗口只能帮我检查写法。要求授权时，看清它准备执行的命令、目标和目录再决定。

## 验收和回退

先查 `ssh -G lab-gpu`，再看第二个终端能否正常进入。失败先回到原来能用的终端检查公钥那一行和文件权限。新增身份用错了，只撤回本次添加且已核准指纹的那一条记录。原来的登录入口验证通过再退出。

[OpenSSH 的密钥工具](https://man.openbsd.org/ssh-keygen) · [微软的 Windows 操作说明](https://learn.microsoft.com/zh-cn/windows-server/administration/openssh/openssh_keymanagement)
