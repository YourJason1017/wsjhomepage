(() => {
  "use strict";
  const {questions,dimNames,score}=window.QuizData;
  const answers=Array(questions.length).fill(null);
  let position=0;
  const motion=matchMedia('(prefers-reduced-motion:no-preference)');
  const id=x=>document.getElementById(x);
  function focusHeading(el){el.focus({preventScroll:true});el.scrollIntoView({block:"nearest"});}
  function render(focus=false) {
    const question=questions[position];
    id("quiz-count").textContent="第 "+(position+1)+" 题，共 "+questions.length+" 题";
    id("quiz-progress").value=position+1;
    id("quiz-question").textContent=question.q;
    const choices=id("quiz-choices");choices.replaceChildren();
    question.a.forEach((text,index)=>{
      const option=document.createElement("button");
      option.type="button";option.className="quiz-choice";
      const key=String.fromCharCode(65+index);
      const letter=document.createElement("span");
      letter.textContent=key;
      option.setAttribute("aria-keyshortcuts",key);
      option.append(letter,text);
      option.setAttribute("aria-pressed",String(answers[position]===index));
      option.addEventListener("click",()=>{
        answers[position]=index;
        [...choices.children].forEach((el,k)=>el.setAttribute("aria-pressed",String(k===index)));
        id("quiz-next").disabled=false;
      });choices.append(option);
    });
    id("quiz-prev").disabled=position===0;
    id("quiz-next").disabled=answers[position]===null;
    id("quiz-next").textContent=position===questions.length-1?"查看科研人格":"下一题";
    if(focus){
      focusHeading(id("quiz-question"));
      if (motion.matches) {
        [id("quiz-question"),...choices.children].forEach((el,i)=>{
          el.animate([{opacity:.15,transform:"translateY(8px)"},{opacity:1,transform:"none"}],{duration:200,delay:i*28,fill:"backwards",easing:"ease-out"});
        });
      }
    }
  }
  function svgElement(name,attrs) {
    const node=document.createElementNS("http://www.w3.org/2000/svg",name);
    for(const [k,v] of Object.entries(attrs))node.setAttribute(k,v);return node;
  }
  function drawRadar(dims) {
    const svg=id("quiz-radar"),max=dimNames.map((_,i)=>questions.filter((q,j)=>j%10===i).length*4);
    svg.replaceChildren();
    const point=(i,t)=>{const a=-Math.PI/2+i*2*Math.PI/10;return [170+Math.cos(a)*120*t,170+Math.sin(a)*120*t];};
    const points=fn=>dims.map((v,i)=>point(i,fn(v,i)).join(",")).join(" ");
    for(const fraction of [.25,.5,.75,1])svg.append(svgElement("polygon",{points:points(()=>fraction),fill:"none",stroke:"#bdb0ca"}));
    dims.forEach((v,i)=>{
      const [x,y]=point(i,1),[tx,ty]=point(i,1.16);
      svg.append(svgElement("line",{x1:170,y1:170,x2:x,y2:y,stroke:"#c3bacb"}));
      const t=svgElement("text",{x:tx,y:ty+4,"text-anchor":"middle",fill:"#493753","font-size":13});t.textContent=String(i+1);svg.append(t);
    });
    svg.append(svgElement("polygon",{points:points((v,i)=>v/max[i]),fill:"#9371aa","fill-opacity":.28,stroke:"#563c68","stroke-width":3}));
  }
  function finish(){
    const {type,dimensions,tags}=score(answers);
    id("quiz-stage").hidden=true;id("quiz-result").hidden=false;
    id("quiz-type").textContent=type.name+" · "+type.en;id("quiz-trait").textContent=type.trait;
    const original = id("grti-artwork").querySelector('[data-profile="' + type.en + '"]');
    const card = id("quiz-card");
    id("quiz-result-art").hidden = !original;
    if (original) {
      card.src = original.getAttribute("src");
      card.alt = original.alt;
      card.setAttribute("aria-label", "查看完整图片 · " + original.alt);
    } else {
      card.removeAttribute("src");
      card.alt = "";
    }
    id("quiz-comment").textContent=type.comment.trim();id("quiz-tags").textContent=tags.join("　·　");
    const scores=id("quiz-scores");scores.replaceChildren();
    dimensions.forEach((value,i)=>{
      const item=document.createElement("li"),name=document.createElement("span"),val=document.createElement("b");
      name.textContent=(i+1)+". "+dimNames[i];val.textContent=value+" 分";item.append(name,val);scores.append(item);
    });
    drawRadar(dimensions);focusHeading(id("quiz-type"));
  }
  id("quiz-prev").addEventListener("click",()=>{if(position>0){position--;render(true);}});
  id("quiz-next").addEventListener("click",()=>{
    if(answers[position]===null)return;
    if(position<questions.length-1){position++;render(true);}else finish();
  });
  id("quiz-restart").addEventListener("click",()=>{
    answers.fill(null);position=0;id("quiz-result").hidden=true;id("quiz-stage").hidden=false;render(true);
  });
  document.addEventListener('keydown',e=>{
    if(e.isComposing || e.repeat || e.altKey || e.metaKey || e.ctrlKey || id('quiz-stage').hidden ||
       document.querySelector('dialog[open]') || e.target.closest('input,textarea,select,[contenteditable=true]')) return;
    if (e.target!==document.body && !id('quiz-stage').contains(e.target)) return;
    const box = id('quiz-stage').getBoundingClientRect();
    if (box.bottom<100 || box.top>innerHeight) return;
    const choice='abcd'.indexOf(e.key.toLowerCase());
    if(choice>=0){
      const btn=id('quiz-choices').children[choice];
      btn?.click();
      btn?.focus({preventScroll:true});
    } else if (e.key==='ArrowLeft'||e.key==='ArrowRight'){
      e.preventDefault();
      id(e.key==='ArrowLeft'?'quiz-prev':'quiz-next').click();
    }
  });
  render();
})();
