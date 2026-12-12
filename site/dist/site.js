(() => {
  "use strict";
  const script = document.currentScript;
  const root = new URL(".", script.src);
  const header = document.querySelector('.site-header');
  const nav = header?.querySelector('.site-nav');
  if (!nav) return;
  const menu = header.querySelector('.menu-toggle');
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  const shapes = {
    menu:'M3 8h18M3 16h18', close:'M5 5l14 14M5 19L19 5',
    contents:'M4 5h1M9 5h12M4 12h1M9 12h12M4 19h1M9 19h12',
    search:'M17.5 10.5a7 7 0 1 1-14 0 7 7 0 0 1 14 0ZM16 16l5 5',
    arrow:'M4 12h16m-7-7 7 7-7 7'
  };
  const icon = name => '<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+shapes[name]+'"/></svg>';
  const tools = document.createElement('div');
  tools.className = 'head-tools';
  nav.after(tools);
  tools.append(menu);
  function setMenu(open, focus = false) {
    nav.classList.toggle('is-open', open);
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', open ? '收起菜单' : '打开菜单');
    menu.innerHTML = icon(open ? 'close' : 'menu');
    if (focus) (open ? nav.querySelector('a') : menu).focus({preventScroll:true});
  }
  setMenu(false);
  const menuOpen = () => nav.classList.contains('is-open');
  menu.addEventListener('click', event => setMenu(!menuOpen(), !event.detail));
  nav.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
  for (const type of ['pointerdown','focusin']) {
    document.addEventListener(type, e => { if (menuOpen() && !header.contains(e.target)) setMenu(false); });
  }
  matchMedia('(max-width:900px)').addEventListener('change', () => setMenu(false));
  function sheet(name, label, html) {
    const dialog = document.createElement('dialog');
    dialog.className = 'site-sheet site-' + name;
    dialog.setAttribute('aria-label', label);
    dialog.innerHTML = html;
    const close = document.createElement('button');
    close.className = 'sheet-close';
    close.setAttribute('aria-label','关闭');
    close.innerHTML = icon('close');
    dialog.querySelector('.sheet-top').append(close);
    close.addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', e => {
      if (e.target.closest('a')) dialog.close();
      if (e.target !== dialog) return;
      const r = dialog.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
    });
    const grip = document.createElement('div');
    grip.className = 'sheet-grip';
    grip.setAttribute('aria-hidden','true');
    dialog.prepend(grip);
    let pull;
    dialog.addEventListener('pointerdown', e => {
      if (!e.isPrimary || !grip.offsetHeight || e.target.closest('input,button,a') ||
          !e.target.closest('.sheet-grip,.sheet-top')) return;
      pull = {id:e.pointerId, y:e.clientY, time:e.timeStamp};
      dialog.setPointerCapture(e.pointerId);
    });
    dialog.addEventListener('pointermove', e => {
      if (pull?.id === e.pointerId) dialog.style.translate = '0 ' + Math.max(0,e.clientY - pull.y) + 'px';
    });
    function release(e) {
      if (pull?.id !== e.pointerId) return;
      const distance = Math.max(0,e.clientY - pull.y);
      const dismiss = e.type === 'pointerup' && (distance > 92 ||
        (distance > 30 && distance / Math.max(1,e.timeStamp - pull.time) > .6));
      pull = null;
      dialog.style.removeProperty('translate');
      if (dismiss) dialog.close();
      else if (distance && motion.matches) dialog.animate([{translate:'0 '+distance+'px'},{translate:'0 0'}],{duration:190,easing:'ease-out'});
    }
    for (const type of ['pointerup','pointercancel','lostpointercapture']) dialog.addEventListener(type,release);
    dialog.addEventListener('close',()=>{pull=null; dialog.style.removeProperty('translate');});
    document.body.append(dialog);
    return dialog;
  }
  function opener(name, title, html, open) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = name+'-trigger';
    button.title = title;
    button.setAttribute('aria-label', title.split('（')[0]);
    button.setAttribute('aria-haspopup','dialog');
    button.innerHTML = html;
    button.addEventListener('click', () => {setMenu(false); open();});
    menu.before(button);
    return button;
  }

  // A lightweight reading index, derived from the local navigation in document order.
  const chapterNav = document.querySelector('.product-index,.rf-contents,.desk-nav,.d-nav,.vehicle-nav,.life-contents,.gig-head nav');
  const labels = new Map();
  for (const a of chapterNav?.querySelectorAll('a[href^="#"]') || []) {
    labels.set(a.hash.slice(1),a.textContent.trim());
  }
  const sections = [];
  for (const el of document.querySelectorAll('main [id]')) {
    const title = labels.get(el.id) || el.dataset.chapter ||
      (el.matches('.chapter-panel, [data-reader-section]') && el.querySelector('h2,h3')?.textContent.trim());
    if (title) sections.push({el,title});
  }
  let toc, readout, current = -2;
  if (sections.length > 1) {
    toc = sheet('toc','本页目录','<div class="sheet-top"><h2>本页目录</h2></div><p class="toc-current"></p><ol class="sheet-items"></ol><div class="sheet-end"><span></span><button type="button">回到顶部 ↑</button></div>');
    toc.querySelector('.toc-current').textContent = document.querySelector('main h1').innerText.replaceAll('\n','');
    readout = toc.querySelector('.sheet-end span');
    for (const section of sections) {
      const li = document.createElement('li');
      section.link = document.createElement('a');
      section.link.href = '#'+section.el.id;
      section.link.append(section.title);
      section.link.insertAdjacentHTML('beforeend',icon('arrow'));
      li.append(section.link);
      toc.querySelector('ol').append(li);
    }
    toc.querySelector('.sheet-end button').addEventListener('click', () => {
      toc.close();
      history.replaceState(history.state,'',location.href.split('#')[0]);
      window.scrollTo(0,0);
      header.querySelector('.brand').focus({preventScroll:true});
    });
    opener('contents','本页目录',icon('contents')+'目录',() => {
      updateProgress();
      for (const section of sections) section.link.parentElement.hidden = !section.el.getClientRects().length;
      toc.showModal();
      toc.querySelector('[aria-current]')?.scrollIntoView({block:'nearest',behavior:'instant'});
    });
  }
  const line = document.createElement('div');
  line.className = 'reading-line';
  header.append(line);
  const homeLinks = Array.from(nav.querySelectorAll('a[href^="#"]'), a => [a,document.getElementById(a.hash.slice(1))]).filter(([,el])=>el);
  let queued = false;
  function updateProgress() {
    queued = false;
    const total = document.documentElement.scrollHeight - innerHeight;
    const progress = total > 0 ? Math.min(1,Math.max(0,scrollY/total)) : 0;
    header.classList.toggle('is-reading',scrollY > 5);
    line.style.setProperty('--progress',progress);
    const edge = Math.max(110,innerHeight * .23);
    for (const [a,el] of homeLinks) {
      const bounds = el.getBoundingClientRect();
      if (bounds.top <= edge && bounds.bottom > edge) a.setAttribute('aria-current','location');
      else a.removeAttribute('aria-current');
    }
    if (!toc) return;
    let section = -1;
    sections.forEach(({el},i) => {
      const r = el.getBoundingClientRect();
      if (r.height && (r.top <= edge || progress >= .999)) section = i;
    });
    if (section !== current) {
      sections[current]?.link.removeAttribute('aria-current');
      sections[section]?.link.setAttribute('aria-current','location');
      current = section;
    }
    const percent = '已读 '+Math.round(100*progress)+'%';
    if (readout.textContent !== percent) readout.textContent = percent;
  }
  function onScroll() {
    if (!queued) { queued = true; requestAnimationFrame(updateProgress); }
  }
  addEventListener('scroll',onScroll,{passive:true});
  addEventListener('resize',onScroll);
  new ResizeObserver(onScroll).observe(document.body);
  onScroll();

  const inventory = [
    ["杰因斯坦的百宝箱", "百宝箱", "handbook.html", "实用指南 服务器 AI 提示词 网站 收藏 论文 文献 科研 绘图 编程 工具 笔记"],
    ["在学校连得上，回家 SSH 就超时了", "百宝箱", "handbook.html#q01", "SSH 与网络排查 服务器 校园网 访问超时 端口 ping IPv6 Windows 登录"],
    ["网页正常，桌面端却一直在重连", "百宝箱", "handbook.html#q02", "SSH 与网络排查 断网 修复网络 TUN 分流 代理 Codex reconnecting 连不上 WiFi 网络诊断"],
    ["为什么 AI 客户端连不上我的服务器？", "百宝箱", "handbook.html#q03", "SSH 与网络排查 AI 连接服务器 PowerShell SSH WSL WorkBuddy Claude Code Codex Antigravity 终端 config 身份验证"],
    ["换了 Wi-Fi，原来可用的 SSH 配置突然报错", "百宝箱", "handbook.html#addr-change", "SSH 与网络排查 IPv6 BindAddress WLAN 移动网络 FlClash SSH 绑定网卡"],
    ["Ubuntu 只剩下 1024 × 768，还能从哪里查？", "百宝箱", "handbook.html#remote-screen", "SSH 与网络排查 Ubuntu 分辨率 显卡 驱动 内核 服务器 低分辨率 屏幕"],
    ["在电脑上订阅 ChatGPT，日区在哪里选？", "百宝箱", "handbook.html#chatgpt-jp", "AI 充值与账号 AI 充值 ChatGPT Plus Pro 日区 日本区 切换 付款 换区 JPY 网页 订阅 价格"],
    ["通过手机订阅，换地区要去哪个商店？", "百宝箱", "handbook.html#mobile-billing", "AI 充值与账号 日本区 日区 切换地区 AI 充值 苹果手机 安卓 谷歌 Play 订阅 Apple ID"],
    ["付过款，打开 ChatGPT 还是免费版", "百宝箱", "handbook.html#q04", "AI 充值与账号 续费 重复扣费 支付 ChatGPT 订阅失败 恢复 账号 Apple ChatGPT Plus 充值"],
    ["Google AI Pro 开通以后，Gemini 为什么还没变？", "百宝箱", "handbook.html#q05", "AI 充值与账号 AI 充值 Google One Gemini 订阅 Play 付款 学校 账号 会员"],
    ["给自己的域名办腾讯云备案", "百宝箱", "handbook.html#icp", "个人网站与备案 腾讯云 ICP 备案 网站申请 个人主页 注册域名 公安备案 短信核验 网站上线 服务器"],
    ["预览链接能打开，自己的域名却不能访问", "百宝箱", "handbook.html#dns-https", "个人网站与备案 上线 腾讯云 DNS CNAME SSL HTTPS 证书 自定义域名 EdgeOne Pages 解析 www"],
    ["更新作品集，先把本地版和网页版各点一遍", "百宝箱", "handbook.html#site-update", "个人网站与备案 GitHub 本地 index.html 静态网站 作品集 更新 发布 构建 回退"],
    ["手上只有一篇论文，怎么找下一篇？", "百宝箱", "handbook.html#trace-paper", "找论文与精读 查文献 Google Scholar Litmaps 检索 DOI 引用 提醒 找论文"],
    ["存进 Zotero 的只有 PDF，作者和年份去哪了？", "百宝箱", "handbook.html#q06", "找论文与精读 Zotero Connector Chrome 插件 PDF 题录 中文 元数据 茉莉花 DOI"],
    ["用 AI 读论文，怎样把一句结论对回原页？", "百宝箱", "handbook.html#q07", "找论文与精读 AI 读论文 NotebookLM 精读 引用 来源 证据 页码 核对 组会 PDF"],
    ["读过几十篇，怎么把散落的批注串起来？", "百宝箱", "handbook.html#zotero-note", "找论文与精读 Zotero 文献笔记 精读 Zotcard 翻译 语言 字段 标签 PDF 批注"],
    ["换台电脑，能搜到标题却打不开全文", "百宝箱", "handbook.html#zotero-sync", "找论文与精读 Zotero 多设备 WebDAV 同步 附件 换电脑 文献管理"],
    ["流程图、模型图、实验图，各用什么画？", "百宝箱", "handbook.html#figure-plan", "绘图与排版 AI 绘图 画图 论文架构图 PPT 方法图 Mermaid Graphviz drawio matplotlib"],
    ["让 AI 画架构图前，先把箭头核一遍", "百宝箱", "handbook.html#figure-prompt", "绘图与排版 科研绘图 框架图 模型图 提示词 AI PPT SVG 可编辑 架构 箭头"],
    ["同一张曲线图，投影很漂亮，贴进论文却看不清", "百宝箱", "handbook.html#q10", "绘图与排版 科研绘图 Matplotlib SVG PDF 排版 配色 图片分辨率 画图 实验图 论文"],
    ["往双栏论文里插图，怎么让它刚好放进一栏？", "百宝箱", "handbook.html#latex-pic", "绘图与排版 LaTeX Overleaf 配图 宽度 双栏 论文排版 latex插图"],
    ["把「帮我优化一下」改成能验收的要求", "百宝箱", "handbook.html#brief", "写代码与问 AI 与 AI 沟通 提示词 如何提问 prompt 网页优化 需求 验收"],
    ["代码跑不通，我先让 AI 找出第一处分歧", "百宝箱", "handbook.html#q09", "写代码与问 AI Python 虚拟环境 pip 依赖 Debug 调试 报错 复现 写代码 数据接口"],
    ["项目说明写多长，编程助手才用得上？", "百宝箱", "handbook.html#agent-rules", "写代码与问 AI AGENTS.md Codex Antigravity learn AI 编程 coding agent 规则 上下文 提示词 沟通"],
    ["两个编程助手一起用，第二个该看什么？", "百宝箱", "handbook.html#second-read", "写代码与问 AI 双模型 协作 代码审查 反例 提示词 Codex Antigravity 写代码 复核"],
    ["要 AI 帮忙写作，怎么留住自己的口吻？", "百宝箱", "handbook.html#q14", "写代码与问 AI AI 沟通 提示词 写作 润色 公众号 个人风格 校对"],
    ["两次结果差了几个点，先别急着夸新模型", "百宝箱", "handbook.html#q08", "实验、论文与组会 科研应用 实验设计 数据集 控制变量 消融实验 AP 对照 测试 模型"],
    ["几周后再打开一张图，怎么找到当时的实验？", "百宝箱", "handbook.html#q13", "实验、论文与组会 科研 实验记录 复现 续训 checkpoint 版本 数据 手册 归档"],
    ["审稿人追问失败原因，我怎样组织一段回复？", "百宝箱", "handbook.html#q11", "实验、论文与组会 论文投稿 审稿 回复 返修 写论文 AI 校对 失败案例 反例"],
    ["组会只有五分钟，没跑通的实验怎么讲？", "百宝箱", "handbook.html#q12", "实验、论文与组会 五分钟 组会 进展 科研 汇报 PPT presentation 报告"],
    ["只有一条 Antigravity 会话打不开，先保住什么？", "百宝箱", "handbook.html#keep-session", "换电脑与整理文件 会话丢失 数据库 备份 sqlite 聊天恢复 Antigravity 存档"],
    ["C 盘快满，哪些东西适合先搬？", "百宝箱", "handbook.html#move-files", "换电脑与整理文件 C盘 D盘 存储空间 Windows 数据迁移 清理 缓存 换电脑"],
    ["公众号发出去才发现换行很怪，怎么提前看？", "百宝箱", "handbook.html#wechat-layout", "换电脑与整理文件 写公众号 排版 图文 预览 手机 秀米 公众号写作"],
    ["Lumi 地图评测 Agent", "作品", "work/map-review.html", "产品 模型配置 工作流 召回率 准确率 地图 智能体 agent 选样、指标计算、报告结构与 badcase 分析。"],
    ["可解释自动驾驶决策与规划", "作品", "work/planning.html", "研究 SCI 神经符号 一作 开题 TR-C 事件预测 知识图谱 邻车正从匝道汇入，我研究自车怎样结合它可能占据的位置和现场通行规则，决定保持车速还是提前留出间隙。"],
    ["双模型协作工作台", "作品", "work/workbench.html", "工具 科研工作台 通用工作流 Antigravity Codex 双模型 多智能体 提示词 框架 关键文件 交接 独立复核"],
    ["改制车 AI 助手", "作品", "work/developer-assistant.html", "产品 改制车 客服 AI Agent Coze 扣子 RAG 意图分流 问题改写 知识库 问答评测"],
    ["求职与面试工具", "作品", "work/interview.html", "工具 求职 岗位推送 状态核实 题库 skill 下载 招聘 从岗位推送到投递状态核对，再按真实题库复盘面试。"],
    ["GRTI 科研趣味测试", "作品", "work/grti.html", "工具 回答 31 道科研日常题，看看自己的科研趣味画像。"],
    ["课题参考文献", "科研", "research.html#publications", "自动驾驶 规划 轨迹 可达集"],
    ["实习经历", "关于我", "about.html#experience", "泊车 地图 开发者问答 运营 优惠券 产品"],
    ["本科与硕士的学习经历", "关于我", "about.html#education", "北京林业大学 北京理工大学 北林 北理 车辆工程 机械工程 学习经历"],
    ["我的生活自述", "生活", "life.html#diary", "杰因斯坦的小窝 随笔 生活 散步 手记 山桃"],
    ["2025 音乐现场年终呈现", "音乐", "concerts.html#poster-2025", "音乐会 演出 落日飞车 蛙池 橘子海"],
    ["生活照片里的山桃、海边和晓霞弄", "生活", "life.html#album", "相册 生活照片"],
    ["提交备案与绑定域名", "百宝箱", "handbook.html#tool-web", "腾讯云 EdgeOne HTTPS 自定义域名 ICP 证书 工具教程"],
    ["2026 · 我的演出日历","音乐现场","concerts.html#tour2026","17 场 演出 现场 年度 2026 时间表 日历 阵容 38 组"],
    ["2026 音乐现场年终海报", "音乐", "concerts.html#poster-2026", "周杰伦 广州 歌词 歌手 乐队 年份"],
    ["01.09 达达乐队", "音乐现场", "concerts.html#show-20260109", "相册 演出 现场 歌手 音乐节 照片 2026.01.09 "],
    ["03.21 袁娅维", "音乐现场", "concerts.html#show-20260321", "相册 演出 现场 歌手 音乐节 照片 2026.03.21 "],
    ["04.02 张杰", "音乐现场", "concerts.html#show-20260402", "相册 演出 现场 歌手 音乐节 照片 2026.04.02 "],
    ["04.20 OneRepublic", "音乐现场", "concerts.html#show-20260420", "相册 演出 现场 歌手 音乐节 照片 2026.04.20 "],
    ["04.26 灵魂沙发", "音乐现场", "concerts.html#show-20260426", "相册 演出 现场 歌手 音乐节 照片 2026.04.26 "],
    ["05.03 五月天", "音乐现场", "concerts.html#show-20260503", "相册 演出 现场 歌手 音乐节 照片 2026.05.03 "],
    ["05.04 北京草莓音乐节", "音乐现场", "concerts.html#show-20260504", "相册 演出 现场 歌手 音乐节 照片 2026.05.04 廖俊涛、阿肆、房东的猫、戴佩妮、棱镜、告五人、蔡健雅、毛不易、林宥嘉"],
    ["05.17 北京奥森漾音乐节", "音乐现场", "concerts.html#show-20260517", "相册 演出 现场 歌手 音乐节 照片 2026.05.17 缺省、表情银行、汉堡黄、鹤 The Crane、HUSH"],
    ["05.31 deca joins", "音乐现场", "concerts.html#show-20260531", "相册 演出 现场 歌手 音乐节 照片 2026.05.31 "],
    ["07.19 薛之谦", "音乐现场", "concerts.html#show-20260719", "相册 演出 现场 歌手 音乐节 照片 2026.07.19 "],
    ["07.26 邓紫棋", "音乐现场", "concerts.html#show-20260726", "相册 演出 现场 歌手 音乐节 照片 2026.07.26 "],
    ["08.02 王力宏", "音乐现场", "concerts.html#show-20260802", "相册 演出 现场 歌手 音乐节 照片 2026.08.02 "],
    ["08.10 Jony J", "音乐现场", "concerts.html#show-20260810", "相册 演出 现场 歌手 音乐节 照片 2026.08.10 "],
    ["08.29 北京 On Fire 说唱拼盘", "音乐现场", "concerts.html#show-20260829", "相册 演出 现场 歌手 音乐节 照片 2026.08.29 辉子、小白 BrAnT.B、连麻、隼、Rapeter、杨和苏"],
    ["09.05 北京奥森闹音乐节", "音乐现场", "concerts.html#show-20260905", "相册 演出 现场 歌手 音乐节 照片 2026.09.05 花墙、帆布小镇、脆莓、Joyside、马赛克"],
    ["10.23 椅子乐团", "音乐现场", "concerts.html#show-20261023", "相册 演出 现场 歌手 音乐节 照片 2026.10.23 "],
    ["12.05 周杰伦 · 时光机广州嘉年华", "音乐现场", "concerts.html#show-20261205", "相册 演出 现场 歌手 音乐节 照片 2026.12.05  周董 录像 歌词"]
  ];
  inventory.push(
    ["你需要的工具","百宝箱","handbook.html#tool-drawer","工具 网站 收藏夹 教程 快速入门 飞书"],
    ["网络工具","百宝箱","handbook.html#tools-network","魔法 VPN 网络配置 Clash Verge Rev FlClash Android"],
    ["Google 账号与验证","百宝箱","handbook.html#tool-accounts","谷歌 注册 手机号 年龄验证 Google Play 账号 登录"],
    ["常用 Chrome 插件","百宝箱","handbook.html#tool-extensions","谷歌插件 浏览器 扩展 Google 学术搜索按钮 Zotero Connector Google 翻译 Adobe Acrobat Authenticator 衍申 求职"],
    ["AI 工具与编程","百宝箱","handbook.html#tool-ai","ChatGPT Codex Gemini 桌面客户端 Claude Copilot Chatbox AI Google Colab Antigravity NotebookLM Git pytest Python Python"],
    ["查文献、找数据和实验示例","百宝箱","handbook.html#tool-research","Zotero 茉莉花 学术搜索 Scholar Litmaps 论文 引用 Our World in Data CommonRoad 路径规划"],
    ["论文画图与排版","百宝箱","handbook.html#tool-diagrams","draw.io diagrams.net Mermaid Chart Graphviz Matplotlib 压缩 论文绘图 流程图 Tables Generator LaTeX Overleaf 表格"],
    ["写公众号、改文件","百宝箱","handbook.html#tool-writing","秀米 改图宝 报名照片 压缩 CDKM MP4 GIF 录屏 Diffchecker 文本对比"]
  );
  inventory.push(...[["演出现场相册", "生活", "concerts.html#gallery", "演唱会 音乐会 照片 轮播 五月天 椅子乐团 演出现场 听歌口味"], ["音乐年度报告", "生活", "concerts.html#reports", "音乐 2021 2022 2023 2024 2025 2026 杰因斯坦的小窝 观演 年终"], ["我的听歌口味", "生活", "concerts.html#taste", "音乐品味 华语流行 说唱 乐队 现场 袁娅维"], ["不咸不淡的三月漫长得像两辈子", "公众号", "life.html#wechat-notes", "杰因斯坦的小窝 微信号 wsj-lifegoer 山桃 耳机 唐山 三月手记"], ["两校奖学金与荣誉", "关于我", "about.html#honors", "北京林业大学 北京理工大学 本科 研究生 硕士 学业奖学金 竞赛 获奖情况"]]);
  inventory.push(["六年音乐现场 · 年度海报","音乐","concerts.html#annual-posters","音乐节 阵容 歌手 观演 海报 2021 2022 2023 2024 2025 2026"],["基于知识引导的交通事件推理","科研","research.html#events","北京理工 自动驾驶 神经符号 预测 课题"],["知识驱动的决策与轨迹规划","科研","research.html#planning","高速 路口 环岛 合流 论文 原图 可达集 轨迹"]);
  inventory.push(
    ["吴世杰的论文作品","关于我","about.html#publications","论文 发表 文献 研究成果 第一作者 合作论文 Shijie Wu 神经符号 可达集 施工区 路径规划 TR-C IEEE Internet of Things Journal ICUS CAC MotionGSOcc"],
    ["天秤放映室 · 抽心情签","生活","index.html#room-draw","放映室 抽卡 抽签 性格 ESFJ 天秤座 现场照片"],
    ["散场前，猜个谜","生活","index.html#room-quiz","天秤放映室 猜谜 谜题 游戏 歌单 现场"]
  );
  inventory.push(
    ["Lumi 的产品界面","地图评测","work/map-review.html#interface","首页 工具栏 输入 对话 谁在用 Lumi"],
    ["Lumi 怎样组织一次评测","地图评测","work/map-review.html#workflow","AI 工作流 任务编排 规则计算"],
    ["评测样本与指标口径","地图评测","work/map-review.html#metrics","Lumi Case 取样 路段匹配 长度召回率 准确率 分子 分母"],
    ["Lumi 的四类评测报告","地图评测","work/map-review.html#report","路况 ETA 红绿灯 高速费 会话 报告 示例 数据 地图"],
    ["从 Lumi 报告追查 Badcase","地图评测","work/map-review.html#ev-case","Lumi 异常分析 误报 漏报 原因 复核 Case Link 光谱 速度"],
    ["接驾 ETA 结果","地图评测","work/map-review.html#report-eta","冒泡 接驾 ETA MAE MAPE 实际用时"],
    ["逐灯核验与批量报告","地图评测","work/map-review.html#report-signal","红绿灯 读秒 灯色 灯向 轨迹"],
    ["高速费的预估与实付","地图评测","work/map-review.html#report-toll","高速费 收费 金额 真值 跨城"],
    ["Lumi 的 AI Loop","地图评测","work/map-review.html#ai-loop","反馈 路况 等级 人工备注 回归 AI Loop"],
    ["怎样评测 Lumi 本身","地图评测","work/map-review.html#agent-evaluation","Agent 评测 基准问题 Golden Query 故障 回放"],
    ["工作流里的常见问题与解决办法","双模型协作工作台","work/workbench.html#audit","提示词 复核 返工 问题 交接 证据"],
    ["我给两个助手写的提示词","双模型协作工作台","work/workbench.html#prompts","独立提案 共同简报 反例 Agent Prompt Antigravity Codex"],
    ["Antigravity 怎样连到 Codex","双模型协作工作台","work/workbench.html#bridge","会话 任务 派单 回执 桌面 链路 审核"],
    ["工作流的关键文件","双模型协作工作台","work/workbench.html#files","框架 交接 记录 简报 文件"],
    ["向全宇宙发送我的简历","关于我","about.html#personal-letter","吴世杰 杰因斯坦的小窝 公众号 自我介绍 2024 2025 版 沧州 六月 朋友 生活"],
    ["给2025的自己做一次专访","公众号","life.html#wechat-notes","杰因斯坦的小窝 年终专访 自我介绍 微信原文"],
    ["改制车助手的 Coze 工作流","改制车客服","work/developer-assistant.html#build","改装 客服 车型 知识库 豆包 RAG"],
    ["求职技能怎样整理面试复盘","求职工具","work/interview.html#recap","飞书 面经 原题 Q&A 求职 skill 复盘"],
    ["翻阅我的面试题本","求职工具","work/interview.html#resources","题库 项目经历 面试题目 面经 滚动阅读"],
    ["在线预览 Lumi 作品集","地图评测","work/map-review.html#portfolio-pdf","地图评测 PDF 完整版 翻页 阅读"],
    ["在线预览改制车助手项目文档","改制车客服","work/developer-assistant.html#portfolio","扣子 PDF 完整版 翻页 阅读"],
    ["下载求职 Skills","求职工具","work/interview.html#downloads","安装包 zip 推送 岗位 核实 投递 面试复盘"],
    ["生活照片簿","生活手记","life.html#album","相机卷 照片 自动翻页 海边 山桃 唐山 晓霞弄 冰淇淋"],
    ["关注杰因斯坦的小窝","公众号","life.html#follow","二维码 微信号 扫码 公众号 文章 手记"]
  );

  inventory.push(
    ["精选作品","首页","index.html#works","项目 案例 产品 作品集"],
    ["开始 GRTI 科研趣味测试","工具","work/grti-play.html","测试 画像 答题 16 种科研人格"],
    ["怎样绑定对话","双模型协作工作台","work/workbench.html#binding","Codex Antigravity 对话 任务绑定"],
    ["协作控制台","双模型协作工作台","work/workbench.html#console","Codex Antigravity 双模型 Agent"],
    ["我的学习经历","关于我","about.html#education","本科 硕士 北林 北理工"]
  );
  const fold = text => text.normalize('NFKC').toLowerCase().replace(/[\s\-·’'，。]+/g,'');
  // The date and venue identify the two shows on 12 November 2023.
  const earlierShows = [
    ["20250104","2025.01.04 对角巷",""],
    ["20250124","2025.01.24 张杰",""],
    ["20250301","2025.03.01 Chinese Football",""],
    ["20250314","2025.03.14 帆布小镇",""],
    ["20250329","2025.03.29 Sasha",""],
    ["20250501","2025.05.01 北京元气森林音乐节",""],
    ["20250502","2025.05.02 北京草莓音乐节",""],
    ["20250613","2025.06.13 孙燕姿 就在日落以后 北京鸟巢",""],
    ["20250625","2025.06.25 清华水木之声毕业音乐节",""],
    ["20250629","2025.06.29 林俊杰 北京 JJ20 FINAL LAP","愿与愁 零度的亲吻"],
    ["20250712","2025.07.12 安溥 潮水箴言 上海梅奔",""],
    ["20250810","2025.08.10 陶喆SOUL POWER II 深圳春茧",""],
    ["20250816","2025.08.16 NINEONE#乃万 SELVES们限定巡演 天津大麦66Livehouse",""],
    ["20250905","2025.09.05 温和治疗",""],
    ["20250920","2025.09.20 北京乐见潮向音乐节",""],
    ["20251025","2025.10.25 魏如萱 怪奇的珍珠 北京奥体中心体育馆",""],
    ["20251122","2025.11.22 唐汉霄 行为艺术 北京蛙厂798",""],
    ["20251128","2025.11.28 汉堡黄 少女飞 北京maolivehouse",""],
    ["20251205","2025.12.05 厨子和戏子",""],
    ["20251227","2025.12.27 A公馆",""],
    ["20240120","2024.01.20 邓紫棋 I'm Gloria世界巡回演唱会 泉州站",""],
    ["20240314","2024.03.14 犬儒&春击浪 北京MAOLivehouse",""],
    ["20240330","2024.03.30 沈以诚 盛宴北京演唱会 国家体育馆",""],
    ["20240420","2024.04.20 李荣浩 纵横四海演唱会 北京鸟巢",""],
    ["20240504","2024.05.04 北京超级草莓音乐节",""],
    ["20240727","2024.07.27 陈雪凝 我新长出的犄角 本土王牌LIVE",""],
    ["20240806","2024.08.06 张杰 未live开往1982巡回演唱会 北京鸟巢",""],
    ["20240916","2024.09.16 北京通州大运河音乐节",""],
    ["20240921","2024.09.21 林俊杰 JJ20青岛站",""],
    ["20240928","2024.09.28 VH",""],
    ["20241005","2024.10.05 刘大壮",""],
    ["20241026","2024.10.26 颜人中 Moment³ 北京华熙live五棵松",""],
    ["20241126","2024.11.26 丢火车 二十周年巡演 北京1919Livehouse",""],
    ["20241221","2024.12.21 脆莓 最后一站 北京MAOlivehouse",""],
    ["20241222","2024.12.22 贰佰 千万亿个梦 北京福浪",""],
    ["20241225","2024.12.25 康姆士 致飞行女孩 北京福浪",""],
    ["20230228","2023.02.28 黑屋乐队 不定期逃离派对 北京MAO",""],
    ["20230331","2023.03.31 霓虹花园 狂热事件 北京DO LIVE",""],
    ["20230501","2023.05.01 北京无限音乐节",""],
    ["20230521","2023.05.21 薛之谦天外来物郑州站",""],
    ["20230522","2023.05.22 椅子乐团 香格里拉的呼唤 北京福浪",""],
    ["20230527","2023.05.27 五月天「好好好想见到你」北京演唱会",""],
    ["20230528","2023.05.28 鹿先森乐队",""],
    ["20230531","2023.05.31 五月天诺亚方舟10周年进化复刻限定版北京演唱会",""],
    ["20230626","2023.06.26 老王乐队",""],
    ["20230721","2023.07.21 天津泡泡岛音乐节","焦迈奇 我的名字"],
    ["20230728","2023.07.28 柳爽“丑花”巡演 北京福浪",""],
    ["20230813","2023.08.13 薛之谦天外来物演唱会 北京鸟巢",""],
    ["20230825","2023.08.25 秦皇岛阿那亚虾米音乐节",""],
    ["20230924","2023.09.24 天津无限美好音乐节",""],
    ["20231002","2023.10.02 长阳音乐节","郁可唯 回春丹"],
    ["20231012","2023.10.12 康士坦的变化球 眠月线巡演 北京福浪",""],
    ["20231112-jiangjinjiu","2023.11.12 海底时光机&霓虹之下 我和你 北京疆进酒",""],
    ["20231112-mao","2023.11.12 犬儒乐队 别挡我阳光 北京MAO",""],
    ["20231209","2023.12.09 新学校废物合唱团 精选集 杭州MAO",""],
    ["20231217","2023.12.17 沉舟乐队 烈烈烈北京专场 北京DDC黄昏黎明俱乐部",""],
    ["20220225","2022.02.25 徐秉龙 春游 厦门站",""],
    ["20220812","2022.08.12 告五人 在这座城市遇见了你 沈阳站",""],
    ["20211003","2021.10.03 MDSK音乐节 北京延庆",""]
  ];
  for (const [key, title, artists] of earlierShows) {
    inventory.push([title, "音乐现场", "concerts.html#show-" + key, "相册 演出 现场 歌手 音乐节 照片 " + artists]);
  }
  const searchable = inventory.map(([title,type,path,detail]) =>
    ({ title,type,path,terms:[title,type,detail].map(fold) }));
  const search = sheet('search','搜索全站',
    '<div class="sheet-top">'+icon('search')+'<input type="search" aria-label="搜索全站" aria-controls="jump-list" role="combobox" aria-expanded="true" aria-autocomplete="list" placeholder="查找作品、笔记、照片…" autocomplete="off"></div>'+
    '<p class="search-summary" role="status"></p><ul id="jump-list" class="sheet-items" role="listbox" aria-label="页面"></ul>'+
    '<div class="sheet-keys"><span><kbd>↑</kbd><kbd>↓</kbd> 选择</span><span><kbd>Enter</kbd> 打开</span><span><kbd>Esc</kbd> 关闭</span></div>');
  const field = search.querySelector('input');
  const list = search.querySelector('ul');
  const summary = search.querySelector('.search-summary');
  const quick = ['index.html#works','handbook.html','work/map-review.html','work/workbench.html','about.html#publications','concerts.html#gallery','life.html#album','work/grti-play.html'];
  let active = -1;
  const choose = (index,scroll) => {
    const links = list.children;
    if (!links.length) return;
    if (links[active]) {
      links[active].firstElementChild.classList.remove('selected');
      links[active].firstElementChild.setAttribute('aria-selected','false');
    }
    active = (index+links.length)%links.length;
    const link = links[active].firstElementChild;
    link.classList.add('selected');
    link.setAttribute('aria-selected','true');
    field.setAttribute('aria-activedescendant',link.id);
    if (scroll) link.scrollIntoView({block:'nearest',behavior:'instant'});
  };
  function renderSearch() {
    const query = field.value.trim().split(/\s+/).map(fold).filter(Boolean);
    const pattern = query.length && new RegExp('('+query.map(word => word.replace(/[.*+?^$()|[\]{}\\]/g,'\\$&')).join('|')+')','ig');
    const matches = query.length ? searchable.flatMap(item => {
      let score = 0;
      for (const word of query) {
        const found = item.terms.findIndex(key=>key.includes(word));
        if (found === -1) return [];
        score += [10,4,1][found]+(item.terms[0].startsWith(word)?4:0);
      }
      return [{...item,score}];
    }).sort((a,b)=>b.score-a.score) : quick.map(path=>searchable.find(item=>item.path===path)).filter(Boolean);
    summary.textContent = !query.length ? '常用入口' : matches.length ? '找到 '+matches.length+' 项' : '没有找到，试试「地图」「论文」或「音乐」。';
    active = -1;
    field.removeAttribute('aria-activedescendant');
    list.replaceChildren();
    matches.forEach(({title,type,path},index) => {
      const li = document.createElement('li'), link = document.createElement('a');
      li.setAttribute('role','presentation');
      link.href = new URL(path,root).href;
      link.id = 'jump-'+index;
      link.setAttribute('role','option');
      link.setAttribute('aria-selected','false');
      link.tabIndex = -1;
      const name = document.createElement('span');
      if (pattern) title.split(pattern).forEach((part,i) => {
        if (i%2) { const mark=document.createElement('mark'); mark.textContent=part; name.append(mark); }
        else name.append(part);
      }); else name.textContent = title;
      const kind = document.createElement('small');
      kind.textContent = type;
      link.append(name,kind);
      link.insertAdjacentHTML('beforeend',icon('arrow'));
      li.append(link); list.append(li);
    });
    list.scrollTop = 0;
    choose(0,false);
  }
  list.addEventListener('pointermove',e=>{
    const link = e.target.closest('a');
    if (link && e.pointerType==='mouse' && (e.movementX || e.movementY)) choose(Number(link.id.slice(5)),false);
  });
  function showSearch() {
    setMenu(false);
    field.value = '';
    renderSearch();
    search.showModal();
    field.focus({preventScroll:true});
  }
  opener('search','搜索全站（Ctrl / ⌘ + K）',icon('search'),showSearch);
  field.addEventListener('input',renderSearch);
  field.addEventListener('keydown',e=>{
    if (e.isComposing || e.keyCode === 229) return;
    if (['ArrowDown','ArrowUp'].includes(e.key)) {
      e.preventDefault(); choose(active+(e.key==='ArrowDown'?1:-1),true);
    } else if (e.key === 'Enter' && active !== -1) {
      e.preventDefault();
      list.children[active].firstElementChild.click();
    } else if (e.key === 'Escape') {
      e.preventDefault(); search.close();
    }
  });
  document.addEventListener('keydown', e => {
    if (e.defaultPrevented || e.isComposing || e.altKey) return;
    if (e.key === 'Escape' && menuOpen()) { setMenu(false,true); return; }
    const command = (e.ctrlKey || e.metaKey) && e.key.toLowerCase()==='k';
    const slash = e.key==='/' && !e.ctrlKey && !e.metaKey && !e.target.closest('input,textarea,select,[contenteditable=true]');
    if ((command || slash) && !document.querySelector('dialog[open],.portfolio-reader.is-focused')) {
      e.preventDefault(); showSearch();
    }
  });

  // Enter only once, when in view. Content is fully visible without JavaScript.
  const observed = document.querySelectorAll([
    '.fieldnotes,.life-strip,.room-intro,.work-grid,.life-grid',
    '.chapter-panel > h2,.reader-section > h2,.tool-group > h3',
    '.diary-entry,.weekday-letter,.roll-heading,.poster-card,.album-head,.report-block>h2',
    '.rf-section > h2,.desk-page > section > h2,.d-section > h2,.product-section > h2',
    '.career-steps,.case-narrative,.grti-images>figure,.vehicle-study>section>h2'
  ].join(','));
  if (motion.matches && !location.hash) {
    document.querySelector('main h1')?.classList.add('title-in');
    const reveal = new IntersectionObserver(entries => {
      let i = 0;
      for (const entry of entries) if (entry.isIntersecting) {
        const el = entry.target;
        reveal.unobserve(el);
        if (!motion.matches || entry.boundingClientRect.top<0) continue;
        el.style.setProperty('--stagger',Math.min(i++,5)*50+'ms');
        el.classList.add('revealing');
        el.addEventListener('animationend',()=>el.classList.remove('revealing'),{once:true});
      }
    }, {rootMargin:'0px 0px 4% 0px'});
    observed.forEach(el=>reveal.observe(el));
  }
})();
