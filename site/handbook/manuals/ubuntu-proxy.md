# Ubuntu 手动代理和自动代理都试过了

11 月 3 日，我在 Ubuntu 桌面里选手动代理，网页几乎都打不开。选自动以后，一部分能用，另一部分时好时坏。最后发现这两个选项各有各的问题，手动模式写着没有程序在用的旧端口，自动模式指向的 PAC 配置也取不到。

## 最先把我带偏的是同名工具

那台机器上有 Anaconda。终端里直接输入 `gsettings`，实际执行到的是另一份程序，看到的结果和桌面里选的对不上。我在当前用户的图形桌面会话里做了下面的对照。只在有权使用的个人环境查看，结果留本地。

```Ubuntu
type -a gsettings
/usr/bin/gsettings get org.gnome.system.proxy mode
/usr/bin/gsettings get org.gnome.system.proxy.http port
/usr/bin/gsettings get org.gnome.system.proxy.https port
/usr/bin/gsettings get org.gnome.system.proxy.socks port
```

## 先确认谁真的在工作

回到本机代理程序，查设置里当前实际监听的本地地址、端口和协议。在浏览器用同一个正常网站试一次。再用当前机器允许的测试路径做一次对照。终端、桌面设置和浏览器自己的选项可能各有一份，要用同一应用验证。

这次 HTTP、HTTPS 和 SOCKS 对应的是程序提供的混合端口。过去留在 SOCKS 一栏的另一个数字没有进程在用。不能凭旧笔记里的数猜今天的入口。自动模式还要能拿到 PAC 并且其中的设置有效，选中「自动」本身并不会帮我找一个可用服务。

## 先备份再改桌面

先记好原来的模式、地址、端口和忽略列表。用全新的私有目录保存设置快照，文件里可能有私人信息，别放到同步盘或公开仓库。

```Ubuntu
backup_dir="$(mktemp -d)"
dconf dump /system/proxy/ > "$backup_dir/before.dconf"
printf '%s\n' "$backup_dir"
```

我打开 GNOME 的网络代理设置，确认使用手动模式，按程序实际提供的协议和本机入口填写。保留本机回环和管理员指定的直连项目。重新读取上面的字段，确认图形界面和系统工具显示的是同一份设置。

## 回到原来打不开网页的浏览器

不用临时启动参数，重新打开普通 Chrome。那次 ChatGPT 首页和 GitHub 登录页都能正常显示，桌面不用重启。命令行得到一个重定向或登录提示，不能替代看真实页面。若更差，按快照逐项恢复原模式和各字段，先验证原本能用的页面。
