(() => {
  const panel = document.querySelector("[data-console]");
  if (!panel) return;
  const find = name => panel.querySelector("[data-" + name + "]");
  const form = find("bind");
  const {project, mode, existing, newTitle, targetLink, effort} = form.elements;
  const projects = {
    portfolio: { name: "个人作品集", subject: "让作品集长图在手机上也能读清", material: "页面样张与排版要求", code: "页面排版", check: "窄屏打开全图，关闭后焦点回到原图", ideas: ["按版心等比缩放，先保住完整构图。风险是窄屏小字仍难读。", "保留适屏总览，点图后按原尺寸阅读。需要验证关闭后的阅读位置。", "总览采用等比显示，细节进入页内放大，用手机宽度核对焦点与返回位置。"] },
    research: { name: "研究工具", subject: "让两份记录能逐项追溯到原始材料", material: "样例记录与字段说明", code: "记录整理", check: "两份同名记录各自保留原始来源", ideas: ["按标题归并记录，能很快生成目录，但同名材料容易合错。", "先用稳定标识关联来源，再把相同标题并列给读者。", "按来源标识保留两份记录，用同名样例验收目录和回链。"] }
  };
  const scenes = {
    delivery: { title: "联合交付", role: "执行", crew: [["Gemini 4 Neon","主控与主案 · high"],["GPT-6.3 Astra","独立提案 · xhigh"],["GPT-6.3 Astra","编码与自测 · max"],["GPT-6.3 Astra","独立复核 · xhigh"]], goal: "Neon 和 Astra 各交一份方案。选定做法后，编码与独立复核分别在两条对话里进行。", material: "共同简报、已定方案与验收条件", access: "仅在候选副本修改", artifact: "候选修改与自测记录", review: true },
    plan: { title: "方案会诊", role: "审阅", crew: [["Gemini 4 Neon","发起与定案"],["GPT-6.3 Astra","方案审阅"]], goal: "读一份准备采用的方案，指出最需要验证的假设，并给出一次最小检验。", material: "方案原文、目标与限制", access: "只读方案和原始材料", artifact: "反例、待验证的假设与核对方法" },
    diff: { title: "审阅改动", role: "审阅", crew: [["Gemini 4 Neon","交代验收目标"],["GPT-6.3 Astra","改动审阅"]], goal: "沿本次变更检查用户入口，发现的问题要能回到具体改动和触发条件。", material: "本轮变更、原需求与复核清单", access: "只读差异与验收材料", artifact: "复核意见与触发条件" },
    ask: { title: "快速咨询", role: "咨询", crew: [["Gemini 4 Neon","提问与采纳"],["GPT-6.3 Astra","独立意见"]], goal: "带着一个取舍去听第二种意见，回复直接回到发起问题的主聊。", material: "一页背景与一个具体问题", access: "只读选中的背景材料", artifact: "一个建议及其成立条件" }
  };
  let scene = "delivery";
  let ticket = 0;
  let sequence = 0;
  let binding = null;
  let stage = "choose";
  let revision = 0;
  let reviewer = null;
  const quiet = matchMedia('(prefers-reduced-motion: reduce)');
  let scratch;
  function ticketLabel(id) {
    const out = find("work-id");
    clearInterval(scratch);
    const finalText = "交接单 " + String(id).padStart(3,"0");
    out.textContent = finalText;
    if (quiet.matches) return;
    out.setAttribute("aria-label",finalText);
    let n = 0;
    scratch = setInterval(()=>{
      if(++n >= 8 || quiet.matches) { clearInterval(scratch); out.textContent = finalText; return; }
      const keep = Math.floor(n/3)+4;
      out.textContent = finalText.slice(0,keep)+finalText.slice(keep).replace(/\d/g,()=>String(Math.floor(Math.random()*10)));
    },34);
  }
  function writeTitle() {
    const title=find('title');
    if(quiet.matches || !title.animate) return;
    const word = document.createElement("span");
    word.className = "cc-purpose-motion";
    word.textContent=title.textContent;
    title.replaceChildren(word);
    word.animate([{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0 0 0 0)'}],{duration:300,easing:'steps('+word.textContent.length+',end)'});
  }
  function changeEffort(){
    if (scene !== "delivery") return;
    find("crew").children[2].querySelector("span").textContent="编码与自测 · "+effort.value;
  }
  effort.addEventListener("change",changeEffort);
  const catalog = [];
  function addChat(key, role, name) {
    sequence++;
    const id = "00000000-0000-4000-8000-" + String(sequence).padStart(12, "0");
    const chat = {id, key, role, name};
    catalog.push(chat);
    return chat;
  }
  for (const [key, item] of Object.entries(projects)) {
    addChat(key, "执行", item.code);
    addChat(key, "执行", item.code);
    addChat(key, "审阅", "独立复核");
    addChat(key, "咨询", "第二种意见");
  }
  function choices() { return catalog.filter(chat => chat.key === project.value && chat.role === scenes[scene].role); }
  function short(chat) { return chat.name + " · " + chat.id.slice(-4); }
  function evidence() {
    const item = projects[project.value];
    return scene === "ask" ? "先试试能否做到“" + item.check + "”" :
      scene === "plan" ? "用同样的输入走两遍，分别检查能否做到" + item.check :
      scene === "diff" ? "在实际入口检查以下要求。" + item.check :
      "这版我查过一项。" + item.check;
  }
  function say(message) { find("live").textContent = message; }
  function entry(title, detail) {
    const row = document.createElement("li");
    const heading = document.createElement("strong");
    const text = document.createElement("span");
    heading.textContent = title;
    text.textContent = detail;
    row.append(heading, text);
    find("timeline").append(row);
  }
  function changeMode() {
    find("existing").hidden = mode.value !== "existing";
    find("new").hidden = mode.value !== "new";
    find("link").hidden = mode.value !== "link";
    find("error").textContent = "";
  }
  function updateInputs() {
    const items = choices();
    existing.replaceChildren(...items.map(chat => new Option(short(chat), chat.id)));
    newTitle.value = projects[project.value].code + " · " + scenes[scene].role;
    targetLink.value = "";
    changeMode();
  }
  function choose(resetFocus = false) {
    const spec = scenes[scene];
    stage = "choose";
    binding = null;
    revision = 0;
    clearInterval(scratch);
    find("work-id").removeAttribute("aria-label");
    find("level").hidden=scene!=="delivery";
    reviewer = null;
    find("existing").hidden = false;
    form.hidden = false;
    find("trace").hidden = true;
    find("timeline").replaceChildren();
    find("stage").textContent = "待绑定";
    find("work-id").textContent = "Antigravity 与 Codex";
    find("title").textContent = spec.title;
    find("purpose").textContent = spec.goal;
    find("material").textContent = spec.material + " · " + projects[project.value].material;
    find("scope").textContent = spec.access;
    find("role").textContent = "绑定 Codex " + spec.role + "会话";
    find("crew").replaceChildren(...spec.crew.map(([app, role]) => {
      const li = document.createElement("li");
      const name = document.createElement("b");
      const job = document.createElement("span");
      name.textContent = app;
      job.textContent = role;
      li.append(name, job);
      return li;
    }));
    changeEffort();
    const ideas = projects[project.value].ideas;
    find("proposals").hidden = scene !== "delivery";
    find("proposals").open = false;
    find("idea-a").textContent = ideas[0];
    find("idea-b").textContent = ideas[1];
    find("decision").textContent = ideas[2];
    updateInputs();
    say("");
    if (resetFocus) project.focus({preventScroll: true});
  }
  function controls(label, next, canRevise = false) {
    find("stage").textContent = label;
    find("next").hidden = !next;
    find("next").textContent = next || "";
    find("revise").hidden = !canRevise;
    find("keep").hidden = stage !== "approval";
    const btn = next ? find("next") : find("again");
    if (stage!=="choose") {
      btn.focus({preventScroll:true});
      requestAnimationFrame(()=>{
        if (btn.getBoundingClientRect().bottom>innerHeight-18 || btn.getBoundingClientRect().top<89) btn.scrollIntoView({block:"nearest",behavior:"instant"});
      });
    }
    say(label);
  }
  panel.querySelectorAll("[data-scene]").forEach(button => button.addEventListener("click", () => {
    scene = button.dataset.scene;
    panel.querySelectorAll("[data-scene]").forEach(item => item.setAttribute("aria-pressed", String(item === button)));
    mode.value = "existing";
    choose();
    writeTitle();
  }));
  project.addEventListener("change", () => choose());
  mode.addEventListener("change", changeMode);
  find("fill").addEventListener("click", () => { targetLink.value = "codex://threads/" + choices()[0].id; targetLink.focus(); });
  form.addEventListener("submit", ev => {
    ev.preventDefault();
    const spec = scenes[scene];
    let chat;
    if (mode.value === "new") {
      const name = newTitle.value.trim();
      if (!name) { find("error").textContent = "请给新对话起个名字。"; newTitle.focus(); return; }
      chat = addChat(project.value, spec.role, name);
    } else {
      chat = choices().find(item => mode.value === "link" ? targetLink.value.trim() === "codex://threads/" + item.id : item.id === existing.value);
      if (!chat) {
        find("error").textContent = "这个链接未匹配当前示例项目与角色。可重新选择项目，或填入本项目的示例链接。";
        targetLink.focus();
        return;
      }
    }
    binding = chat;
    ticket++;
    stage = "bound";
    ticketLabel(ticket);
    form.hidden = true;
    find("trace").hidden = false;
    entry(projects[project.value].subject, "发起端 · Antigravity 主聊 / " + projects[project.value].name);
    if (spec.review) {
      const independent = addChat(project.value, "提案", "B 案");
      reviewer = addChat(project.value,"复核","本轮审核");
      entry("两份初稿分别封存", "Neon 写 A 案。Astra 在新对话「" + short(independent) + "」里只读共同材料。合案后选定的做法是" + projects[project.value].ideas[2]);
    }
    entry(mode.value === "new" ? "已新建并绑定" : "已核对并绑定", "GPT-6.3 Astra " + (spec.review? effort.value+" · ":"") + spec.role + " · " + short(chat));
    controls("已绑定", "查看交接材料");
    find("next").focus({preventScroll: true});
  });
  find("next").addEventListener("click", () => {
    const spec = scenes[scene];
    if (stage === "bound") {
      entry(scene === "delivery" ? "主控交出定案" : "主控交出材料", spec.material + "。本轮" + spec.access + "。");
      stage = "sent";
      controls("等待示例回执", "读取示例回执");
    } else if (stage === "sent") {
      entry(spec.artifact, evidence() + "。回执来自 " + short(binding) + "。");
      stage = "returned";
      controls("已收到回执", spec.review ? "交给独立复核" : "回到主聊", spec.review);
    } else if (stage === "returned" && spec.review) {

      entry("独立复核 · " + short(reviewer),
        project.value==="portfolio"
        ? "Astra xhigh 在窄屏从第二幅图进入，用键盘关闭大图。焦点仍停在刚才那幅图上，和原需求一致。"
        : "Astra xhigh 重新读两份同名原件，核对两条来源标识，逐一打开对应记录。名称重复时两条来源仍可分别追溯。");
      stage = "reviewed";
      controls("独立复核通过", "查看采纳条件", true);
    } else if (stage==="reviewed") {
      entry("本轮记录相符", "定案、执行会话、复核会话与第 "+(revision+1)+" 版候选对应。只想做试验，可以到这里为止。");
      stage="approval";
      controls("等待采纳决定","授权示例验收",true);
    } else if(stage==="approval"){
      entry("独立目录验收", "按清单组装候选，从最短入口复查“"+projects[project.value].check+"”。输出与当前版本一致，保留上一版备份。");
      stage="verified";
      controls("示例验收通过","回到主聊");
    } else if (stage === "returned" || stage === "verified") {
      entry("主聊收件", spec.artifact + "和本轮记录已归入同一交接单。");
      stage = "done";
      controls("本次交接结束", "");
    }
  });
  find("keep").addEventListener("click", () => {
    if(stage!=="approval")return;
    entry("保留候选", "这次仅做试验，主聊收到复核证据和候选稿，当前默认版本保持不变。");
    stage="done";
    controls("本次交接结束","");
  });
  find("revise").addEventListener("click", () => {
    revision++;
    entry("返修 " + revision + " · 回原执行会话", short(binding) + " 收到复核意见，补充同一项验收证据后重新交回。");
    stage = "sent";
    controls("等待返修回执", "读取修订回执");
    find("next").focus({preventScroll: true});
  });
  find("again").addEventListener("click", () => choose(true));
  choose();
})();

/* Follow the reader down the original diagram. No scroll capture or timed scrolling. */
(() => {
  const story = document.querySelector('.desk-story');
  if (!story) return;
  const rows = Array.from(story.querySelectorAll('[data-zone]'));
  const figure = story.querySelector('.desk-flow');
  const zones = rows.map(el => el.dataset.zone.split(' ').map(Number));
  const moving = matchMedia('(min-width: 940px) and (min-height: 680px) and (prefers-reduced-motion: no-preference)');
  let queued = false;
  function paint() {
    queued = false;
    const y = innerHeight * .51;
    const box = story.getBoundingClientRect();
    const enabled = moving.matches && box.top < y && box.bottom > y;
    story.classList.toggle('is-reading', enabled);
    if (!enabled) return;
    const tops = rows.map(el=>el.getBoundingClientRect().top);
    const i = Math.max(0,tops.filter(top=>top<=y).length-1);
    const t = Math.min(1,Math.max(0,(y-tops[i])/((tops[i+1]||box.bottom)-tops[i])));
    // Crossfade the highlighted portion only near the end of a paragraph.
    const v = Math.min(1,Math.max(0,(t-.66)/.34));
    const phase = v*v*(3-2*v);
    const from=zones[i], to=zones[i+1]||from;
    for (let j=0; j<2; j++) {
      const pos = (from[j]+phase*(to[j]-from[j]))/1546*100;
      figure.style.setProperty(j?'--focus-b':'--focus-a',pos.toFixed(2)+'%');
    }
    rows.forEach((el,n)=>el.classList.toggle('here',n===i));
  }
  function tick(){ if(!queued){queued=true;requestAnimationFrame(paint);} }
  let live=false;
  function listen(on){
    if(on===live)return;
    live=on;
    if(on) {addEventListener('scroll',tick,{passive:true});addEventListener('resize',tick);tick();}
    else {removeEventListener('scroll',tick);removeEventListener('resize',tick);story.classList.remove('is-reading');}
  }
  if('IntersectionObserver' in window)
    new IntersectionObserver(([state])=>listen(state.isIntersecting)).observe(story);
  else listen(true);
  moving.addEventListener('change',tick);
  document.fonts.ready.then(tick);
})();
