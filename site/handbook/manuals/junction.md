# 普通缓存怎样迁到另一块盘

这份只针对个人电脑上可重建的普通缓存。应用自己支持改路径时优先用它的设置。账号资料、数据库、同步盘、系统目录、正在使用的工程和已存在的链接，都不要套下面的示例。

## 先挑一小份试

确认两端是本机可靠的 NTFS 卷，目标有足够空间，访问权限合适。先退出应用以及托盘里的后台程序。示例是虚构路径，要换成自己核对过的空目标和原缓存。路径里不能互相包含。遇到重解析点、目录联接或占用中的文件，停下核实。

```PowerShell
$source = 'C:\Example\Cache'
$destination = 'D:\ExampleData\Cache'
Get-Item -LiteralPath $source -Force | Select-Object FullName,Attributes,LinkType,Target
Test-Path -LiteralPath $destination
Get-ChildItem -LiteralPath $source -Force -Recurse -Attributes ReparsePoint -ErrorAction Stop
```

我只会在源路径为普通目录、两边都没有多余的目录链接、目标还不存在、上级目录已经单独检查的前提下继续。先读一遍计划复制清单。

```PowerShell
robocopy.exe $source $destination /E /XJ /COPY:DAT /R:1 /W:1 /L
```

## 实际复制与核验

确认清单符合预期再去掉只预览用的 `/L`。这里没有镜像删除、移动或清理选项。示例只适合在全新且权限已核对的目标目录里复制普通缓存，目标会继承相应目录权限。

```PowerShell
robocopy.exe $source $destination /E /XJ /COPY:DAT /R:1 /W:1
$LASTEXITCODE
```

检查返回码和最后的失败、额外、跳过等统计。对全新目标，我只把 0 或 1 当作预期范围，还要继续比文件。返回码的完整意义看[微软的说明](https://learn.microsoft.com/zh-cn/windows-server/administration/windows-commands/robocopy)。

```PowerShell
function Get-CacheManifest([string]$Folder) {
    $base = (Get-Item -LiteralPath $Folder -ErrorAction Stop).FullName
    Get-ChildItem -LiteralPath $base -File -Force -Recurse -ErrorAction Stop | ForEach-Object {
        [pscustomobject]@{
            Name = $_.FullName.Substring($base.Length)
            Bytes = $_.Length
            Hash = (Get-FileHash -LiteralPath $_.FullName -Algorithm SHA256 -ErrorAction Stop).Hash
        }
    }
}
$before = @(Get-CacheManifest $source)
$after = @(Get-CacheManifest $destination)
$before.Count
$after.Count
Compare-Object $before $after -Property Name,Bytes,Hash
```

有差异、读取报错、源目录在继续写入或意外为空，都停在复制阶段。空目录也要单独核对。哈希能证明内容相符，不能替你检查目录访问权限。

## 最后才切换

先确认目标和旧目录都能用，应用仍然退出。将旧的实体目录改名为当次备份，放在同一父目录，核实原路径已空出，再在原位置建立仅指向刚核过的目标的目录联接。备份和目标同时留着。

```PowerShell
New-Item -ItemType Junction -Path $source -Target $destination -ErrorAction Stop
Get-Item -LiteralPath $source -Force | Select-Object FullName,LinkType,Target
```

打开应用，用一次最常做的操作，确认写入落到新盘，重开后也能读。需要回退时，停写并保存新产生的内容。确认对象确实是刚创建的联接，解除联接本身，保留目标目录，把实体备份恢复原名。有疑问就停在双份备份这一步，不要递归删除。

[目录链接说明](https://learn.microsoft.com/zh-cn/windows-server/administration/windows-commands/mklink)
