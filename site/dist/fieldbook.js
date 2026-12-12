/* Hash-addressable chapters and a local, fully offline reading list. */
(() => {
  'use strict';
  const one = selector => document.querySelector(selector);
  const all = selector => Array.from(document.querySelectorAll(selector));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const hash = () => location.hash.slice(1);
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
    const text = source.textContent.trim();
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
      if (!ok) {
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
    const ok = await copy(btn.closest('.field-quote').querySelector('[data-copy-text]'));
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
          document.getElementById(b.getAttribute('aria-controls')).hidden=!on;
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
    const panels = new Map(all('[data-field]').map(p => [p.dataset.field,p]));
    const alias = new Map();
    Object.entries(legacy).forEach(([key, values]) => values.split(' ').forEach(value => alias.set(value,key)));
    const compact = matchMedia('(max-width: 880px)');
    let current;
    function fit() {
      const details = current?.querySelector('.field-aside');
      if (details) details.open = !compact.matches;
    }
    function show(initial = false) {
      const key = hash();
      if (key === 'main' && current) return;
      const next = panels.get(alias.get(key) || key) || panels.get('start');
      if (next === current) return;
      if (current) current.hidden = true;
      else panels.get('start').hidden = true;
      current = next;
      current.hidden = false;
      fit();
      const heading = current.querySelector('h1');
      document.title = current.dataset.field === 'start' ? '杰因斯坦的百宝箱 · Jason Wu’s Channel' : heading.textContent + ' · 杰因斯坦的百宝箱';
      if (!initial) {
        window.scrollTo({top:0, behavior:'instant'});
        heading.focus({preventScroll:true});
      }
      if (!reduced.matches && !initial && current.animate) {
        current.animate([{opacity:.4,transform:'translateY(9px)'},{opacity:1,transform:'none'}],
          {duration:285,easing:'cubic-bezier(.2,.7,.2,1)'});
      }
    }
    compact.addEventListener('change',fit);
    window.addEventListener('hashchange',() => show());
    // Keep the skip link inside the active chapter.
    one('.chapter-skip').addEventListener('click', e => {
      e.preventDefault();
      current.querySelector('h1').focus();
    });
    document.addEventListener('click', e => {
      const a = e.target.closest('a');
      if (!a || !a.hash || a.hash !== location.hash || a.pathname !== location.pathname ||
          a.search !== location.search || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      fit();
      window.scrollTo({top:0,behavior:reduced.matches?'instant':'smooth'});
      current.querySelector('h1').focus({preventScroll:true});
    });
    show(true);
  }

  if (!one('.field-shelf')) return;
  const storageKey = 'jason.fieldbook.saved.v1';
  const storageNotice = one('.shelf-storage');
  const fold = text => text.normalize('NFKC').toLowerCase().replace(/[\s‐‑–—·,，。-]+/g,'');
  const items = all('.shelf-card').map(el => ({
    el, key:el.id, star:el.querySelector('.shelf-star'), title:el.querySelector('h2').textContent,
    credits:JSON.parse(el.dataset.credits), search:fold(el.textContent+' '+el.dataset.tags)
  }));
  const input = one('#shelf-query'), author = one('#shelf-writer'), team = one('#shelf-team');
  const savedButton = one('.shelf-saved'), count = one('.shelf-status span');
  const topics = all('[data-pick]');
  let topic = 'all', mine = false;
  function loadSaved() {
    try {
      const ids = JSON.parse(localStorage.getItem(storageKey) || '[]');
      return new Set(items.filter(item => ids.includes(item.key)).map(item => item.key));
    } catch {
      storageNotice.hidden = false;
      return new Set();
    }
  }
  let saved = loadSaved();
  function paint() {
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
    one('.shelf-empty h2').textContent = mine && !saved.size ? '点文章右上角的星星，留到下次读。' : '没找到匹配的笔记';
    one('.shelf-status .shelf-reset').disabled = topic==='all' && !mine && !author.value && !team.value && !input.value;
  }
  function apply(scroll = false) {
    if (hash() && hash()!=='main') history.replaceState(history.state,'',location.href.split('#')[0]);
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
    try { localStorage.setItem(storageKey, JSON.stringify([...saved])); }
    catch { storageNotice.hidden = false; }
    paint();
    if (active && !reduced.matches && entry.star.animate)
      entry.star.animate([{transform:'scale(1)'},{transform:'scale(1.19) rotate(-11deg)'},{transform:'none'}],{duration:300});
    if (notify) say(active ? (storageNotice.hidden?'已在此浏览器收藏':'已临时收藏'):'已取消收藏', () => save(entry,!active,false));
  }
  topics.forEach(btn => btn.addEventListener('click', () => {topic=btn.dataset.pick;apply(true);}));
  savedButton.addEventListener('click', () => {mine=!mine; apply(true);});
  all('.shelf-reset').forEach(btn=>btn.addEventListener('click',()=>{reset();apply(true);input.focus({preventScroll:true});}));
  input.addEventListener('input', e=>{if (!e.isComposing) apply(true);});
  input.addEventListener('compositionend',()=>apply(true));
  [author,team].forEach(select => select.addEventListener('change',()=>apply(true)));
  items.forEach(entry=>entry.star.addEventListener('click',()=>save(entry,!saved.has(entry.key),true)));
  window.addEventListener('hashchange',jump);
  window.addEventListener('storage',e=>{ if(e.key===storageKey){saved=loadSaved();paint();} });
  paint();
  jump();
})();
