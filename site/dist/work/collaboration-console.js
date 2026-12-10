(() => {
  const panel = document.querySelector("[data-console]");
  if (!panel) return;
  const find = name => panel.querySelector("[data-" + name + "]");
  const form = find("bind");
  const {project, mode, existing, newTitle, targetLink} = form.elements;
  const projects = {
    portfolio: { name: "个人作品集", subject: "让作品集长图在手机上也能读清", material: "页面样张与排版要求", code: "页面排版", check: "窄屏打开全图，关闭后焦点回到原图", ideas: ["按版心等比缩放，先保住完整构图。风险是窄屏小字仍难读。", "保留适屏总览，点图后按原尺寸阅读。需要验证关闭后的阅读位置。", "总览采用等比显示，细节进入页内放大，用手机宽度核对焦点与返回位置。"] },
    research: { name: "研究工具", subject: "让两份记录能逐项追溯到原始材料", material: "样例记录与字段说明", code: "记录整理", check: "两份同名记录各自保留原始来源", ideas: ["按标题归并记录，能很快生成目录，但同名材料容易合错。", "先用稳定标识关联来源，再把相同标题并列给读者。", "按来源标识保留两份记录，用同名样例验收目录和回链。"] }
  };
  const scenes = {
    delivery: { title: "联合交付", role: "执行", crew: [["Antigravity","主控与主案"],["Codex","独立提案与执行"],["Codex","独立复核"]], goal: "两份方案各自封存，主控定案后把修改交给指定会话。", material: "共同简报、已定方案与验收条件", access: "仅在候选副本修改", artifact: "候选修改与自测记录", review: true },
    plan: { title: "方案会诊", role: "审阅", crew: [["Antigravity","发起与定案"],["Codex","方案审阅"]], goal: "读一份准备采用的方案，指出最需要验证的假设，并给出一次最小检验。", material: "方案原文、目标与限制", access: "只读方案和原始材料", artifact: "反例、待验证的假设与核对方法" },
    diff: { title: "审阅改动", role: "审阅", crew: [["Antigravity","交代验收目标"],["Codex","改动审阅"]], goal: "沿本次变更检查用户入口，发现的问题要能回到具体改动和触发条件。", material: "本轮变更、原需求与复核清单", access: "只读差异与验收材料", artifact: "复核意见与触发条件" },
    ask: { title: "快速咨询", role: "咨询", crew: [["Antigravity","提问与采纳"],["Codex","独立意见"]], goal: "带着一个取舍去听第二种意见，回复直接回到发起问题的主聊。", material: "一页背景与一个具体问题", access: "只读选中的背景材料", artifact: "一个建议及其成立条件" }
  };
  let scene = "delivery";
  let ticket = 0;
  let sequence = 0;
  let binding = null;
  let stage = "choose";
  let revision = 0;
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
    return scene === "ask" ? "先核查一个容易重现的条件：" + item.check :
      scene === "plan" ? "用相同输入比较两条路径。最低成本的检验是：" + item.check :
      scene === "diff" ? "已把一项人工复核定位到用户入口：" + item.check :
      "候选版本附有一条可复查的自测：" + item.check;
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
    find("existing").hidden = false;
    form.hidden = false;
    find("trace").hidden = true;
    find("timeline").replaceChildren();
    find("stage").textContent = "待绑定";
    find("work-id").textContent = "Antigravity  →  Codex";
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
    say(label);
  }
  panel.querySelectorAll("[data-scene]").forEach(button => button.addEventListener("click", () => {
    scene = button.dataset.scene;
    panel.querySelectorAll("[data-scene]").forEach(item => item.setAttribute("aria-pressed", String(item === button)));
    mode.value = "existing";
    choose();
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
    find("work-id").textContent = "交接单 " + String(ticket).padStart(2, "0");
    form.hidden = true;
    find("trace").hidden = false;
    entry(projects[project.value].subject, "发起端 · Antigravity 主聊 / " + projects[project.value].name);
    entry(mode.value === "new" ? "已新建并绑定" : "已核对并绑定", "Codex " + spec.role + " · " + short(chat));
    controls("已绑定", "查看交接材料");
    find("next").focus({preventScroll: true});
  });
  find("next").addEventListener("click", () => {
    const spec = scenes[scene];
    if (stage === "bound") {
      entry(scene === "delivery" ? "主控交出定案" : "主控交出材料", spec.material + "。本轮范围：" + spec.access + "。");
      stage = "sent";
      controls("等待示例回执", "读取示例回执");
    } else if (stage === "sent") {
      entry(spec.artifact, evidence() + "。回执来自 " + short(binding) + "。");
      stage = "returned";
      controls("已收到回执", spec.review ? "交给独立复核" : "回到主聊", spec.review);
    } else if (stage === "returned" && spec.review) {
      const reviewer = catalog.find(chat => chat.key === project.value && chat.role === "审阅");
      entry("独立复核 · " + short(reviewer), "读取定案与候选，重新核对“" + projects[project.value].check + "”。");
      stage = "reviewed";
      controls("复核回执已记录", "回到主聊", true);
    } else if (stage === "returned" || stage === "reviewed") {
      entry("主聊收件", spec.artifact + "和本轮记录已归入同一交接单。");
      stage = "done";
      controls("本次交接结束", "");
      find("again").focus({preventScroll: true});
    }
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
