(() => {
  "use strict";
  const notes = {
    answer:[
      ["回答甲","“会。任务编号同时用作回调凭证，系统会自动推送完成结果。”",["准确性：文档要求主动查询。","相关性：回答了能否自动收到结果。","编造：文档没有回调凭证或自动推送。","简洁性：多出的实现细节会误导开发者。"]],
      ["回答乙","“不会。提交接口只返回任务编号；请用该编号查询状态，确认任务是否完成。”",["准确性：两句陈述均有原文依据。","相关性：先回答能否自动收到结果。","编造：没有补入额外字段或机制。","简洁性：只给下一步需要做的事。"]]
    ]
  };
  function renderChoice(group,key) {
    const name=group.dataset.switch;
    for(const button of group.querySelectorAll("button")) button.setAttribute("aria-pressed",String(Number(button.dataset.key)===key));
    const [title,copy,bullets]=notes[name][key];
    const out=document.getElementById(name+"-output");
    const heading=document.createElement("h3"), para=document.createElement("p"), list=document.createElement("ul");
    heading.textContent=title;para.textContent=copy;
    for(const bullet of bullets){const li=document.createElement("li");li.textContent=bullet;list.append(li);}
    out.replaceChildren(heading,para,list);
  }
  for(const group of document.querySelectorAll("[data-switch]")){
    renderChoice(group,0);
    group.addEventListener("click",event=>{const b=event.target.closest("button[data-key]");if(b)renderChoice(group,Number(b.dataset.key));});
  }
})();
