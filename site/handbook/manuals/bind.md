# 换过网络以后，先看 SSH 从哪张网卡出去

2026 年 11 月 30 日，FlClash 的网络环境换过以后，我在校园里也一度连不上自己的机器。远端地址和公钥没有一起换。那次我最后调整的是 Windows 这头选用的本机地址。

## 先查自己电脑上还有哪些地址

```PowerShell
Get-NetIPConfiguration
Get-NetIPAddress -AddressFamily IPv6 | Select-Object InterfaceAlias,AddressState,IPAddress
Get-NetRoute -AddressFamily IPv6 -DestinationPrefix '::/0' | Select-Object InterfaceAlias,RouteMetric
ssh -G lab-gpu | Select-String '^(hostname|user|addressfamily|bindaddress|bindinterface) '
```

我先分清物理无线网卡、虚拟网卡和远端主机。无线网卡名字不一定叫 WLAN。核对本机可用的全局 IPv6 地址，别把远端地址、虚拟网卡地址或浏览器查到的出口填成自己的源地址。默认路由只是线索，最终还要看去这个目的地选中了哪条路径。

## 先试一次，不动所有连接

前提是当前网络允许通过这张无线网卡访问自己的服务器。若单位要求走指定的专用网络，按单位设置办理。只在已经验证过的别名上试，对照同一个目标。

```PowerShell
ssh -6 -o ConnectTimeout=10 lab-gpu hostname
ssh -6 -b '本机当前的无线网卡IPv6地址' -o ConnectTimeout=10 lab-gpu hostname
```

第二条里的中文要整体替换成当时的本机地址。两次都失败就先停。对照确认第二种方法稳定有效，我才备份配置，考虑只给这一台主机写 `BindAddress`。当时我的 Windows 客户端并不支持按接口名绑定的写法，自己电脑以 `ssh -V` 和本机帮助为准。

## 今天好了，下周又连不上

换网络、重连 Wi-Fi、本机临时地址到期，写死的来源就可能失效。出现无法绑定本地地址的错误，我会把 `ssh -G` 展开的那行和网卡当前列表对照。若原地址已经不存在，先撤回这台主机里那条过时的设置，再重复上面的两次对照。不要去改另一台机器的配置。

[OpenSSH 的 BindAddress 说明](https://man.openbsd.org/ssh_config) · [客户端参数](https://man.openbsd.org/ssh)
