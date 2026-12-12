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
    toc = sheet('toc','本页目录','<div class="sheet-top"><h2>本页目录</h2></div><p class="toc-current"></p><ol class="sheet-items"></ol><div class="sheet-end"><span></span><button type="button">回到顶部</button></div>');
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
    // BEGIN fieldbook search
    ["杰因斯坦的百宝箱", "百宝箱", "handbook.html", "科研 工作 生活 实用指南 服务器 AI 提示词 网站 收藏 论文 文献 科研 绘图 编程 工具 笔记"],
    ["科研篇", "百宝箱", "handbook.html#research", "从几个关键词聊起，到改图、查实验、和 AI 讨论下一步。"],
    ["从几个关键词开始找论文", "科研篇", "handbook.html#keywords", "Google Scholar 文献调研 论文检索 关键词 综述 学术搜索 选题 相关工作"],
    ["读完一摞 PDF，我到底想做什么", "科研篇", "handbook.html#papers", "批量读论文 精读 AI 本地文件夹 NotebookLM 研究方向 公式 创新点 局限 证据"],
    ["挑一个最接近的仓库，开始魔改", "科研篇", "handbook.html#code", "复现 GitHub QCNet 编程 代码 Git Conda VS Code Python 环境 SSH"],
    ["怎样设计一次能检验猜想的实验", "科研篇", "handbook.html#experiments", "科研 实验设计 怎么做实验 GPU 显卡 AI 排错 对照 评测 指标 排查 泄漏 结果 复现实验 分库 训练"],
    ["一张科研图，先把箭头画对", "科研篇", "handbook.html#figures", "科研作图 科研画图 AI画图 AI绘图 流程图 架构图 科研图 论文插图 AI 生图 箭头 配色 图例 样例 PPT 可编辑 图转 PPTX img2pptx sci-diagram-pptx Visio draw.io 训练 推理 消融"],
    ["我怎么把一件科研任务说清楚", "科研篇", "handbook.html#writing", "科研 和AI协作 与AI协作 和AI沟通 AI协作 说话习惯 提问习惯 提示词 对话习惯 1、2、 分点 指令 追问 讨论 执行 判断 交接 复现 工作风格 ChatGPT Codex Antigravity Claude Cursor WorkBuddy"],
    ["工作篇", "百宝箱", "handbook.html#work", "从找岗位到做作品集，还有我怎么向 AI 提要求、设定时任务。"],
    ["拿到一份 JD，我会先查些什么", "工作篇", "handbook.html#jd", "招聘 实习 岗位 JD 简历 公司调研 产品体验 官方资料 官网 求职 插件"],
    ["我的简历是怎么一版版改出来的", "工作篇", "handbook.html#resume", "经历 简历 项目 个人介绍 讲稿 产品 贡献 证据 PDF 排版"],
    ["面试结束以后，我还会做些什么", "工作篇", "handbook.html#recap", "面试 复盘 录音 题库 追问 飞书 面经 口述 归纳"],
    ["我是怎么拆解一款 AI 产品的", "工作篇", "handbook.html#product", "AI 产品经理 需求调研 用户 竞品 Agent 评测 召回率 指标 Badcase 闭环 Lumi RAG"],
    ["我平时怎么让几个 AI 一起干活", "工作篇", "handbook.html#team", "Antigravity Codex Agent Cast 协同 多模型 多个AI协作 主聊 绑定 新建 续用 交接 复核 工作流"],
    ["我把一件工作交给 AI，会怎么说", "工作篇", "handbook.html#office", "工作 和AI沟通 工作习惯 办公交接 提需求 交互 截图 原型 修改 交付 复核 说话习惯 文档 飞书 WorkBuddy Codex Antigravity 提示词 验收"],
    ["定时任务，到了点该替我看什么", "工作篇", "handbook.html#schedule", "自动化 定时任务 计划任务 WorkBuddy Codex ChatGPT Antigravity 飞书 日报 周报 月报 求职 秋招 断点 补跑 推送"],
    ["我的作品集，是怎么一轮轮改出来的", "工作篇", "handbook.html#website", "个人主页 作品集 网站 改版 提示词 原型 交互 照片 Q版 Vibe Coding GitHub 仓库 ZIP 域名 腾讯云 EdgeOne Pages DNS HTTPS ICP 备案 上线 更新"],
    ["生活篇", "百宝箱", "handbook.html#daily", "工具和教程、账号订阅、我常用的 Skill，还有那些电脑出毛病的夜晚。"],
    ["你需要的工具", "生活篇", "handbook.html#tools", "飞书 百宝箱 工具目录 魔法 代理 订阅 Clash Verge Rev FlClash 谷歌账号 Google Chrome 谷歌插件 翻译 Google Play ChatGPT Gemini Claude Colab Antigravity Codex Chatbox"],
    ["AI 使用指南，从选一个窗口开始", "生活篇", "handbook.html#assistants", "Harness Agent 客户端 Windows 安装 入门 数字生命卡兹克 教程 Claude Code Codex WorkBuddy OpenClaw Antigravity Gemini CLI DeepSeek Kimi Code Qwen OpenCode Hermes Agent Cast 多助手"],
    ["换地区、改币种和订阅海外 AI", "生活篇", "handbook.html#accounts", "特殊情况 充值 付款 美元 日元 欧元 日本区 ChatGPT Plus Pro OpenAI 币种 海外 AI Gemini Google One 账号 地区 Google Pay Google Play App Store Claude 订阅 退款"],
    ["我的 Skill 工具箱", "生活篇", "handbook.html#skills", "第三方 技能 常用 全部 下载 链接 安装 提示词 Codex WorkBuddy Antigravity 文献 绘图 画图 图转PPT 图片转PPT sci-diagram-pptx img2pptx 追问 grill-me grilling handoff 调试 diagnosing-bugs nature-figure AI 收藏夹"],
    ["如何让 AI 更好用", "生活篇", "handbook.html#prompt", "提示词 长文 Agent 效率 AI 使用心得 飞书 上下文 额度 省钱 费用 模型选择 缓存 Skill MCP 对话 交接 排查 验收 数字生命卡兹克 土豆姐 Lauren Claude Codex"],
    ["那些折腾电脑的日子", "生活篇", "handbook.html#computer", "实操手册 Markdown 附件 服务器 SSH OpenSSH IPv6 公钥 连接超时 WorkBuddy Codex Claude Antigravity 会话恢复 校园网 Wi-Fi 网速 DNS 网络修复 TUN FlClash 重连 Reconnecting 代理 Ubuntu 显卡 分辨率 C盘 迁移 D盘 SQLite"],
    ["我的 AI 收藏夹", "生活篇", "handbook.html#collection", "AI 收藏夹 X 提示词 省额度 博主 工具 原文"],
    ["还有两分钟就开会了，先给我能用的那半页", "AI 收藏夹", "handbook.html#meeting", "怎么开口 Tibo OpenAI 开会 时间 汇报 提示词 Astra"],
    ["我也说不清想要什么样的页面，先改哪儿？", "AI 收藏夹", "handbook.html#small-changes", "怎么开口 Dominik Kundel OpenAI 前端 迭代 截图 局部 修改"],
    ["想让 Agent 接手一件杂事，先口述你平时怎么做", "AI 收藏夹", "handbook.html#say-it", "怎么开口 Lauren Tan（土豆姐） Grok 口述 自动化 任务 追问"],
    ["在 Antigravity 里，怎么知道对话塞了多少东西？", "AI 收藏夹", "handbook.html#context", "上下文和额度 Varun Mohan Google DeepMind Antigravity 用量 窗口 剩余额度"],
    ["几千行报错，真要全贴进聊天框吗？", "AI 收藏夹", "handbook.html#short-logs", "上下文和额度 Philipp Schmid Google DeepMind Gemini 长日志 报错 交接"],
    ["项目说明越写越长，哪些话真的有用？", "AI 收藏夹", "handbook.html#rules", "上下文和额度 Lauren Tan（土豆姐） Grok 工作区 项目指令 Skill 精简规则"],
    ["三个助手都在翻同一批文件，谁来动手？", "AI 收藏夹", "handbook.html#divide", "多助手协作 Eric Provencher OpenAI Codex 多 Agent 并行"],
    ["想听第二个模型的意见，要不要先把第一份答案给它？", "AI 收藏夹", "handbook.html#second-opinion", "多助手协作 数字生命卡兹克 独立创作者 双模型 调度 Agent Cast 客户端"],
    ["什么样的操作值得做成 Skill？", "AI 收藏夹", "handbook.html#when-skills", "多助手协作 Thariq Anthropic Claude Code 脚本 扩展"],
    ["它说“改好了”，我还想看看它到底点了哪儿", "AI 收藏夹", "handbook.html#browser-check", "多助手协作 Boris Cherny、Erin Walsh Anthropic · Google DeepMind Antigravity Claude Code 浏览器验收 演出日历 验证"],
    ["先把测速和网页打不开这两件事分开", "AI 收藏夹", "handbook.html#network-test", "网络排查 吴世杰、7ik、Kxians 个人记录 · 独立创作者 Antigravity Windows Wi-Fi 校园网 代理 网速 排查"],
    ["在学校能连的服务器，回家怎么就连不上了？", "AI 收藏夹", "handbook.html#ssh-timeout", "网络排查 吴世杰 个人记录 连接 SSH 超时 服务器 ping"],
    // END fieldbook search
    ["Lumi 地图评测 Agent", "作品", "work/map-review.html", "产品 模型配置 工作流 召回率 准确率 地图 智能体 agent 选样、指标计算、报告结构与 badcase 分析。"],
    ["可解释自动驾驶决策与规划", "作品", "work/planning.html", "研究 SCI 神经符号 一作 开题 TR-C 事件预测 知识图谱 邻车正从匝道汇入，我研究自车怎样结合它可能占据的位置和现场通行规则，决定保持车速还是提前留出间隙。"],
    ["双模型科研工作台", "作品", "work/workbench.html", "双模型协作工作台 GPT-6.3 Astra Gemini 4 Neon 工具 科研工作台 通用工作流 Antigravity Codex 双模型 多智能体 提示词 框架 关键文件 交接 独立复核"],
    ["改制车 AI 助手", "作品", "work/developer-assistant.html", "产品 改制车 客服 AI Agent Coze 扣子 RAG 意图分流 问题改写 知识库 问答评测"],
    ["求职与面试工具", "作品", "work/interview.html", "工具 求职 岗位推送 状态核实 题库 skill 下载 招聘 从岗位推送到投递状态核对，再按真实题库复盘面试。"],
    ["GRTI 科研趣味测试", "作品", "work/grti.html", "工具 回答 31 道科研日常题，看看自己的科研趣味画像。"],
    ["课题参考文献", "科研", "research.html#publications", "自动驾驶 规划 轨迹 可达集"],
    ["实习经历", "关于我", "about.html#experience", "泊车 地图 开发者问答 运营 优惠券 产品"],
    ["本科与硕士的学习经历", "关于我", "about.html#education", "北京林业大学 北京理工大学 北林 北理 车辆工程 机械工程 学习经历"],
    ["这几年的我", "生活", "life.html#weekday-letter", "杰因斯坦的小窝 自我介绍 公众号 随笔 生活 散步 手记 山桃"],
    ["2025 音乐现场年终呈现", "音乐", "concerts.html#poster-2025", "音乐会 演出 落日飞车 蛙池 橘子海"],
    ["生活照片里的山桃、海边和晓霞弄", "生活", "life.html#album", "相册 生活照片"],
    ["生活手记 · 翻相册，记点日常","生活","life.html#diary","散步 生活 相册 手记"],
    ["2021—2026 · 我的演出日历","音乐现场","concerts.html#tour2026","74场 73天 日期 演出 现场 年度 2021 2022 2023 2024 2025 2026 阵容 票根"],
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
    ["工作流里的常见问题与解决办法","双模型科研工作台","work/workbench.html#audit","提示词 复核 返工 问题 交接 证据"],
    ["我给两个助手写的提示词","双模型科研工作台","work/workbench.html#prompts","独立提案 共同简报 反例 Agent Prompt Antigravity Codex"],
    ["Antigravity 怎样连到 Codex","双模型科研工作台","work/workbench.html#bridge","会话 任务 派单 回执 桌面 链路 审核"],
    ["工作流的关键文件","双模型科研工作台","work/workbench.html#files","框架 交接 记录 简报 文件"],
    ["跟我出门玩一天","关于我","about.html#personality","个人 性格 ESFJ-A 天秤座 夸夸团 朋友 安排 照片 Q版"],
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
    ["怎样绑定对话","双模型科研工作台","work/workbench.html#binding","Codex Antigravity 对话 任务绑定"],
    ["额度恢复、桌面值守与版本验收","双模型科研工作台","work/workbench.html#recovery","限流 断点 中断 恢复 账本 采纳 归档 备份"],
    ["协作控制台","双模型科研工作台","work/workbench.html#console","Codex Antigravity 双模型 Agent"],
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
