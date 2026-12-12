# Jason Wu’s Channel

吴世杰的个人作品集，收录地图评测、改制车助手、自动驾驶研究、求职工具、科研趣味测试、音乐现场、生活手记和百宝箱。

## 下载并在本地打开

1. [下载作品集 ZIP 压缩包](https://github.com/YourJason1017/wsjhomepage/archive/refs/heads/main.zip)，也可以在仓库首页点击绿色的 **Code** 按钮，选择 **Download ZIP**。
2. 将 ZIP 完整解压，打开解压后的 `wsjhomepage-main` 文件夹。
3. 双击与 `README.md` 同一层的 **`index.html`**，用 Chrome 或 Edge 打开，就能看到「Jason Wu’s Channel」首页。

项目内页、图片和文档预览都已打包进这个 `index.html`，断网也能浏览。想把作品集发给朋友，可以单独把这个文件作为附件发送。论文原文、公众号文章等外部链接需要联网打开。

## 编辑与构建

网页源码和素材位于 `site/dist/`。百宝箱的科研篇、工作篇、生活篇和收藏夹在 `site/handbook/` 下的四份 Markdown 文件里。生活篇的附件放在 `site/handbook/manuals/`，Skill 目录来自 `site/handbook/skills.json`，常用推荐、插图和附件阅读器由 `site/handbook/field_parts.py` 生成。附件会随网页一同公开，添加前请先检查账号、密钥与个人路径。

编辑后在仓库根目录使用 Python 3.9 或更高版本依次运行以下命令。构建只用标准库。

```sh
python site/handbook/build.py
python site/check_concerts.py
python site/build_offline.py
```

第一步生成百宝箱、收藏夹和对应的站内搜索条目。第二步核对演出日期、相册、票根和年度统计。第三步将全站打包为根目录的 `index.html`。如果只改了其他页面，可以直接运行第三步。

演出日历只记录实际到场的演出。增加一场时，先核对日期和演出名称，再更新 `concerts.html`、`concert-data.js` 和 `site.js` 里的对应记录。同一天看两场时，给两场分别保留独立的链接和演出名。
