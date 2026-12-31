// Content is visible at rest. Effects are temporary overlays and never gate access.
(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const all = s => [...document.querySelectorAll(s)];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const desktop = matchMedia('(min-width: 981px) and (min-height: 720px) and (prefers-reduced-motion: no-preference)');
  const ease = 'cubic-bezier(.22,1,.36,1)';
  const limit = v => Math.max(0,Math.min(v,1));
  const running = new Set();
  const active = new WeakMap();
  function play(el, name, frames, duration, delay=0, easing=ease) {
    if (!el || reduced.matches || !el.animate) return;
    active.get(el)?.cancel();
    const effect = el.animate(frames,{id:name,duration,delay,easing,fill:'backwards'});
    running.add(effect);
    active.set(el,effect);
    effect.finished.then(cleanup,cleanup);
    function cleanup() {
      running.delete(effect);
      if (active.get(el)===effect) active.delete(el);
    }
    return effect;
  }
  function enter(el, distance, duration, delay=0, scale=1) {
    play(el,'entrance',[
      {opacity:.28, transform:'translate3d(0,'+distance+'px,0) scale('+scale+')'},
      {opacity:1, transform:'none'}
    ],duration,delay);
  }
  const home = document.documentElement.dataset.page==='home';
  const header = $('.site-header'), progress = $('#scroll-progress'), glass = $('.glass-depth');
  const hero = $('.hero'), paper = $('.hero-copy'), depth = $('.model-depth'), cta = $('.try-link');
  const deck = $('.device-deck'), stage = $('.device-stage'), glow = $('.stage-light');
  const chapters = home ? all('main>section') : [];
  const nav = all('#nav-links a');
  const sections = {overview:null, paper:'paper', devices:'devices', xlsx:'xlsx', input:'xlsx',
    materials:'materials',features:'materials',connect:'connect'};
  const marks = new Map(nav.map(link=>[link.hash.slice(1)||link.dataset.page,link]));
  const positions = new Map();
  const pending = new Set();
  const reactions = new Map();
  const living = new Set();
  let dirty=true, scheduled=false, maxScroll=1, navH=0, viewport=0, heroH=1, current=null;
  let stageTop=0, travel=0, setDevice, autoIndex=-1, manual=null, lastY=NaN;
  const observer = typeof IntersectionObserver==='function' ?
    new IntersectionObserver(()=>requestTick(),{threshold:0,rootMargin:'32px 0px'}) : null;
  function watch(el,callback) {
    if (!el) return;
    pending.add(el);
    observer?.observe(el);
    reactions.set(el,callback);
  }
  function requestTick(measure=false) {
    if (measure===true) dirty=true;
    if (!scheduled) { scheduled=true; requestAnimationFrame(tick) }
  }
  function measure(y) {
    dirty=false;
    navH=header.offsetHeight;
    viewport=innerHeight;
    // The FAQ's temporary transforms can extend scrollHeight beyond the layout.
    maxScroll=Math.max(1,document.body.offsetHeight-viewport);
    positions.clear();
    const items=new Set([...pending,...living,...chapters]);
    for (const el of items) {
      const r=el.getBoundingClientRect();
      if (r.width && r.height) positions.set(el,{top:r.top+y, bottom:r.bottom+y});
    }
    if (home) {
      heroH=hero.offsetHeight;
      stageTop=positions.get($('#devices')).top-navH;
      travel=desktop.matches ? Math.max(0,$('#devices').offsetHeight-stage.offsetHeight) : 0;
    }
  }
  function reveal(y) {
    const bottom=y+viewport;
    for (const el of pending) {
      const p=positions.get(el);
      if (!p || p.top>bottom+32) continue;
      pending.delete(el);
      observer?.unobserve(el);
      const visible=p.bottom>y+navH;
      if (visible && !reduced.matches) reactions.get(el)?.();
      reactions.delete(el);
    }
    for (const el of living) {
      const p=positions.get(el);
      el.classList.toggle('in-view',!!(p && p.top<bottom && p.bottom>y+navH && !reduced.matches));
    }
  }
  function updateChapter(y) {
    if (!home) return;
    const line = y+Math.min(viewport*.42,400);
    let id='overview';
    for (const el of chapters) {
      if (positions.get(el).top>line) break;
      id=el.id || 'privacy';
    }
    const next=marks.get(id==='privacy'?'privacy':sections[id]);
    if (next===current) return;
    current?.removeAttribute('aria-current');
    next?.setAttribute('aria-current','location');
    current=next;
  }
  // Native scrolling owns the range. A tab click picks a new point on that
  // range without moving the document or starting a competing scroll animation.
  function selectDevice(index) {
    if (travel>0 && !reduced.matches) {
      manual={index,at:limit((scrollY-stageTop)/travel)};
      autoIndex=index;
    }
    setDevice(index,true);
  }
  function updateStage(y) {
    if (!travel || !setDevice) return;
    const p=limit((y-stageTop)/travel);
    if (y<stageTop-viewport*.8 || y>stageTop+travel+viewport*.8) manual=null;
    let index=p*4;
    // An end tab has no further step in its outward direction. Resume the
    // normal sequence at the next detent instead of leaving a dead interval.
    if (manual && ((manual.index===4 && p-manual.at>.125) ||
                   (manual.index===0 && manual.at-p>.125))) manual=null;
    if (manual) {
      const {at,index:chosen}=manual;
      // The active step persists until the next deliberate scroll interval.
      if (Math.abs(p-at)<.002) index=chosen;
      else if (p>at) index=chosen+(4-chosen)*(p-at)/(1-at);
      else index=chosen*p/at;
      if ((p===0 && at>0) || (p===1 && at<1)) manual=null;
    }
    const target=Math.round(index);
    if (target!==autoIndex) {
      const moving=autoIndex!==-1 && Math.abs(y-lastY)<viewport*.82;
      autoIndex=target;
      setDevice(target,moving);
    }
    if (y<stageTop-viewport || y>stageTop+travel+viewport) return;
    const arc=Math.sin(p*Math.PI);
    const focus=1-Math.abs(index-target)*2;
    glow.style.transform='translate3d('+((p-.5)*44)+'%,'+(-arc*12)+'%,0) scale('+(1+arc*.18)+')';
    deck.style.transform='translate3d(0,'+((.5-p)*13)+'px,0) scale('+(0.966+focus*.034)+')';
  }
  function tick() {
    scheduled=false;
    const y=Math.max(0,scrollY);
    if (dirty) measure(y);
    progress.style.transform='scaleX('+limit(y/maxScroll)+')';
    glass.style.opacity=limit(y/96);
    updateChapter(y);
    reveal(y);
    if (home && !reduced.matches) {
      if (y<heroH+50 || lastY<heroH+50 || !Number.isFinite(lastY)) {
        const p=limit(y/heroH);
        const amount=Math.min(viewport*.09,78);
        paper.style.transform='translate3d(0,'+(p*amount*.4)+'px,0)';
        cta.style.transform=paper.style.transform;
        depth.style.transform='translate3d(0,'+(p*amount)+'px,0) scale('+(1-p*.045)+')';
      }
      updateStage(y);
    }
    lastY=y;
  }
  let wasReduced=reduced.matches;
  function modeChanged(){
    if (home && wasReduced!==reduced.matches) {
      wasReduced=reduced.matches;
      // The pinned device chapter above the exhibit changes height when motion is toggled.
      const exhibit=$('#materials'), before=positions.get(exhibit);
      if (before && before.top<lastY+viewport && before.bottom>lastY+navH) {
        const shift=exhibit.getBoundingClientRect().top-(before.top-lastY);
        if (Math.abs(shift)>1) scrollBy({top:shift,behavior:'instant'});
      }
    }
    for (const effect of running) effect.cancel();
    manual=null;
    autoIndex=-1;
    lastY=NaN;
    if (home) for (const el of [paper,cta,depth,deck,glow]) el.style.transform='';
    requestTick(true);
  }
  // Solve the damped spring in real seconds. Cancellation leaves the last painted pose intact.
  function spring(from, target, speed, paint, finish) {
    if (reduced.matches || (from===target && !speed)) {
      paint(target);
      finish();
      return;
    }
    const damping=14, frequency=12;
    const a=from-target, b=(speed+damping*a)/frequency;
    const start=performance.now();
    let frame=requestAnimationFrame(step);
    function step(now) {
      const t=Math.max(0,now-start)/1000;
      const decay=Math.exp(-damping*t);
      if (reduced.matches || decay*Math.hypot(a,b)<.004) {
        paint(target);
        finish();
        return;
      }
      paint(target+decay*(a*Math.cos(frequency*t)+b*Math.sin(frequency*t)));
      frame=requestAnimationFrame(step);
    }
    return ()=>cancelAnimationFrame(frame);
  }
  const motion={play,enter,reduced,ease,watch,selectDevice,spring,
    onStage(callback){setDevice=callback},
    active:el=>active.get(el)
  };
  window.Foldsum.motion=motion;
  reduced.addEventListener('change',modeChanged);
  desktop.addEventListener('change',modeChanged);
  window.addEventListener('scroll',requestTick,{passive:true});
  window.addEventListener('resize',()=>requestTick(true),{passive:true});
  window.addEventListener('pageshow',()=>requestTick(true));
  window.addEventListener('hashchange',()=>requestTick(true));
  document.addEventListener('foldsum-language',()=>requestTick(true));
  document.fonts.ready.then(()=>requestTick(true));
  const sizes=new ResizeObserver(()=>requestTick(true));
  sizes.observe(document.body);
  for (const el of chapters) sizes.observe(el);

  function faq(detail) {
    const summary=detail.querySelector('summary');
    const contents=[...detail.children].slice(1);
    let closing=false;
    const shiftSiblings=delta=>{
      let last;
      for(let el=detail.nextElementSibling;el;el=el.nextElementSibling) {
        last=play(el,'faq-reflow',[{transform:'translate3d(0,'+delta+'px,0)'},{transform:'none'}],290);
      }
      last?.finished.then(()=>requestTick(true),()=>requestTick(true));
      requestTick(true);
    };
    function collapse(){
      if (!closing) return;
      closing=false;
      const h=detail.offsetHeight;
      detail.open=false;
      shiftSiblings(h-detail.offsetHeight);
    }
    summary.addEventListener('click',e=>{
      if (reduced.matches || !detail.animate) return;
      e.preventDefault();
      if (detail.open && !closing) {
        closing=true;
        let last;
        for(const node of contents) last=play(node,'faq-close',[
          {opacity:1,transform:'none'},{opacity:.05,transform:'translateY(-6px)'}
        ],115,0,'ease-in');
        if(last) last.finished.then(collapse,collapse); else collapse();
      } else {
        closing=false;
        const h=detail.offsetHeight;
        detail.open=true;
        shiftSiblings(h-detail.offsetHeight);
        for(const node of contents) play(node,'faq-open',[
          {clipPath:'inset(0 0 84% 0)',opacity:.32,transform:'translateY(-6px)'},
          {clipPath:'inset(0)',opacity:1,transform:'none'}
        ],320);
      }
    });
    detail.addEventListener('toggle',()=>requestTick(true));
  }
  document.addEventListener('DOMContentLoaded',()=>{
    const blocks=all('.reveal,.playground,.workbook,.input-pair article,.bento article,.terminal,.privacy .wrap,.document article>section,.document article>details,.document article>aside,.document .guide');
    for (const el of blocks) {
      el.classList.add('reveal');
      const bento=el.closest('.bento');
      const order=bento ? [...bento.children].indexOf(el) : 0;
      const delay=bento && innerWidth>720?[0,72,124,163][order]:0;
      watch(el,()=>enter(el,bento?26:16,bento?710:575,delay));
    }
    if (home) {
      if (scrollY<30 && !location.hash) {
        const sequence=[['.identity',8,460,0],['.intro h1',19,680,56],['.tagline',12,550,128],
          ['.benefits',8,490,164],['.cta',9,520,190],['.models',23,820,227,.965],['.shape-switch',7,500,300]];
        for(const [selector,...timing] of sequence) enter($(selector),...timing);
      }
      for(const el of all('.ink-art,.wave,.piano .keys')) {
        living.add(el);
        observer?.observe(el);
      }
      watch($('.chart'),()=>{
        play($('.growth'),'curve-draw',[{strokeDashoffset:1},{strokeDashoffset:0}],1200,90);
        play($('.chart path'),'area-light',[{opacity:.02},{opacity:1}],820,300);
      });
    } else {
      if (!location.hash.startsWith('#ai-')) {
        for(const el of all('.document article header')) if(el.offsetWidth) enter(el,12,520);
      }
      all('details').forEach(faq);
    }
    requestTick(true);
  });
})();
