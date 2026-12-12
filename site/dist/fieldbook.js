/* Hash-addressable chapters and a local, fully offline reading list. */
(() => {
  'use strict';
  const one = selector => document.querySelector(selector);
  const all = selector => Array.from(document.querySelectorAll(selector));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const hash = () => location.hash.slice(1);
  function countWhenVisible(el){
    if(reduced.matches||!('IntersectionObserver' in window))return;
    const watch=new IntersectionObserver(([ev])=>{
      if(!ev.isIntersecting)return;
      watch.disconnect();
      const canonical=el.textContent.trim(), match=/^(\D*)(\d+)(\D*)$/.exec(canonical);
      if(!match || +match[2]<2 || reduced.matches)return;
      const end=+match[2],at=performance.now();
      const printed=document.createElement('span'), hidden=document.createElement('span');
      hidden.className='sr-only';hidden.textContent=canonical;
      printed.setAttribute('aria-hidden','true');printed.textContent=match[1]+'0'+match[3];
      el.replaceChildren(printed,hidden);
      function countStep(t){
        if(printed.parentNode!==el)return;
        const u=Math.max(0,Math.min(1,(t-at)/560));
        if(u>=1||reduced.matches){el.textContent=canonical;return;}
        printed.textContent=match[1]+Math.round(end*(1-(1-u)**3))+match[3];
        requestAnimationFrame(countStep);
      }
      requestAnimationFrame(countStep);
    });
    watch.observe(el);
  }
  const status = document.createElement('div');
  status.className = 'field-toast';
  status.setAttribute('role', 'status');
  status.hidden = true;
  document.body.append(status);
  let timer;
  function say(message, undo) {
    clearTimeout(timer);
    status.textContent = message;
    if (undo) {
      const back = document.createElement('button');
      back.type = 'button';
      back.textContent = '撤销';
      back.onclick = () => { status.hidden = true; undo(); };
      status.append(back);
    }
    status.hidden = false;
    timer = setTimeout(() => { status.hidden = true; }, undo ? 4800 : 2400);
  }
  async function copy(source) {
    const text = (source.value ?? source.textContent).trim();
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Local files and embedded browsers sometimes lack clipboard permission.
      const old = document.activeElement;
      const temp = document.createElement('textarea');
      temp.value = text;
      temp.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
      document.body.append(temp);
      temp.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch {}
      temp.remove();
      old?.focus({ preventScroll: true });
      if (!ok && source.matches('textarea')) {
        source.focus({preventScroll:true}); source.select();
      } else if (!ok) {
        const range = document.createRange();
        range.selectNodeContents(source);
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
      }
      return ok;
    }
  }
  document.addEventListener('click', async event => {
    const btn = event.target.closest('.field-copy');
    if (!btn) return;
    const box = btn.closest('.field-quote');
    const draft=box.querySelector('.guide-draft:not([hidden])');
    const ok = await copy(draft || box.querySelector('[data-copy-text]'));
    if (ok) {
      btn.textContent = '已复制';
      clearTimeout(btn.replyTimer);
      btn.replyTimer = setTimeout(() => { btn.textContent = '复制'; }, 1800);
    }
    say(ok ? '已复制到剪贴板' : '已选中文字，请手动复制');
  });
  function handbookTools() {
    // Chapter jumps keep the current hash, including in the one-file edition.
    document.addEventListener('click', e => {
      const jump = e.target.closest('[data-jump]');
      if (!jump) return;
      const destination = document.getElementById(jump.dataset.jump);
      if (!destination) return;
      if (jump.closest('.note-outline')) jump.closest('.note-outline').open = false;
      destination.focus({preventScroll:true});
      destination.scrollIntoView({block:'start',behavior:reduced.matches?'instant':'smooth'});
    });
    for (const task of all('.tool-tour')) {
      task.addEventListener('click', e => {
        const choice = e.target.closest('button[aria-controls]');
        if (!choice) return;
        for (const b of task.querySelectorAll('button[aria-controls]')) {
          const on = b===choice;
          b.setAttribute('aria-pressed',String(on));
          const panel=document.getElementById(b.getAttribute('aria-controls'));
          if(on&&panel.hidden&&!reduced.matches&&panel.animate)
            panel.animate([{opacity:.58,translate:'0 8px'},{opacity:1,translate:'0 0'}],{duration:315,easing:'ease-out'});
          panel.hidden=!on;
        }
      });
    }
    const reader = one('.note-view');
    if (reader) {
      const body = reader.querySelector('article');
      const pane = reader.querySelector('.note-scroll');
      let filename;
      document.addEventListener('click', e => {
        const open = e.target.closest('button[data-note]');
        if (!open) return;
        const source = document.getElementById('note-'+open.dataset.note);
        if (!source || reader.open) return;
        body.replaceChildren(source.content.cloneNode(true));
        const title = body.querySelector('h1');
        title.id = 'note-heading';
        filename = title.textContent.replace(/[\\/:*?"<>|]/g,'-')+'.md';
        reader.showModal();
        pane.scrollTop=0;
      });
      reader.querySelector('[data-note-close]').addEventListener('click', () => reader.close());
      reader.addEventListener('click', e => {
        if (e.target!==reader) return;
        const r=reader.getBoundingClientRect();
        if (e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom) reader.close();
      });
      reader.addEventListener('close', () => { if (!reader.open) body.replaceChildren(); });
      window.addEventListener('hashchange', () => { if (reader.open) reader.close(); });
      reader.querySelector('[data-note-save]').addEventListener('click', () => {
        const content=body.querySelector('[data-raw]').textContent;
        const href = URL.createObjectURL(new Blob([content], {type:'text/markdown;charset=utf-8'}));
        const a=document.createElement('a');
        a.href=href;
        a.download=filename;
        a.hidden=true;
        reader.append(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(href),30000);
      });
    }

    const library = one('.skill-library');
    if (!library) return;
    const input=library.querySelector('input');
    const select=library.querySelector('select');
    const total=library.querySelector('[role=status]');
    countWhenVisible(total);
    const reset=library.querySelector('[data-skill-action="reset"]');
    const toggle=library.querySelector('[data-skill-action="expand"]');
    const clean=text=>text.normalize('NFKC').toLowerCase().replace(/[\s·._-]/gu,'');
    // People often search for the job they want done rather than the plugin name.
    const aliases = new Map([
      ['sci-diagram-pptx','图转PPT 图片转PPT 框架图转PPT 图片转可编辑PPT'],
      ['img2pptx','图转PPT 图片转PPT 截图转PPT 图片转可编辑PPT PowerPoint'],
      ['imagegen','绘图 生图 改图 图片生成'],
      ['buddy-multimodal-generation','绘图 生图 图片生成'],
      ['miora-image-generation','绘图 生图 图片生成'],
      ['nature-paper2ppt','论文转PPT'],
      ['visio-image-rebuilder','图转Visio 图片转Visio']
    ]);
    const sections=all('.skill-section').map(el=>{
      const name=el.querySelector('summary span').textContent;
      return {
        el, name, counter:el.querySelector('summary b'),
        items:[...el.querySelectorAll('tbody tr')].map(tr=>({
          tr, key:clean([name,tr.cells[0].textContent,tr.cells[1].textContent,aliases.get(tr.cells[0].textContent)].join(' '))
        }))
      };
    });
    function refreshToggle(){
      const active=sections.filter(s=>!s.el.hidden);
      const open=active.every(s=>s.el.open);
      toggle.hidden=!active.length;
      toggle.textContent=open?'收起全部':'展开全部';
      toggle.setAttribute('aria-expanded',String(!!active.length&&open));
    }
    function search(){
      const terms=input.value.trim().split(/[\s，、,]+/u).map(s=>clean(s)
        .replace(/画科研图/g,'科研绘图').replace(/画图|作图/g,'绘图')
        .replace(/(?:把|将)?(?:图片|图像|截图|图)转(?:换成|成|为)?(?:pptx?|powerpoint)/g,'图转ppt')
        .replace(/(图片?转(?:可编辑)?)pptx$/,'$1ppt')).filter(Boolean);
      const filtering=!!(terms.length||select.value);
      let n=0;
      for (const {el,name,counter,items} of sections){
        const eligible=!select.value||name===select.value;
        let hits=0;
        for (const {tr,key} of items){
          const match=eligible&&terms.every(t=>key.includes(t));
          tr.hidden=!match;
          if(match) hits++;
        }
        el.hidden=hits===0;
        el.open=filtering&&hits>0;
        counter.textContent=hits;
        n+=hits;
      }
      reset.hidden=!filtering;
      total.textContent=n?(filtering?'找到 ':'共 ')+n+' 个':'没找到，试试换个词或分类';
      refreshToggle();
    }
    input.addEventListener('input',search);
    select.addEventListener('change',search);
    reset.addEventListener('click', () => {select.value='';input.value='';search();input.focus({preventScroll:true});});
    toggle.addEventListener('click', () => {
      const next=toggle.getAttribute('aria-expanded')!=='true';
      sections.forEach(({el})=>{if(!el.hidden)el.open=next;});
      refreshToggle();
    });
    sections.forEach(({el})=>el.addEventListener('toggle', refreshToggle));
    search();
  }
  if (one('.field-notes')) {
    handbookTools();
    const legacy = {
      computer: 'network q01 q02 q03 addr-change remote-screen desktop keep-session move-files tools-network',
      tools: 'tool-drawer tool-extensions', accounts: 'chatgpt-jp mobile-billing q04 q05 tool-accounts billing',
      website: 'publish icp dns-https site-update tool-web',
      keywords: 'reading trace-paper tool-research use-litmaps',
      papers: 'q06 q07 zotero-note zotero-sync use-zotero',
      figures: 'drawing figure-plan figure-prompt q10 latex-pic tool-diagrams',
      code: 'q09', experiments: 'research-notes q08 q13',
      writing: 'q11 q12', prompt: 'q14 ai-check brief agent-rules',
      team: 'second-read', assistants: 'tool-ai',
      office: 'wechat-layout tool-writing use-xiumi', start: 'notes reader-results question-search'
    };
    const rail = one('.guide-rail');
    const chapters = one('#all-chapters');
    const menu = one('.guide-menu');
    const entries = all('[data-index]').map(a=>({a, block: document.getElementById(a.dataset.index)}));
    const mobile = matchMedia('(max-width: 880px)');
    const root = document.documentElement;
    const siteHeader = one('.site-header');
    const defaultTitle = document.title;
    const setMenu = bool => {
      const open = mobile.matches && bool;
      menu.setAttribute('aria-expanded',String(open));
      rail.classList.toggle('is-open',open);
      chapters.inert = mobile.matches && !open;
      if(open) {
        const a = one('[data-index][aria-current]');
        if(a) chapters.scrollTop += a.getBoundingClientRect().top - chapters.getBoundingClientRect().top - chapters.clientHeight/3;
      }
    };
    menu.addEventListener('click',()=>setMenu(!rail.classList.contains('is-open')));
    document.addEventListener('pointerdown',e=>{if(!rail.contains(e.target))setMenu(false)});
    document.addEventListener('focusin',e=>{if(!rail.contains(e.target))setMenu(false)});
    document.addEventListener('keydown',e=>{
      if(e.key==='Escape'&&rail.classList.contains('is-open')){ setMenu(false); menu.focus({preventScroll:true}); }
    });
    chapters.addEventListener('click',e=>{
      const a=e.target.closest('a');
      if(!a || e.metaKey||e.ctrlKey||e.shiftKey) return;
      if(mobile.matches)setMenu(false);
      if(a.hash===location.hash) {
        e.preventDefault();
        document.getElementById(a.hash.slice(1))?.scrollIntoView({behavior:'instant'});
      }
    });
    setMenu(false);
    mobile.addEventListener('change',()=>{ setMenu(false); measure(); });
    let active, queued = false, margin = 100;
    function measure(){
      const header = siteHeader?.offsetHeight||0;
      const tab = mobile.matches ? menu.offsetHeight:0;
      margin = header + tab + (mobile.matches ? 12 : 24);
      root.style.setProperty('--guide-header',header+'px');
      root.style.setProperty('--guide-margin',margin+'px');
      tick();
    }
    // Slide only the tinted paper behind the type. Anchor boxes never move.
    let sliding;
    const settle=()=>{sliding?.cancel();sliding=null};
    function shiftBookmark(previous,target) {
      settle();
      if (!previous||reduced.matches||!target.animate) return;
      const old=previous.getBoundingClientRect(), now=target.getBoundingClientRect();
      if (mobile.matches) {
        const currentName=menu.lastElementChild;
        sliding=currentName.animate([{opacity:.45,translate:'0 5px'},{opacity:1,translate:'0 0'}],
          {duration:285,easing:'ease-out'});
        return;
      }
      const delta=old.top-now.top;
      const scrollBox=chapters.getBoundingClientRect();
      if(Math.abs(delta)>scrollBox.height*.69||old.bottom<scrollBox.top||old.top>scrollBox.bottom)return;
      const tint=document.createElement('span');
      tint.setAttribute('aria-hidden','true');
      tint.className='bookmark-tint';
      target.append(tint);
      target.classList.add('shifting');
      const from=getComputedStyle(previous).getPropertyValue('--wash').trim();
      const to=getComputedStyle(target).getPropertyValue('--wash').trim();
      const pulse=tint.animate([
        {transform:'translateY('+delta+'px) scaleY('+(old.height/now.height)+')',background:from},
        {transform:'translateY(0) scaleY(1)',background:to}
      ],{duration:360,easing:'cubic-bezier(.21,.82,.22,1)'});
      sliding={cancel(){pulse.cancel();tint.remove();target.classList.remove('shifting')}};
      pulse.onfinish=()=>{
        tint.remove();
        if(!target.querySelector('.bookmark-tint'))target.classList.remove('shifting');
        sliding=null;
      };
    }
    reduced.addEventListener('change',settle);


    function spy(){
      queued = false;
      const line = margin + Math.min(111,innerHeight*.14);
      let row=entries[0];
      for(const candidate of entries){
        if(candidate.block.getBoundingClientRect().top<=line) row=candidate;
        else break;
      }
      const opening=one('.guide-intro').getBoundingClientRect().bottom>margin;
      if(active!==row) {
        const previous=active?.a;
        previous?.removeAttribute('aria-current');
        active = row;
        row.a.setAttribute('aria-current','location');
        const title=row.a.getAttribute('title')||row.a.textContent.replace(/^\d{2}/,'');
        menu.lastElementChild.textContent=row.a.textContent.replace(/^\d{2}/,'');
        const group = row.a.closest('.guide-group');
        for(const g of all('.guide-group'))g.classList.toggle('reading',g===group);
        if(!mobile.matches&&!chapters.matches(':hover,:focus-within')){
          const {top,bottom} = row.a.getBoundingClientRect(), box=chapters.getBoundingClientRect();
          if(top<box.top+4)chapters.scrollTop += top-box.top-36;
          else if(bottom>box.bottom-4)chapters.scrollTop += bottom-box.bottom+48;
        }
        shiftBookmark(previous,row.a);
        row.readerTitle=title+' · 杰因斯坦的百宝箱';
      }
      const desired = opening?defaultTitle:row.readerTitle;
      if(document.title!==desired)document.title=desired;
    }
    function tick(){ if(!queued){ queued=true;requestAnimationFrame(spy); } }
    addEventListener('scroll',tick,{passive:true});
    addEventListener('resize',measure);
    if ('ResizeObserver' in window){
      const observer=new ResizeObserver(measure);
      if(siteHeader)observer.observe(siteHeader);
      observer.observe(one('.guide-stream'));
    }
    const alias = new Map();
    Object.entries(legacy).forEach(([key, values]) => values.split(' ').forEach(value => alias.set(value,key)));
    function anchor(initial=false) {
      const key=hash();
      const target=document.getElementById(alias.get(key)||key);
      if(!target || !target.closest('#main') || target.closest('template,dialog') || target.matches('.shelf-card'))return;
      if(alias.has(key))history.replaceState(history.state,'','#'+target.id);
      setMenu(false);
      target.scrollIntoView({block:'start',behavior:'instant'});
      if(!initial){
        const focus=target.querySelector('h3[tabindex],h2[tabindex]') || target;
        if(!focus.hasAttribute('tabindex'))focus.tabIndex=-1;
        focus.focus({preventScroll:true});
      }
      tick();
    }
    measure();
    addEventListener('hashchange',()=>anchor());
    let touched=false;
    const mark=()=>{touched=true;};
    for(const event of ['pointerdown','keydown','wheel','touchstart'])
      addEventListener(event,mark,{once:true,passive:true});
    if(hash()){
      anchor(true);
      const settle=()=>document.fonts.ready.then(()=>requestAnimationFrame(()=>{
        if(!touched){measure();anchor(true);}
      }));
      if(document.readyState==='complete')settle();else addEventListener('load',settle,{once:true});
    }
  }

  {
    // The reader's draft never leaves this tab. Preserve the published prompt for quick reset.
    for(const box of all('.guide-article .field-quote, .shelf-card .field-quote')){
      const source=box.querySelector('p[data-copy-text]');
      if(!source)continue;
      const original=source.textContent;
      const bar=box.firstElementChild;
      const edit=document.createElement('button'), reset=document.createElement('button');
      const draft=document.createElement('textarea');
      draft.setAttribute('aria-label','修改这段提示词');
      draft.className='guide-draft';
      draft.hidden=true;
      draft.spellcheck=false;
      draft.autocomplete='off';
      draft.value=original;
      for(const button of [edit,reset])button.type='button';
      edit.textContent='改写';edit.setAttribute('aria-expanded','false');
      reset.textContent='还原';reset.hidden=true;
      edit.className='guide-edit'; reset.className='guide-restore';
      bar.insertBefore(edit,bar.lastElementChild);
      bar.insertBefore(reset,edit);
      source.after(draft);
      function size(){draft.style.height='auto';draft.style.height=(draft.scrollHeight+5)+'px'}
      function sync(){
        source.textContent=draft.value;
        reset.hidden=draft.value===original;
        box.querySelector('.field-copy').disabled=!draft.value.trim();
      }
      draft.addEventListener('input',()=>{sync();size()});
      edit.addEventListener('click',()=>{
        const now=draft.hidden;
        source.hidden=now;draft.hidden=!now;
        edit.textContent=now?'完成':'改写';
        edit.setAttribute('aria-expanded',String(now));
        if(now){size();draft.focus({preventScroll:true});draft.setSelectionRange(0,0);}
      });
      reset.addEventListener('click',()=>{
        const before=draft.value;
        draft.value=original;sync();if(!draft.hidden)size();
        edit.focus({preventScroll:true});
        say('已还原原文',()=>{draft.value=before;sync();if(!draft.hidden)size()});
      });
    }
  }

  if (!one('.field-shelf')) return;
  const storageKey = 'jason.fieldbook.saved.v1';
  const storageNotice = one('.shelf-storage');
  const fold = text => text.normalize('NFKC').toLowerCase().replace(/[\s‐‑–—·,，。-]+/g,'');
  const items = all('.shelf-card').map(el => ({
    el, key:el.id, star:el.querySelector('.shelf-star'), title:el.querySelector('h2,h3').textContent,
    credits:JSON.parse(el.dataset.credits), search:fold(el.textContent+' '+el.dataset.tags)
  }));
  const input = one('#shelf-query'), author = one('#shelf-writer'), team = one('#shelf-team');
  const savedButton = one('.shelf-saved'), count = one('.shelf-status span');
  const topics = all('[data-pick]');
  let topic = 'all', mine = false;
  // Saved notes use the same ordered ID list as the previous edition.
  const byKey=new Map(items.map(entry=>[entry.key,entry]));
  const results=one('.shelf-results'), after=results.querySelector('.turn-leaf');
  const order=one('.shelf-order');
  const orderList=order.querySelector('ol');
  let dragId='', oldListKey='', lastMine;
  function writeSaved(){
    try {localStorage.setItem(storageKey,JSON.stringify([...saved]));}
    catch {storageNotice.hidden=false;}
  }
  function syncOrder(){
    const reading = [...saved].map(id=>byKey.get(id)).filter(Boolean);
    const key = JSON.stringify(reading.map(entry=>entry.key));
    order.hidden=!mine||reading.length<2;
    if (lastMine!==mine || (mine && oldListKey!==key)) {
      const sorted=mine?[...reading,...items.filter(entry=>!saved.has(entry.key))]:items;
      for(const entry of sorted)results.insertBefore(entry.el,after);
    }
    if(lastMine===mine && oldListKey===key)return;
    lastMine=mine;oldListKey=key;
    orderList.replaceChildren();
    if(!mine)return;
    reading.forEach(({key,title},i)=>{
      const line=document.createElement('li');
      line.draggable=true;
      line.dataset.key=key;
      const link=document.createElement('a');
      link.href='#'+key;
      link.draggable=false;link.textContent=title;
      link.addEventListener('click',()=>{
        if(byKey.get(key).el.hidden){input.value='';team.value=author.value='';topic='all';paint();}
      });
      line.append(link);
      [-1,1].forEach(dir=>{
        const btn=document.createElement('button'),name=dir<0?'上移':'下移';
        btn.type='button';btn.disabled=!reading[i+dir];
        btn.textContent=name;btn.setAttribute('aria-label',name+'「'+title+'」');
        btn.addEventListener('click',()=>move(key,reading[i+dir].key,true,dir));
        line.append(btn);
      });
      line.addEventListener('dragstart',e=>{
        dragId=key;
        e.dataTransfer.setData('text/plain',key);
        e.dataTransfer.effectAllowed='move';
        line.classList.add('moving');
      });
      line.addEventListener('dragover',e=>{
        if(!dragId||key===dragId)return;
        e.preventDefault();
        e.dataTransfer.dropEffect='move';line.classList.add('drop-here');
      });
      line.addEventListener('dragleave',e=>{if(!line.contains(e.relatedTarget))line.classList.remove('drop-here');});
      line.addEventListener('drop',e=>{
        if(!dragId)return;
        e.preventDefault();
        const from=dragId;
        dragId='';
        line.classList.remove('drop-here');
        if(from!==key)move(from,key);
      });
      line.addEventListener('dragend',()=>{
        dragId='';line.classList.remove('moving');
        orderList.querySelectorAll('.drop-here').forEach(el=>el.classList.remove('drop-here'));
      });
      orderList.append(line);
    });
  }
  function move(a,b,focus=false,direction=0,undo=false){
    if(!saved.has(a)||!saved.has(b))return;
    const list=[...saved],old=list.indexOf(a),now=list.indexOf(b);
    const prev=new Map(Array.from(orderList.children,el=>[el.dataset.key,el.getBoundingClientRect().top]));
    list.splice(old,1);list.splice(now,0,a);
    saved=new Set(list);writeSaved();syncOrder();
    for (const row of orderList.children){
      const dy=prev.get(row.dataset.key)-row.getBoundingClientRect().top;
      if(dy&&!reduced.matches&&row.animate)row.animate(
        [{transform:'translateY('+dy+'px)'},{transform:'none'}],{duration:270,easing:'cubic-bezier(.2,.77,.3,1)'});
      if(focus&&row.dataset.key===a) {
        const buttons=row.querySelectorAll('button'),btn=buttons[direction<0?0:1];
        (btn.disabled?row.querySelector('button:not(:disabled)'):btn).focus({preventScroll:true});
      }
    }
    if(undo){say('已恢复阅读顺序');return;}
    say('已移到第 '+(now+1)+' 篇',()=>{
      const pos=[...saved][old];
      if(pos&&pos!==a)move(a,pos,true,old-now,true);
    });
  }
  function loadSaved() {
    try {
      const ids = JSON.parse(localStorage.getItem(storageKey) || '[]');
      return new Set(Array.isArray(ids)?ids.filter(key=>byKey.has(key)):[]);
    } catch {
      storageNotice.hidden = false;
      return new Set();
    }
  }
  let saved = loadSaved();
  countWhenVisible(count);
  function paint() {
    syncOrder();
    const terms = input.value.trim().split(/\s+/).map(fold);
    let matches = 0;
    for (const entry of items) {
      const {el,star,key,credits,search,title} = entry;
      const on = saved.has(key);
      star.setAttribute('aria-pressed', String(on));
      star.setAttribute('aria-label', (on?'取消收藏':'收藏这篇')+'「'+title+'」');
      star.title = on ? '取消收藏' : '收藏到这台设备';
      const keep = (topic==='all' || el.dataset.topic===topic) && (!mine || on)
        && credits.some(([a,b]) => (!author.value || author.value===a) && (!team.value || team.value===b))
        && terms.every(t => search.includes(t));
      el.hidden = !keep;
      if (keep) matches++;
    }
    topics.forEach(btn => btn.setAttribute('aria-pressed',String(btn.dataset.pick===topic)));
    savedButton.setAttribute('aria-pressed', String(mine));
    savedButton.querySelector('span').textContent = saved.size;
    count.textContent = '共 '+matches+' 篇';
    one('.shelf-empty').hidden = matches!==0;
    one('.shelf-empty :is(h2,h3)').textContent = mine && !saved.size ? '点文章右上角的星星，留到下次读。' : '没找到匹配的笔记';
    one('.shelf-status .shelf-reset').disabled = topic==='all' && !mine && !author.value && !team.value && !input.value;
  }
  function apply(scroll = false) {
    clearTimeout(searchTimer);
    if (hash() && hash()!=='main') history.replaceState(history.state,'',location.href.split('#')[0]+(one('.guide-shelf')?'#collection':''));
    paint();
    if (scroll) {
      const layout = one('.shelf-layout');
      if (layout.getBoundingClientRect().top < 60)
        layout.scrollIntoView({block:'start',behavior:reduced.matches?'instant':'smooth'});
    }
  }
  function reset() {
    topic='all'; mine=false; author.value=''; team.value=''; input.value='';
  }
  function jump() {
    const item=items.find(entry => entry.key===hash());
    if (!item) return;
    if (item.el.hidden) { reset(); paint(); }
    requestAnimationFrame(() => {
      item.el.scrollIntoView({block:'start',behavior:'instant'});
      item.el.focus({preventScroll:true});
    });
  }
  function save(entry, active, notify) {
    if (active) saved.add(entry.key); else saved.delete(entry.key);
    writeSaved();
    paint();
    if (active && !reduced.matches && entry.star.animate)
      entry.star.animate([{transform:'scale(1)'},{transform:'scale(1.19) rotate(-11deg)'},{transform:'none'}],{duration:300});
    if (notify) say(active ? (storageNotice.hidden?'已在此浏览器收藏':'已临时收藏'):'已取消收藏', () => save(entry,!active,false));
  }
  topics.forEach(btn => btn.addEventListener('click', () => {topic=btn.dataset.pick;apply(true);}));
  savedButton.addEventListener('click', () => {mine=!mine; apply(true);});
  all('.shelf-reset').forEach(btn=>btn.addEventListener('click',()=>{reset();apply(true);input.focus({preventScroll:true});}));
  let searchTimer;
  function onQuery(e){
    clearTimeout(searchTimer);
    if(!e.isComposing) searchTimer=setTimeout(()=>apply(true),130);
  }
  input.addEventListener('input',onQuery);
  input.addEventListener('compositionend',onQuery);
  input.addEventListener('keydown',e=>{
    if(!e.isComposing && e.key==='Enter'){clearTimeout(searchTimer);apply(true);}
  });
  [author,team].forEach(select => select.addEventListener('change',()=>apply(true)));
  items.forEach(entry=>entry.star.addEventListener('click',()=>save(entry,!saved.has(entry.key),true)));
  window.addEventListener('hashchange',jump);
  window.addEventListener('storage',e=>{ if(e.key===storageKey){saved=loadSaved();paint();} });
  paint();
  jump();
})();
