# Jason Wu’s Channel

吴世杰的个人作品集，收录地图评测、改制车助手、自动驾驶研究、双模型科研工作台、求职工具、科研趣味测试、音乐现场、生活手记和百宝箱。

## 在线浏览

打开 [个人主页](https://wushijie1017.cn/)，也可以直接分享 [关于我](https://wushijie1017.cn/about)、[音乐现场](https://wushijie1017.cn/concerts) 或 [精选作品](https://wushijie1017.cn/#works)。旧版带 .html 的页面链接会跳转到对应短网址。

## 下载并在本地打开

1. [下载作品集 ZIP 压缩包](https://github.com/YourJason1017/wsjhomepage/archive/refs/heads/main.zip)，也可以在仓库首页点击绿色的 **Code** 按钮，选择 **Download ZIP**。
2. 将 ZIP 完整解压，打开解压后的 `wsjhomepage-main` 文件夹。
3. 双击与 `README.md` 同一层的 **`index.html`**，用 Chrome 或 Edge 打开，就能看到「Jason Wu’s Channel」首页。

项目内页、图片和文档预览都已打包进这个 `index.html`，断网也能浏览。想把作品集发给朋友，可以单独把这个文件作为附件发送。论文原文、公众号文章等外部链接需要联网打开。

## 在主页里浏览

- **首页相册**可以拖动。点「摊开看」浏览 14 张插画，选中一张就能放大，关闭后从那里继续翻。
- **音乐现场**有 11 张歌手票根。点歌手名字换票，点「点亮全场」看应援灯亮起。林俊杰的票面可切换青岛和北京，点「翻开这场的相册」直达当天的照片。
- **百宝箱**把科研、工作、生活和 AI 收藏夹排在同一页。用左侧目录跳转，手机上点顶部的「目录」。提示词可以先改写再复制，草稿只在当前页面保留。收藏文章和阅读顺序保存在当前浏览器里。
- **双模型科研工作台**展示 Gemini 4 Neon 与 GPT-6.3 Astra 的分工。控制台用示例材料演示绑定对话、退回返修、独立复核和验收，不会连接真实账号或运行实验。
- **关于我**里可以点三个人物切换故事。看流程图时，点开大图后按住细节，或用「放大镜」和方向键查看。按 Esc 退出放大镜或关闭大图。

## 编辑与构建

线上和离线版共用同一份源码。推送到 main 后，EdgeOne 按根目录的 `edgeone.json` 执行 `node site/build_web.cjs`，将导航和搜索结果转换为短网址，发布 `site/web/`。生成目录无需提交。网页源文件仍保留 .html 扩展名。新增页面时，请在部署配置中一并添加旧链接的跳转规则。

网页源码和素材位于 `site/dist/`。百宝箱的科研篇、工作篇、生活篇和收藏夹在 `site/handbook/` 下的四份 Markdown 文件里。生活篇的附件放在 `site/handbook/manuals/`，Skill 目录来自 `site/handbook/skills.json`，常用推荐、插图和附件阅读器由 `site/handbook/field_parts.py` 生成。附件会随网页一同公开，添加前请先检查账号、密钥与个人路径。

编辑后在仓库根目录使用 Python 3.9 或更高版本依次运行以下命令。构建只用标准库。

```sh
python site/handbook/build.py
python site/check_concerts.py
python site/build_offline.py
```

第一步生成百宝箱、收藏夹和对应的站内搜索条目。第二步核对演出日期、相册、票根和年度统计。第三步将全站打包为根目录的 `index.html`。如果只改了其他页面，可以直接运行第三步。

演出日历只记录实际到场的演出。增加一场时，先核对日期和演出名称，再更新 `concerts.html`、`concert-data.js` 和 `site.js` 里的对应记录。同一天看两场时，给两场分别保留独立的链接和演出名。

同一位歌手的两场票根可以共用一个选项，写法见林俊杰。`data-date` 和 `data-photo` 对应相册中的日期和照片说明，另一场使用 `data-alt-date` 和 `data-alt-photo`，两场均由 `check_concerts.py` 核对。

网页会跟随系统的「减少动态效果」设置。流程图的高亮路径保存在图片的 `data-ink-steps` 属性里，按原图的 `viewBox` 坐标排列，用竖线分隔阶段。替换流程图时请同步调整路径，也可以移除这个属性保留静态图。
