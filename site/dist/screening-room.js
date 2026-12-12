(() => {
  const room = document.getElementById('screening-room');
  if (!room) return;
  const get = id => room.querySelector('#' + id);
  const photos = new Map(
    [...get('room-stills').content.querySelectorAll('img')].map(image => [image.dataset.still, image])
  );
    const deck=[
['暖场签','先给今天热个场','把那首一响前奏就会跟着哼的歌翻出来。趁水还没烧开，完整听完它。','fa742bbb6bf'],
['散花签','为一件小事鼓掌','纸屑落下来只要几秒。给刚刚做完的那件小事也留几秒，哪怕只是收好了桌面。','125a036eaaa'],
['看台签','把好消息递给邻座','想起一个人，就给对方发一首歌。可以只写一句，“这句唱出来的时候我想到了你。”','db94977a9c4'],
['蓝调签','今晚可以慢半拍','把下一首歌留给自己。摘下另一边耳机，听听窗外有没有也在打拍子的声音。','1074c7fec32'],
['聚光签','留一束光给自己','找个安静的位置坐一会儿。今天做过的事情里，挑一件你还挺满意的，记下来。','b8be3deafc8'],
['和声签','给生活添一小段和声','给那条想回又一直搁着的消息补一句问候。哪怕只有一句，也算两个人的合唱。','0447ec68079'],
['重逢签','把旧歌再翻一面','打开很久没听的那张专辑。挑一首当年总跳过的歌，也许这次会听见新的东西。','814b0063289']
];
const quizzes=[
['我从台下喊出来，本来已经谢过幕的人，又为我走回光里。我是哪一句？',['安可','试音','换场'],'安可','它常常出现在一场演出的最后。','“安可”是听众邀请表演者返场的呼声。'],
['我不会唱歌，却能让全场在同一秒拍起手。我藏在每一下“咚、嗒”里。',['歌词','节拍','和弦'],'节拍','数“一、二、三、四”的时候，你在找我。','节拍给音乐划出了可以一起跟随的时间。'],
['我是论文留在网上的一串门牌号。期刊换了网页地址，通过我仍能找到它。',['页码','文件名','DOI'],'DOI','名字里有“数字对象标识符”。','DOI 是数字对象标识符，可用来查找论文的当前页面。'],
['演出结束后，我留在相册里。一点开，当晚的声音又从手机扬声器跑出来。',['现场录像','纸质门票','合影'],'现场录像','要同时保存光和声音。','现场录像把当时的画面和声音都收了进去。'],
['我的左右各放一盘，谁重就向谁倾。天上的一座星座，借走了我的名字。',['唱盘','天秤','罗盘'],'天秤','找找放映室的名字。','天秤的两端可以用来比较重量。'],
['我贴在舞台地板上，写的是今晚的先后。观众散场后，有人还想把我收藏。',['布景图','门票','歌单'],'歌单','乐手可以低头看我，接着唱下一首。','现场歌单写着预定的演出曲目和顺序。']
];
  function makeDeck(size) {
    let remaining = [];
    let previous = -1;
    return () => {
      if (!remaining.length) {
        remaining = Array.from({length:size}, (_, i) => i);
        for (let i = size - 1; i > 0; i--) {
          const pick = Math.floor(Math.random() * (i + 1));
          [remaining[i], remaining[pick]] = [remaining[pick], remaining[i]];
        }
        if (remaining[size - 1] === previous && size > 1) {
          [remaining[0], remaining[size - 1]] = [remaining[size - 1], remaining[0]];
        }
      }
      previous = remaining.pop();
      return {index:previous, position:size - remaining.length};
    };
  }

  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const perfs = room.querySelectorAll('.perfs');
  const canPlay = () => !calm.matches && !document.hidden && !!Element.prototype.animate;
  let strip;
  function cut() {
    if (strip) strip.remove();
    strip = null;
    perfs.forEach(track => track.getAnimations?.().filter(a=>a.id==='perforation').forEach(a=>a.cancel()));
  }
  // The real still, its image viewer and the keyboard focus stay in place.
  function advance(still,src) {
    cut();
    const old = still.currentSrc || still.src;
    const run = canPlay() && old && still.naturalWidth;
    still.src = src;
    if (!run) return;
    const screen = still.parentElement;
    const aperture = strip = document.createElement('div');
    aperture.className = 'room-aperture';
    aperture.setAttribute('aria-hidden','true');
    const reel = document.createElement('div');
    reel.className = 'film-slide';
    reel.style.setProperty('--old-print','url('+JSON.stringify(old)+')');
    reel.style.setProperty('--next-print','url('+JSON.stringify(still.src)+')');
    aperture.append(reel);
    screen.append(aperture);
    const fit = () => Object.assign(aperture.style, {
      left:still.offsetLeft+'px', top:still.offsetTop+'px',width:still.offsetWidth+'px',height:still.offsetHeight+'px'
    });
    fit();
    const play = () => {
      if (strip!==aperture) return;
      if (!canPlay()) { cut(); return; }
      fit();
      const timing = {duration:745,easing:'cubic-bezier(.52,.02,.13,1)'};
      const anim = reel.animate([
        {transform:'translateY(0)'},
        {transform:'translateY(-34%)',offset:.36},
        {transform:'translateY(-52%)',offset:.88},
        {transform:'translateY(-51%)'}
      ],timing);
      perfs.forEach(track => {
        const a=track.animate([{backgroundPositionX:'0px'},{backgroundPositionX:'-144px'}],timing);
        a.id='perforation';
      });
      anim.onfinish=anim.oncancel=()=>{if(strip===aperture)cut()};
    };
    if(still.decode)still.decode().then(play,()=>{if(strip===aperture)cut()});
    else play();
  }
  calm.addEventListener('change',cut);
  document.addEventListener('visibilitychange',cut);
  window.addEventListener('resize',cut,{passive:true});
  function answerMark(button, right) {
    if(!canPlay()) return;
    const stamp=right ? [
      {scale:'1.04',rotate:'-2deg'},{scale:'.88',rotate:'.8deg',offset:.22},
      {scale:'1.06',rotate:'-.6deg',offset:.51},{scale:'1',rotate:'0deg'}
    ] : [{translate:'0px'},{translate:'-4px'},{translate:'4px'},{translate:'-2px'},{translate:'0px'}];
    button.animate(stamp,{duration:right?470:285,easing:'ease-out'});
    if(right)get('feedback').animate([
      {clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0 0% 0 0)'}
    ],{duration:480,easing:'ease-out'});
  }


  const nextCard = makeDeck(deck.length);
  get('draw-card').addEventListener('click', () => {
    const [tag, title, text, photoId] = deck[nextCard().index];
    const photo = photos.get(photoId);
    const still = get('still');
    advance(still,photo.getAttribute('src'));
    still.alt = photo.alt;
    get('credit').textContent = photo.dataset.credit;
    get('label').textContent = tag;
    get('wish').textContent = text;
    get('draw-label').textContent = '再抽一张';
    get('live-card').textContent = [tag, title, text].join('。');
    const heading = get('card-title');
    heading.textContent = title;
    heading.classList.remove('pulse');
    void heading.offsetWidth;
    heading.classList.add('pulse');
  });
  const nextQuiz = makeDeck(quizzes.length);
  let current;
  function showQuestion() {
    const {index, position} = nextQuiz();
    current = quizzes[index];
    const [question, options, answer, , explanation] = current;
    get('q-count').textContent = '本轮第 ' + position + ' / ' + quizzes.length + ' 题';
    get('question').textContent = question;
    get('feedback').textContent = '';
    get('hint').textContent = '';
    get('hint-btn').setAttribute('aria-expanded','false');
    get('hint-btn').textContent = '看提示';
    const choices = get('choices');
    choices.replaceChildren();
    for (const option of options) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = option;
      button.addEventListener('click', () => {
        answerMark(button,option===answer);
        if (option === answer) {
          button.classList.add('hit');
          for (const candidate of choices.children) candidate.disabled = true;
          get('feedback').textContent = '猜中了。' + explanation;
        } else {
          button.classList.add('miss');
          button.disabled = true;
          get('feedback').textContent = '再想想。换一个答案试试，也可以翻开提示。';
        }
      });
      choices.append(button);
      if (canPlay() && position && choices.dataset.started) {
        button.animate([{opacity:.42,translate:'0 9px'},{opacity:1,translate:'0 0'}],
          {duration:330,delay:54*(choices.childElementCount-1),fill:'backwards',easing:'ease-out'});
      }
    }
    choices.dataset.started='yes';
  }
  get('hint-btn').addEventListener('click', () => {
    const button = get('hint-btn');
    const reveal = button.getAttribute('aria-expanded') === 'false';
    button.setAttribute('aria-expanded', String(reveal));
    button.textContent = reveal ? '收起提示' : '看提示';
    get('hint').textContent = reveal ? current[3] : '';
  });
  get('next-q').addEventListener('click', showQuestion);
  showQuestion();
})();
