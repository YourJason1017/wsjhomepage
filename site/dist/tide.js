/* A little visitor from the album. The same articulated drawing lives in
   the miniature and in the foreground, with no video or external assets. */
(() => {
  'use strict';
  const trigger = document.getElementById('whale-dive');
  if (!trigger || !window.Path2D) return;
  const face = trigger.querySelector('canvas');
  const card = face.getContext('2d');
  if (!card) return;
  const label = trigger.querySelector('span');
  const cover = trigger.closest('.channel-cover');
  const strip = document.getElementById('album-viewport');
  if (!cover || !strip) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const TAU = Math.PI*2;
  const {sin, cos, PI} = Math;
  const clamp = (v,min=0,max=1) => Math.max(min,Math.min(max,v));
  const mix = (a,b,t) => a+(b-a)*t;
  const ease = t => (t=clamp(t), t*t*(3-2*t));
  const range = (t,a,b) => ease((t-a)/(b-a));
  const bezier = (a,b,c,d,t) => {
    const u=1-t;
    return u*u*u*a+3*u*u*t*b+3*u*t*t*c+t*t*t*d;
  };
  // The stipple stays attached to the whale instead of shimmering each frame.
  let seed=1017;
  function random() {
    seed=Math.imul(1664525,seed)+1013904223|0;
    return (seed>>>0)/4294967296;
  }
  const paper=document.createElement('canvas');
  paper.width=790;paper.height=400;
  const paint=paper.getContext('2d');
  if (!paint) return;
  const grain=paint.createImageData(paper.width,paper.height);
  for(let i=0;i<grain.data.length;i+=4){
    const light=random()>.47;
    grain.data[i]=light?255:12;
    grain.data[i+1]=light?253:51;
    grain.data[i+2]=light?231:80;
    grain.data[i+3]=random()*33;
  }
  paint.putImageData(grain,0,0);
  const ink='#27475a';
  function gradient(g,x1,y1,x2,y2,stops) {
    const fill=g.createLinearGradient(x1,y1,x2,y2);
    for(const [t,color] of stops)fill.addColorStop(t,color);
    return fill;
  }
  function path(g,shape,fill,edge,weight=1) {
    const p=typeof shape==='string'?new Path2D(shape):shape;
    if(fill){g.fillStyle=fill;g.fill(p)}
    if(edge){g.lineWidth=weight;g.strokeStyle=edge;g.stroke(p)}
    return p;
  }
  function ellipse(g,x,y,rx,ry,color,angle=0) {
    g.beginPath();g.ellipse(x,y,rx,ry,angle,0,TAU);g.fillStyle=color;g.fill();
  }
  function glow(g,x,y,r,color) {
    const lights=g.createRadialGradient(x,y,0,x,y,r);
    lights.addColorStop(0,color);
    lights.addColorStop(1,'rgba(255,249,222,0)');
    g.fillStyle=lights;g.fillRect(x-r,y-r,2*r,2*r);
  }
  const star=new Path2D('M0 -1 Q.08 -.1 .74 0 Q.08 .1 0 1 Q-.08 .1 -.74 0 Q-.08 -.1 0 -1');
  function sparkle(g,x,y,r,color,spin=0) {
    if(r<=0)return;
    g.save(); g.translate(x,y);g.rotate(spin);g.scale(r,r);
    path(g,star,color);
    g.restore();
  }

  const spots=Array.from({length:88},()=>({
    x:random()*267-145,y:random()*72-66,r:random()**2*2+.5, gold:random()>.76
  }));
  const whaleBack=new Path2D('M-183 4 C-183 -46 -148 -78 -89 -82 C-38 -86 4 -68 45 -48');
  const throat=new Path2D('M-187 2 C-161 14 -143 16 -121 7 C-96 45 -19 34 50 13 Q-17 102 -115 90 L-196 49 Z');
  const flukes=new Path2D('M-9 4 C-20 1 -48 -12 -57 -46 C-37 -46 -11 -33 1 -14 C13 -37 40 -49 79 -44 C62 -40 65 -19 42 -10 C24 -2 17 -3 9 5 Q1 10 -9 4 Z');
  const flipper=new Path2D('M-9 -3 C10 -13 30 -2 55 11 C74 22 94 26 109 27 C100 42 72 49 46 44 C24 40 6 28 -7 11 Q-12 4 -9 -3Z');

  // A soft cast shadow separates the passing body from the paper and photographs.
  const penumbra=document.createElement('canvas');
  penumbra.width=544;penumbra.height=332;
  const shade=penumbra.getContext('2d');
  if (!shade) return;
  shade.translate(268,158);
  shade.filter='blur(15px)';
  path(shade,'M-175 6 C-171 -87 -69 -96 26 -50 Q130 11 162 -42 Q125 7 60 27 L83 71 L6 48 Q-132 98 -175 6Z','#354963');
  // The wake and moving flukes share a pivot in the whale's coordinates.
  function tailPivot(swing,lift){
    return {tx:135-7*Math.abs(swing),ty:-22+27*swing+18*lift};
  }
  // Fin roots are local pivots. The tail stock bends before the flukes change pitch.
  function whale(g,x,y,width,pitch,phase,lift,blink=0) {
    g.save();g.translate(x,y);g.rotate(pitch);g.scale(width/400,width/400);
    g.lineJoin='round';g.lineCap='round';
    if(lift>0) {
      g.save();g.globalAlpha=.24*lift;
      g.drawImage(penumbra,-262,-134);
      g.restore();
    }
    const swing=sin(phase),roll=cos(phase-.45);
    const {tx,ty}=tailPivot(swing,lift);
    const belly=gradient(g,-10,-79,3,67,[
      [0,'#c6edf0'],[.09,'#83c9d5'],[.32,'#549bb9'],[.68,'#36769a'],[1,'#234662']
    ]);
    // Far flipper, then the underside of the flukes.
    g.save();g.translate(-65,43);g.rotate(.74-.19*roll);g.scale(.77,.8);
    path(g,flipper,gradient(g,0,0,0,43,[[0,'#234c6c'],[1,'#6499a8']]),ink,1.8);
    path(g,'M40 42 Q86 48 105 29 Q77 35 40 42','#e9ddbc');
    g.restore();
    g.save();g.translate(tx,ty);g.rotate(.22+.39*roll-.23*lift);
    g.scale(1,.94+.16*roll);
    path(g,flukes,gradient(g,-11,-48,0,8,[[0,'#94d3da'],[.43,'#4c94af'],[1,'#26597c']]),ink,1.8);
    path(g,'M-54 -44 Q-43 -24 -7 -6 C-32 -13 -41 -14 -54 -44 M3 -11 Q26 -44 70 -43 Q36 -39 3 -11','#d1f1e6');
    path(g,'M12 -9 Q37 -18 47 -31 M-13 -10 L-29 -24',null,'#b7e4e5aa',1.4);
    g.restore();
    path(g,'M20 -51 Q38 -70 61 -63 Q47 -54 67 -36 Z','#4b8ca8',ink,1.6);
    const profile=new Path2D(whaleBack);
    profile.bezierCurveTo(86,-26,tx-27,ty+13,tx-10,ty-8);
    profile.quadraticCurveTo(tx-1,ty-15,tx+9,ty+1);
    profile.bezierCurveTo(tx-8,ty+43,79,19+9*swing,38,40);
    profile.bezierCurveTo(-16,73,-93,88,-151,51);
    profile.bezierCurveTo(-173,37,-183,24,-183,4);
    profile.closePath();
    path(g,profile,belly,ink,2.3);
    g.save();g.clip(profile);

    // Reflected sky, the warm waterline and the long pleats along the throat.
    path(g,'M-185 -1 Q-130 -41 -78 -20 T26 -14 Q76 -24 132 5 L76 62 -124 88Z','#224e751d');
    glow(g,-135,-44,103,'#d3f9ed7d');
    path(g,'M-177 -23 Q-145 -88 -57 -78 Q-123 -78 -177 -23 M-128 -60 Q-90 -81 -40 -69 Q-73 -72 -128 -60','#e8fffbab');
    path(g,'M-40 -76 C49 -61 64 -8 119 -25 Q91 -14 80 -17 L37 -43 Q-10 -72 -40 -76','#c1e9e031');
    path(g,'M-187 4 Q-161 23 -122 10 C-108 28 -44 39 38 16 Q104 4 160 -4 L94 67 L-179 94 Z',
       gradient(g,-90,10,-74,84,[[0,'#fff9e6'],[.33,'#ffeed7'],[.66,'#f0d7bf'],[1,'#a9b4be']]));
    path(g,throat,'#fff6e367');
    for(let i=0;i<7;i++){
      const fold=new Path2D();
      fold.moveTo(-176+9.1*i,11+3.5*sin(i*.53));
      fold.bezierCurveTo(-138+10*i,60-i*4,-78+13*i,79-i*6,9+13*i,48-i*7);
      path(g,fold,null,'#856c5b70',1.23);
    }
    for(const s of spots){
      if(s.x < -90 && s.y > -40)continue;
      ellipse(g,s.x,s.y,s.r*1.32,s.r*.68,s.gold?'#ffe1a0a8':'#e0f5f2b0',.19);
    }
    for(const [a,b,r] of [[-44,-43,6.8],[-14,-19,3.8],[10,-40,3.7],[53,-19,5.5],[78,-7,2.5]]){
      sparkle(g,a,b,r*(.91+.1*sin(phase+a)),'#fff1c4',.18);
    }
    g.drawImage(paper,-196,-97,395,200);
    g.restore();
    path(g,profile,null,'#22475cbf',1.45);
    // A curved jaw, a blink, a pinpoint reflection and a wash of pink.
    path(g,'M-183 4 C-162 15 -143 16 -121 7 M-125 5 Q-120 5 -117 10',null,'#173347',2.7);
    ellipse(g,-150,18,14,1.2,'#fffdf0',.09);
    ellipse(g,-161,-8,2.6,1.65,'#315872',-.38);
    ellipse(g,-84,9,13.8,5.15,'#f4ad9caa',.1);
    for(let i=0;i<3;i++)path(g,'M'+(-89+4*i)+' 6 l-2 4',null,'#9b594b8c',1.05);
    g.save();g.translate(-96,-8);g.scale(1,Math.max(.08,1-blink));
    ellipse(g,0,0,8.5,9,'#152f3a');ellipse(g,0,1.1,6.7,6.6,'#14243a');
    ellipse(g,2,4,4.1,1.7,'#608097',-.42);
    ellipse(g,-2.6,-3.3,2.6,2.5,'#fffbea');ellipse(g,3.3,.4,1.1,1.1,'#fff');
    g.restore();
    path(g,'M-103 -23 Q-98 -27 -92 -25',null,'#24465e',1.9);

    // The leading edge of the near fin rolls towards the viewer at the crest.
    g.save();g.translate(-48,23);g.rotate(.28+.35*sin(phase-.92)+.13*lift);
    g.scale(1,.93+.17*roll);
    path(g,flipper,gradient(g,0,-5,0,47,[[0,'#73b6ca'],[.55,'#488ba9'],[1,'#24526f']]),'#224b66',1.7);
    path(g,'M0 9 Q39 61 104 29 C90 44 36 60 0 9','#fae6c4');
    path(g,'M4 1 Q14 -1 31 7 M62 32 Q74 34 85 31',null,'#c2e8e5',1.7);
    for(let j=0;j<7;j++)ellipse(g,20+j*8,11+j*2+sin(j*4)*3,1.2,.95,'#f7eacf');
    g.restore();
    g.restore();
  }


  // Watercolour washes and broken brush strokes in a 240 × 182 vignette.
  const lagoon=document.createElement('canvas');
  lagoon.width=face.width;lagoon.height=face.height;
  const sea=lagoon.getContext('2d');
  if (!sea) return;
  sea.scale(2,2);
  sea.lineCap='round';sea.lineJoin='round';
  const sun=gradient(sea,159,22,159,118,[[0,'#f0a26b'],[.62,'#ffd797'],[1,'#fff2cd']]);
  ellipse(sea,159,72,47,47,sun);
  sea.save();sea.globalAlpha=.54;
  sea.beginPath();sea.arc(159,72,47,0,TAU);sea.clip();
  sea.drawImage(paper,95,15,137,120);
  for(let k=0;k<35;k++){
    const x=107+random()*97,y=31+random()*78;
    ellipse(sea,x,y,2+random()*24,.22+random()*.87,'#faf5e692');
  }
  sea.restore();
  path(sea,'M36 59 Q48 57 53 63 Q58 55 67 53 M77 37 Q85 35 89 40 Q94 34 100 34 M22 80 Q28 79 32 82 Q34 77 41 76',null,'#536875',1.55);
  path(sea,'M180 110 Q209 105 226 108 M203 100 L230 99 M24 123 L61 122 M38 117 L48 117',null,'#5682979c',1.4);
  path(sea,'M8 142 Q29 137 58 137 Q40 134 21 136 Q87 122 149 129 L219 128 L205 135 L236 137 L199 143 L213 145 L158 150 L172 155 L74 157 L95 152 L52 152 L66 146 Z',
    gradient(sea,109,125,110,158,[[0,'#a3d9d6'],[.6,'#7cafc2a3'],[1,'#8bb8bf33']]));
  for(let k=0;k<87;k++) {
    const y=126+random()*36;
    const x=118+(random()-.5)*(192-Math.abs(y-138)*3.8);
    ellipse(sea,x,y,1+random()*16,.17+random()*.85,
      ['#46829579','#fbf5dfbf','#faf5e6','#7fb5c6b0','#eab870b0'][k%5],random()*.06-.03);
  }
  path(sea,'M20 142 Q51 137 71 140 M166 147 Q181 148 207 143 M78 155 Q112 154 146 156 M91 144 Q111 141 121 143',null,'#39788e',1.35);
  path(sea,'M133 135 h38 m-32 4 h35 m-20 4 h25 M64 145 h24',null,'#fff7dd',1.9);
  ellipse(sea,110,138,59,3.8,'#30638340');
  function miniature(show=true,t=0,amplitude=0) {
    card.setTransform(2,0,0,2,0,0);
    card.clearRect(0,0,240,182);
    card.drawImage(lagoon,0,0,240,182);
    const u=t*TAU;
    const y=96-amplitude*(7-4*cos(u));
    if(show) {
      whale(card,112,y,184,.075+.14*amplitude*sin(u),-.65+u,0,amplitude*range(t,.45,.48)*(1-range(t,.48,.55)));
      // A short, twin jet from the blowhole.
      const h=amplitude*10;
      card.save();card.translate(90,y-36);
      card.rotate(.12*amplitude*sin(u));
      card.scale(1+.13*amplitude,1+h/35);
      path(card,'M0 3 C-2 -6 -15 -7 -19 -17 Q-20 -22 -15 -21 C-7 -20 -1 -10 0 3 M2 -3 C2 -17 -5 -32 2 -33 Q12 -33 2 -3 M5 -3 C10 -24 25 -24 21 -17 C18 -12 11 -13 5 -3','#66abc2','#397593',.7);
      ellipse(card,23,-27,1.9,3,'#599fb7',.67);
      ellipse(card,-11,-28,1.45,1.8,'#68b4c5',-.88);
      card.restore();
    }
    sparkle(card,39,95,6+2*amplitude,'#d89d39',-.14);
    sparkle(card,204,51,7-2*amplitude,'#fff5d1',.22);
    sparkle(card,212,42,4+amplitude,'#d69641',.22);
    sparkle(card,141,142,4+amplitude,'#fffbea',-.18);
  }

  // A ring at the waterline with independently moving droplets.
  const spray=Array.from({length:43},(_,i)=>({
    vx:(i%2?-1:1)*(.2+random()*.85), vy:random()*.89+.22,
    delay:random()*.16, size:random()**2*2.6+1,shade:i%4
  }));
  function splash(g,x,y,unit,t,front) {
    if(t<=0 || t>=1)return;
    g.save();g.translate(x,y);g.scale(unit,unit);g.lineCap='round';
    const strength=range(t,0,.1)*(1-range(t,.53,1));
    if(!front){
      const radius=29+90*Math.pow(t,.59);
      g.globalAlpha=strength;
      ellipse(g,0,0,radius,8+sin(t*PI)*6,'#467e9469');
      glow(g,0,0,72,'#fffbcbcc');
      for(let j=0;j<3;j++) {
        if(t<.08*j)continue;
        const rx=radius*(1-.19*j);
        g.beginPath();g.ellipse(0,0,rx,rx*.128,0,PI*.05,PI*1.98);
        g.strokeStyle=j===0?'#fff5dbed':'#f8fffbaf';g.lineWidth=2-j*.38;g.stroke();
      }
    }else{
      g.globalAlpha=strength;
      const arc=sin(t*PI);
      g.save();g.scale(.43+t*.77,.16+arc*.85);
      path(g,'M-104 2 Q-83 1 -92 -10 Q-80 -4 -68 -7 Q-51 -10 -60 -25 Q-42 -6 -27 -5 Q-18 -4 1 -12 Q10 -5 25 -6 Q47 -10 62 -35 Q57 -10 76 -8 Q85 -5 91 -11 Q90 -4 109 0 Q26 19 -104 2',
        gradient(g,0,-29,0,11,[[0,'#f8fff7'],[.69,'#b0e1e7dc'],[1,'#4896b9a1']]),'#fffcef',1.45);
      path(g,'M-61 -2 Q-9 17 51 1 M69 1 L84 -1 M-82 -2 L-71 -1',null,'#fffef1',2.4);
      g.restore();
    }
    for(let i=front?0:1;i<spray.length;i+=2){
      const d=spray[i];
      const p=(t-d.delay)*1.29;
      if(p<=0||p>=1)continue;
      const px=d.vx*(12+113*p),py=-d.vy*285*p*(1-p);
      const alpha=(1-range(p,.51,1))*strength;
      g.globalAlpha=alpha;
      const c=['#fffbe6','#94d9ea','#fffde9','#7bbbcf'][d.shade];
      if(i%7===0)sparkle(g,px,py,6*alpha,c,p);
      else ellipse(g,px,py,d.size*.68,d.size*(1+1.15*Math.abs(1-p*2)),c,Math.atan2(d.vx*.45,d.vy*(1-2*p)));
    }
    g.restore();
  }

  // Pick a visible water photograph when possible. The rail and its wraparound
  // copies continue moving underneath, so the launch follows the chosen print.
  function launchFrom(rect) {
    let chosen=null,score=Infinity;
    for(const print of strip.querySelectorAll('.album-frame')){
      const photo=print.querySelector('img');
      const box=photo.getBoundingClientRect();
      if(box.right<.3*rect.width||box.left>.94*rect.width||!box.width)continue;
      const index=Number(print.dataset.index);
      const water=index===0||index===11;
      const point=index===0 ? .774 : index===11 ? .749 : .54;
      const x=box.left+box.width*point-rect.left;
      if(x<.32*rect.width||x>.925*rect.width)continue;
      const rank=Math.abs(.694-x/rect.width)-(water ? .275 : 0);
      if(rank<score){
        score=rank;
        chosen={photo,point,y:index===0 ? .63 : index===11 ? .534 : .55,x};
      }
    }
    const box=strip.getBoundingClientRect();
    if(!chosen)return {x:rect.width*.71,y:box.top-rect.top+box.height*.55};
    const image=chosen.photo.getBoundingClientRect();
    chosen.y=image.top-rect.top+image.height*chosen.y;
    return chosen;
  }

  const glitter=Array.from({length:181},(_,i)=>({
    at:random(), radius:1.9+random()**2*5.7,offset:random()-.5,
    drift:(random()-.5)*.38, spin:random()*PI, tone:i%4
  }));
  const duration=3840;
  // Nearer at the crest, then banking away into the little painted sea.
  function pose(scene,t) {
    const {start,end,width,crest}=scene;
    const u=clamp((t-.075)/.795);
    const grow=range(u,0,.16);
    const near=Math.pow(sin(PI*u),1.35);
    const size=mix(near*width, end.size,range(u,.58,.97))+width*.156*grow*(1-near)*(1-range(u,.64,.9));
    const lead=scene.w<760 ? Math.max(start.x,scene.w*.82) : start.x-width*.08;
    const x=bezier(start.x,lead,end.x+width*.44,end.x,u);
    const y=u<.5 ? bezier(start.y+18,start.y-(start.y-crest)*.54,crest+19,crest,u*2)
      : bezier(crest,crest-19,end.y-12,end.y,u*2-1);
    const angle=1.04*(1-range(u,.08,.48))-.23*range(u,.46,.7)+.305*range(u,.66,1);
    return {x,y,u,w:size,angle,phase:-.65+(u-1)*TAU*2.52,lift:near>0 ? sin(u*PI)*.77 : 0};
  }
  function tip(scene,t) {
    const p=pose(scene,t);
    const {tx,ty}=tailPivot(sin(p.phase),p.lift);
    const tailX=p.w*tx/400,tailY=p.w*ty/400;
    return {x:p.x+tailX*cos(p.angle)-tailY*sin(p.angle),
      y:p.y+tailX*sin(p.angle)+tailY*cos(p.angle)};
  }
  function wake(g,scene,t,front) {
    const spread=scene.width;
    if(!front && t>.16) {
      // Two broken filaments follow the actual flukes along the arc.
      g.save();g.lineCap='round';
      for(let j=0;j<2;j++){
        let previous=tip(scene,t);
        for(let k=1;k<=23;k++){
          const age=k/23,when=t-.228*age;
          if(when<.12)break;
          const point=tip(scene,when);
          point.x+=spread*.087*age;
          point.y+=age*spread*(j ? .128 : .066)+sin(age*4+t*14)*age*spread*.04;
          const alpha=(1-age)*range(t,.15,.35)*(1-range(t,.7,.95));
          g.globalAlpha=alpha;
          g.beginPath();g.moveTo(previous.x,previous.y);g.lineTo(point.x,point.y);
          g.strokeStyle=j?'#77b1bd88':'#dfa44d94';g.lineWidth=2.3*(1-age)+.45;g.stroke();
          g.lineWidth=(1-age)*1.35;g.strokeStyle='#fffcec';g.stroke();
          previous=point;
        }
      }
      g.restore();
    }
    for(let i=front?0:1;i<glitter.length;i+=2){
      const fleck=glitter[i];
      const birth=.095+fleck.at*.712;
      const age=(t-birth)/.266;
      if(age<0||age>1)continue;
      const p=tip(scene,birth);
      const alpha=sin(PI*age)**.68;
      const x=p.x+spread*age*(.084+fleck.drift*.44);
      const y=p.y+(fleck.offset*(.081+age*.24)+.14*age*age)*spread;
      const size=fleck.radius*clamp(spread/325,.65,1.3);
      g.save();g.globalAlpha=alpha;
      const shade=['#dba142','#fffef5','#499bb9','#f0b176'][fleck.tone];
      if(i%4===0){
        glow(g,x,y,size*2.1,'#fff9d1bc');
        sparkle(g,x,y,size*1.3,shade,fleck.spin+age*.62);
      }else{
        ellipse(g,x,y,size*.44,size*.44,shade);
        ellipse(g,x-.45,y-.56,size*.22,size*.23,'white');
      }
      g.restore();
    }
  }


  let run=null,frame=0,peek=0,delay=0;
  let visited=false,stillGreeting=false;
  const sessionKey='jw-whale-visited';
  try { visited=sessionStorage.getItem(sessionKey)==='1' } catch {}
  function setLabel() {
    if(reduce.matches){
      label.textContent='眨眨眼';
      trigger.setAttribute('aria-label','让小鲸鱼眨眨眼');
      return;
    }
    label.textContent=run?'游回来':visited?'再游一圈':'游一圈';
    trigger.setAttribute('aria-label',run?'让鲸鱼游回来，停止动画':'看鲸鱼跃出相册，'+label.textContent);
  }
  function finish(){
    if(!run)return;
    cancelAnimationFrame(frame);
    run.layer.remove();
    run.layer.width=run.layer.height=1;
    run=null;
    miniature();
    setLabel();
  }
  function stopPeek(){
    cancelAnimationFrame(peek);peek=0;
    if(!run) miniature();
  }
  // The small drawing rests between gestures. No continuous animation loop.
  function greet(){
    if(run || peek || reduce.matches || document.hidden)return;
    const begin=performance.now();
    function bob(now){
      const t=clamp((now-begin)/1320);
      miniature(true,t,sin(PI*t)**2);
      if(t<1)peek=requestAnimationFrame(bob);
      else stopPeek();
    }
    peek=requestAnimationFrame(bob);
  }
  function blocked(){
    return document.hidden || !!document.querySelector('dialog[open], .site-nav.is-open, #album-viewport.is-dragging');
  }
  function render(now){
    const scene=run;
    if(!scene)return;
    const t=clamp((now-scene.begin)/duration);
    if(blocked() || t>=1){finish();return}
    const {g,start,end,width}=scene;
    if(start.photo && t<.3){
      const box=start.photo.getBoundingClientRect();
      start.x=box.left+box.width*start.point-scene.left;
    }
    const at=pose(scene,t);
    const water=clamp(width/370,.55,1.25);
    const arrival=(t-.754)/.246;
    const launch=(t-.015)/.31;
    g.clearRect(0,0,scene.w,scene.h);
    splash(g,start.x,start.y,water,launch,false);
    splash(g,end.x,end.surface,end.size/212,arrival,false);
    wake(g,scene,t,false);
    if(at.w>1){
      g.save();
      if(t<.23){
        g.beginPath();g.rect(0,0,scene.w,start.y+4+range(t,.16,.23)*80);g.clip();
      }
      const distance=sin(at.u*PI);
      if(distance>0){
        g.save();
        g.globalAlpha=.35*distance;
        glow(g,at.x,at.y,at.w*.62,'#fffde4');
        g.restore();
      }
      whale(g,at.x,at.y,at.w,at.angle,at.phase,
        at.lift,range(t,.646,.661)*(1-range(t,.661,.686)));
      g.restore();
    }
    wake(g,scene,t,true);
    splash(g,start.x,start.y,water,launch,true);
    splash(g,end.x,end.surface,end.size/212,arrival,true);
    frame=requestAnimationFrame(render);
  }
  function swim(manual){
    clearTimeout(delay);
    if(run){finish();return}
    if(blocked())return;
    if(reduce.matches){
      // Motion-sensitive visitors can still choose a still illustration.
      stillGreeting=true;
      miniature(true,.485,1);
      delay=setTimeout(()=>{stillGreeting=false;miniature()},1100);
      return;
    }
    const rect=cover.getBoundingClientRect(), cove=face.getBoundingClientRect();
    const start=launchFrom(rect);
    const cropped=rect.top+start.y>innerHeight+30;
    if(!cove.width || !strip.clientWidth || cove.bottom<0 ||
       (!manual && (scrollY>10 || location.hash || cropped))) {
      if(manual)greet();
      return;
    }
    // On short landscape screens, take off from the visible edge of the print.
    if(cropped){
      const visible=innerHeight-rect.top;
      if(visible < strip.getBoundingClientRect().top-rect.top+22){greet();return}
      start.y=visible-16;
    }
    const layer=document.createElement('canvas');
    layer.className='whale-sky';
    layer.setAttribute('aria-hidden','true');
    const g=layer.getContext('2d');
    if(!g)return;
    const w=rect.width,h=rect.height;
    // Bound the surface on HiDPI and wide displays. It is released after landing.
    const dpr=clamp(Math.min(devicePixelRatio||1,Math.sqrt(2950000/(w*h))),.75,2);
    layer.width=Math.ceil(w*dpr);layer.height=Math.ceil(h*dpr);
    g.scale(dpr,dpr);
    const scale=cove.width/240;
    const end={x:cove.left-rect.left+112*scale,y:cove.top-rect.top+96*scale,
      size:184*scale,surface:cove.top-rect.top+138*scale};
    const width=clamp(Math.min(w*.59,Math.max(273,w*.34),innerHeight*.71),158,495);
    const crest=end.y+Math.min(w<760?49:88,width*.207);
    cancelAnimationFrame(peek);peek=0;
    miniature(false);
    cover.append(layer);
    run={layer,g,start,end,crest,width,begin:performance.now(),left:rect.left,w,h};
    visited=true;
    try {sessionStorage.setItem(sessionKey,'1')} catch {}
    setLabel();
    frame=requestAnimationFrame(render);
  }
  function cancel(){
    clearTimeout(delay);
    if(run)finish();
    if(peek)stopPeek();
    if(stillGreeting){stillGreeting=false;miniature()}
  }
  trigger.hidden=false;
  miniature();setLabel();
  trigger.addEventListener('click',()=>swim(true));
  trigger.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')greet()});
  trigger.addEventListener('focus',()=>{if(trigger.matches(':focus-visible'))greet()});
  document.addEventListener('keydown',e=>{if(e.key==='Escape')cancel()});
  document.addEventListener('pointerdown',e=>{if(!trigger.contains(e.target))cancel()},{passive:true,capture:true});
  document.addEventListener('toggle',e=>{if(e.target instanceof Element && e.target.matches('dialog[open]'))cancel()},true);
  document.addEventListener('visibilitychange',cancel);
  window.addEventListener('pagehide',cancel);
  window.addEventListener('resize',()=>{
    if(run && (Math.abs(run.w-cover.clientWidth)>2 || Math.abs(run.h-cover.clientHeight)>2))cancel();
  },{passive:true});
  window.addEventListener('scroll',()=>{if(scrollY>32)cancel()},{passive:true});
  reduce.addEventListener('change',()=>{cancel();miniature();setLabel()});
  if(!visited && !reduce.matches && !location.hash && !document.hidden){
    delay=setTimeout(()=>swim(false),1530);
  }
})();
