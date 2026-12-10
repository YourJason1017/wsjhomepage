(() => {
  "use strict";
  const script = document.currentScript;
  const root = new URL(".", script.src);
  const nav = document.querySelector(".site-nav");
  const menu = document.querySelector(".menu-toggle");
  if (!nav) return;
  const closeMenu = () => {
    nav.classList.remove("is-open");
    if (menu) menu.setAttribute("aria-expanded","false");
  };
  menu?.addEventListener("click", () => {
    const open = nav.classList.toggle("is-open");
    menu.setAttribute("aria-expanded",String(open));
  });
  nav.addEventListener("click", e => { if(e.target.closest("a")) closeMenu(); });
  document.addEventListener("keydown", e => {
    if (e.key==="Escape" && nav.classList.contains("is-open")) { closeMenu(); menu?.focus(); }
  });
  document.addEventListener("pointerdown", e => {
    if (!e.target.closest(".site-header")) closeMenu();
  });
  const inventory = [["杰因斯坦的百宝箱","百宝箱","handbook.html","工具 Chrome 收藏夹 谷歌插件 科研生活手册 科研生活问题与解决方法 科研经验 服务器 SSH 文献 实验"],["工作站连不上校园网，该先看哪里？","百宝箱","handbook.html#q01","科研 解决方法"],["拿到单位提供的代理配置，怎样导入并保留 SSH？","百宝箱","handbook.html#q02","科研 解决方法"],["在终端能连的服务器，换到 WorkBuddy、Codex 或 Claude Code 怎么查？","百宝箱","handbook.html#q03","科研 解决方法"],["ChatGPT 登录后还是免费版，怎样先确认账号？","百宝箱","handbook.html#q04","科研 解决方法"],["学校账号登录不了 Gemini，是没开通还是登错了？","百宝箱","handbook.html#q05","科研 解决方法"],["论文 PDF 已经下载，Zotero 里怎么没有作者和年份？","百宝箱","handbook.html#q06","科研 解决方法"],["读完一篇论文，怎么留下一条下次还值得查的问题？","百宝箱","handbook.html#q07","科研 解决方法"],["一个想法太大，怎样设计第一轮对照实验？","百宝箱","handbook.html#q08","科研 解决方法"],["复现代码出错，怎样确定是单个项目的问题还是两个项目接不上？","百宝箱","handbook.html#q09","科研 解决方法"],["两种方法放在一张图里，怎样让别人看得懂？","百宝箱","handbook.html#q10","科研 解决方法"],["审稿人问“为什么失败”，怎样写出能复核的回复？","百宝箱","handbook.html#q11","科研 解决方法"],["做了一周还没跑通，组会上怎么讲、会后怎么接着做？","百宝箱","handbook.html#q12","科研 解决方法"],["几周后再打开旧实验，怎么找回那张图和下一步？","百宝箱","handbook.html#q13","科研 解决方法"],["让 AI 整理一份材料，怎样核对来源、数字和本人贡献？","百宝箱","handbook.html#q14","科研 解决方法"],["Lumi 地图评测 Agent","作品","work/map-review.html","产品 模型配置 工作流 召回率 准确率 地图 智能体 agent 选样、指标计算、报告结构与 badcase 分析。"],["可解释自动驾驶决策与规划","作品","work/planning.html","研究 SCI 神经符号 一作 开题 TR-C 事件预测 知识图谱 邻车正从匝道汇入，我研究自车怎样结合它可能占据的位置和现场通行规则，决定保持车速还是提前留出间隙。"],["双模型协作工作台","作品","work/workbench.html","工具 科研工作台 通用工作流 Antigravity Codex 双模型 多智能体 提示词 框架 关键文件 交接 独立复核"],["改制车 AI 助手","作品","work/developer-assistant.html","产品 改制车 客服 AI Agent Coze 扣子 RAG 意图分流 问题改写 知识库 问答评测"],["求职与面试工具","作品","work/interview.html","工具 求职 岗位推送 状态核实 题库 skill 下载 招聘 从岗位推送到投递状态核对，再按真实题库复盘面试。"],["GRTI 科研趣味测试","作品","work/grti.html","工具 回答 31 道科研日常题，看看自己的科研趣味画像。"],["课题参考文献","科研","research.html#publications","自动驾驶 规划 轨迹 可达集"],["实习经历","关于我","about.html#experience","泊车 地图 开发者问答 运营 优惠券 产品"],["本科与硕士的学习经历","关于我","about.html#education","北京林业大学 北京理工大学 北林 北理 车辆工程 机械工程 学习经历"],["我的生活自述","生活","life.html#diary","杰因斯坦的小窝 随笔 生活 散步 手记 山桃"],["2025 音乐现场年终呈现","音乐","concerts.html#poster-2025","音乐会 演出 落日飞车 蛙池 橘子海"],["生活照片里的山桃、海边和晓霞弄","生活","life.html#album","相册 生活照片"]];
  inventory.push(
    ["你需要的工具","百宝箱","handbook.html#tool-drawer","工具 网站 收藏夹 教程 快速入门 飞书"],
    ["网络工具","百宝箱","handbook.html#tools-network","魔法 VPN 网络配置 Clash Verge Rev FlClash Android"],
    ["Google 账号与验证","百宝箱","handbook.html#tool-accounts","谷歌 注册 手机号 年龄验证 Google Play 账号 登录"],
    ["常用 Chrome 插件","百宝箱","handbook.html#tool-extensions","谷歌插件 浏览器 扩展 Google 学术搜索按钮 Zotero Connector Google 翻译 Adobe Acrobat Authenticator 衍申 求职"],
    ["AI 工具与编程","百宝箱","handbook.html#tool-ai","ChatGPT Codex Gemini 桌面客户端 Claude Copilot Chatbox AI Google Colab Antigravity Python"],
    ["查文献、找数据和实验示例","百宝箱","handbook.html#tool-research","Google 学术搜索 Scholar Litmaps 论文 引用 Our World in Data CommonRoad 路径规划"],
    ["论文画图与排版","百宝箱","handbook.html#tool-diagrams","draw.io diagrams.net Mermaid Chart 流程图 Tables Generator LaTeX 表格"],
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
  const trigger=document.createElement("button");
  trigger.type="button";
  trigger.className="search-trigger";
  trigger.setAttribute("aria-label","搜索全站");
  trigger.setAttribute("aria-haspopup","dialog");
  trigger.title="搜索全站";
  trigger.innerHTML='<span class="search-icon" aria-hidden="true"></span>';
  nav.append(trigger);
  const dialog=document.createElement("dialog");
  dialog.className="site-search";
  dialog.setAttribute("aria-labelledby","site-search-title");
  dialog.innerHTML='<div class="search-body"><div class="search-heading"><h2 id="site-search-title">搜索全站</h2><button class="search-close" type="button">关闭</button></div><label><span class="sr-only">搜索词</span><input type="search" placeholder="搜工具、科研问题、作品、生活手记…" autocomplete="off"></label><p class="search-summary" role="status"></p><ul class="search-list"></ul></div>';
  document.body.append(dialog);
  const field=dialog.querySelector("input"), list=dialog.querySelector("ul"), summary=dialog.querySelector(".search-summary");
  const initial=inventory.filter(row => ["杰因斯坦的百宝箱","Lumi 地图评测 Agent","实习经历","我的生活自述"].includes(row[0]));
  function render(){
    const query=field.value.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
    const rows=query.length ? inventory.filter(([title,type,path,description])=>query.every(word=>(title+" "+type+" "+description).toLocaleLowerCase().includes(word))) : initial;
    summary.textContent=query.length ? (rows.length ? "找到 "+rows.length+" 项" : "没有找到结果，可以换个词再试。") : "常用入口";
    list.replaceChildren();
    for(const [title,type,path] of rows){
      const li=document.createElement("li"), link=document.createElement("a"), kind=document.createElement("small");
      link.href=new URL(path,root).href;link.append(document.createTextNode(title));kind.textContent=type;link.append(kind);li.append(link);list.append(li);
    }
  }
  let previous;
  function show(){
    if(dialog.open) return;
    previous=document.activeElement;
    closeMenu();field.value="";render();dialog.showModal();field.focus();
  }
  trigger.addEventListener("click",show);
  field.addEventListener("input",render);
  dialog.querySelector(".search-close").addEventListener("click",()=>dialog.close());
  dialog.addEventListener("click",e=>{ if(e.target===dialog || e.target.closest(".search-list a")) dialog.close(); });
  dialog.addEventListener("keydown",e=>{
    if(e.key==="Escape"){e.preventDefault();e.stopPropagation();dialog.close();}
  });
  dialog.addEventListener("close",()=>{ if(previous?.getClientRects().length) previous.focus(); else menu?.focus(); });
  document.addEventListener("keydown",e=>{
    if(e.key==="/" && !dialog.open && !e.metaKey && !e.ctrlKey && !e.altKey && !e.target.closest("input,textarea,[contenteditable=true]")){
      e.preventDefault();show();
    }
  });
})();
