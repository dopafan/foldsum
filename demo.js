(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const all = s => [...document.querySelectorAll(s)];
  const {choose:t, asset} = window.Foldsum;
  const {play, enter, reduced, watch, active, onStage, selectDevice} = Foldsum.motion;
  const setPressed = (selector, key, value) => all(selector).forEach(b => {
    b.setAttribute('aria-pressed', String(b.dataset[key] === value));
  });
  function leaveCopy(el, destination, angle=0) {
    if (reduced.matches || !el.animate) return;
    destination.querySelector('.outgoing')?.remove();
    const outgoing=el.cloneNode(true);
    outgoing.classList.add('outgoing');
    outgoing.inert=true;
    outgoing.setAttribute('aria-hidden','true');
    for (const node of [outgoing,...outgoing.querySelectorAll('[id]')]) node.removeAttribute('id');
    // Keep selectors of the paper view and all accessible IDs unique.
    if (el.id==='sheet-paper') outgoing.classList.add('paper-copy');
    destination.append(outgoing);
    const out=play(outgoing,'outgoing',[
      {opacity:1, transform:'none'}, {opacity:0,transform:'translate3d(0,2px,-70px) rotateX('+angle+'deg) scale(.955)'}
    ],245,0,'cubic-bezier(.33,0,.2,1)');
    out.finished.then(()=>outgoing.remove(),()=>outgoing.remove());
  }

  // Attach only the selected film, within the original play gesture.
  const cinema = $('#cinema'), video = $('#cinema video'), dismiss = $('.cinema-close');
  const filmPath = key => 'media/' + key + '-' + Foldsum.lang;
  let opener = null, returnPosition;
  function openerCenter() {
    const {top, height} = opener.getBoundingClientRect();
    return top + height / 2;
  }
  function showFilm() {
    const key = opener.dataset.film;
    const path = filmPath(key);
    $('#cinema-title').textContent = key === 'film'
      ? t('合算 · 活计算纸', 'Foldsum · Live Calculation Paper')
      : t('合算 · 无障碍关怀', 'Foldsum · Accessibility');
    if (!cinema.open) cinema.showModal();
    video.poster = path + '-poster.webp';
    video.src = path + '.mp4';
    video.play().catch(() => {
      // Playback may require a second gesture. Native controls remain available.
    });
  }
  function closeCinema() {
    if (!opener) return;
    video.pause();
    video.removeAttribute('src');
    video.removeAttribute('poster');
    video.load();
    cinema.close();
    opener.focus({preventScroll:true});
    // Rotation can reflow the page even with scrolling locked.
    const shift = openerCenter() - returnPosition * innerHeight;
    if (Math.abs(shift) > 1) scrollBy({top:shift, behavior:'instant'});
    opener = null;
  }
  all('[data-film]').forEach(button => button.addEventListener('click', () => {
    opener = button;
    returnPosition = openerCenter() / innerHeight;
    showFilm();
  }));
  dismiss.addEventListener('click', closeCinema);
  cinema.addEventListener('click', e => { if (e.target === cinema) closeCinema() });
  cinema.addEventListener('cancel', e => { e.preventDefault(); closeCinema() });
  cinema.addEventListener('close', () => { if (!cinema.open) closeCinema() });
  addEventListener('pagehide', closeCinema);
  // Let Tab visit the browser's media controls before looping back to Close.
  $('.cinema-loop').addEventListener('focus', () => dismiss.focus({preventScroll:true}));
  dismiss.addEventListener('keydown', e => {
    if (e.key === 'Tab' && e.shiftKey) {
      e.preventDefault();
      video.focus({preventScroll:true});
    }
  });

  all('.shape-switch button').forEach(button => button.onclick = () => {
    const shape = button.dataset.shape;
    if (shape===$('#models').dataset.shape) return;
    $('#models').dataset.shape = shape;
    $('.unfolded').setAttribute('aria-hidden', String(shape === 'closed'));
    $('.folded').setAttribute('aria-hidden', String(shape === 'open'));
    setPressed('.shape-switch button','shape',shape);
    const direction=shape==='open' ? 1 : -1;
    play($('.fold-light'),'paper-fold',[
      {opacity:0,transform:'translateX('+(-direction*90)+'%) scaleX(.22)'},
      {opacity:.92,transform:'translateX(0) scaleX(.7)',offset:.47},
      {opacity:0,transform:'translateX('+(direction*130)+'%) scaleX(1.3)'}
    ],580,0,'ease-in-out');
  });

  // Forward calculations use integer cents. A backsolve holds the exact total
  // and carries the unrounded unit price into the workbook and the link.
  const defaults = {qty:8, price:120, shipping:48, people:6};
  let order = {...defaults}, backwards = false, target = 168, selected = 'E2';
  const fields = all('.expression input');
  const range = $('#ruler');
  const shipping = $('#shipping'), pin = $('#pin-shipping');
  const pinned = () => pin.getAttribute('aria-pressed') === 'true';
  const round = (n, digits=2) => Number(n.toFixed(digits));
  const digits = (n, precision=2) => Number(n.toFixed(precision)).toLocaleString('en-US', {maximumFractionDigits:precision});
  const ungroup = (n, places=2) => String(round(n, places));
  const cents = n => Math.round(n * 100);
  function model() {
    const {qty,price,shipping,people} = order;
    const total = backwards ? round(target * people, 10) :
      (Number.isInteger(price*100) || Math.abs(price*100 - cents(price)) < 1e-8 ?
      (qty*cents(price)+cents(shipping))/100 : round(qty*price+shipping, 10));
    return {qty, shipping, people, total,
      price:backwards ? Math.max(0,(total-shipping)/qty) : price, share:total/people};
  }
  function bounds(key) {
    if (key === 'qty' || key === 'people') return [1,99];
    if (key !== 'share') return [0,999.99];
    const {qty,shipping,people} = order;
    return [Math.ceil(cents(shipping)/people)/100, Math.floor((qty*99999+cents(shipping))/people)/100];
  }
  // Reserve a fixed advance for each operand, including both sides of the wire.
  const slots={qty:1.74,price:2.94,shipping:2.06,people:1.74,share:3.76,sum:3.74,linked:3.74};
  function formatField(el, value) {
    const input=el.matches('input');
    if(input) {
      if (el!==document.activeElement || el.readOnly) el.value=ungroup(value,el.id==='price'?4:2);
    } else el.textContent=digits(value);
    const text=input?el.value:el.textContent;
    const width=[...text].reduce((n,c)=>n+('.,'.includes(c)?.29:.595),.41);
    const span=slots[el.id];
    const scale=Math.min(1,span/width);
    el.style.width=span/scale+'em';
    el.style.height=1.48/scale+'em';
    el.style.fontSize=scale+'em';
  }
  const line=$('#link');
  let endpoints, previousDirection;
  function measureWire() {
    const box=$('#canvas').getBoundingClientRect();
    const upper=$('.term').getBoundingClientRect(), lower=$('#linked');
    // Use layout coordinates, unaffected by any transient numeric bounce.
    const a=[upper.left+upper.width/2-box.left,upper.bottom-box.top+3];
    const b=[lower.parentElement.offsetLeft+lower.offsetLeft+lower.offsetWidth/2,
      lower.parentElement.offsetTop+lower.offsetTop-5];
    endpoints={a,b};
    drawWire();
  }
  function signal(el, delay) {
    const host=el.matches('input')?el.parentElement:el;
    let ring=host.querySelector('.signal');
    if(!ring) {
      ring=document.createElement('i');
      ring.className='signal';
      ring.setAttribute('aria-hidden','true');
      host.append(ring);
    }
    play(ring,'result-signal',[{opacity:0,transform:'scale(.94)'},{opacity:.95,offset:.25,transform:'scale(1.015)'},{opacity:0,transform:'scale(1.095)'}],480,delay);
  }
  function illuminate() {
    const force=previousDirection!==backwards;
    previousDirection=backwards;
    const pulse=active($('#flow'));
    if(reduced.matches || (!force && pulse && pulse.currentTime<125)) return;
    active(line)?.cancel();
    for(const el of all('#flow,#halo')) {
      play(el,'causal-pulse',[
        {strokeDashoffset:0,opacity:0},{strokeDashoffset:-.05,opacity:1,offset:.06},
        {strokeDashoffset:-.94,opacity:1,offset:.92},{strokeDashoffset:-1,opacity:0}
      ],530,0,'cubic-bezier(.3,.06,.33,1)');
    }
    const result=backwards?$('#price'):$('#share');
    for(const [el,delay] of [[$('#sum'),backwards?115:0],[$('#linked'),backwards?0:112],[result,158]]) {
      play(el,'number-settle',[
        {transform:'translate3d(0,1px,0) scale(.988)',opacity:.86},
        {transform:'translate3d(0,-.7px,0) scale(1.021)',opacity:1,offset:.4},
        {transform:'none',opacity:1}
      ],335,delay);
    }
    signal($('.term'),backwards?220:0);
    signal(result,215);
  }
  function drawWire(animate=false) {
    if(!endpoints) return;
    const {a,b}=endpoints;
    const {total, share, price} = model();
    const bend = (0.48 + .23 * Math.tanh((price-120)/80) + .08 * Math.tanh((total-1008)/200) +
      .05 * Math.tanh((share-168)/20)) * (b[1]-a[1]);
    const u = [a[0],a[1] + bend], v = [b[0],b[1] - bend];
    const [start,c1,c2,end] = backwards ? [b,v,u,a] : [a,u,v,b];
    const d = 'M' + start + ' C' + c1 + ' ' + c2 + ' ' + end;
    for (const node of all('.wires path')) node.setAttribute('d',d);
    for (const [id,pos] of [['start',start],['end',end]]) {
      $('#'+id).setAttribute('cx',pos[0]);
      $('#'+id).setAttribute('cy',pos[1]);
    }
    if (animate) illuminate();
  }
  watch($('.term'),()=>play(line,'wire-draw',[{strokeDashoffset:1},{strokeDashoffset:0}],890));
  function updateRuler(m) {
    const key = backwards ? 'share' : 'price';
    const value = m[key];
    const [min,max] = bounds(key);
    const upper = Math.min(Math.floor(max),Math.max(240,Math.ceil(value/60)*60,Math.ceil(min+120)));
    const floor = Math.ceil(min);
    range.min = floor;
    range.max = upper;
    range.value = Math.round(value);
    $('#ruler-label').textContent = backwards ? t('目标人均','Target each') : t('拖动单价','Unit price');
    $('#current').textContent = digits(value);
    all('.limits span').forEach((el,i) => el.textContent = digits(floor+(upper-floor)*i/2,1));
    const diff = (backwards ? m.price : m.share) - (backwards ? 120 : 168);
    const change = Math.abs(diff)<.005 ? '±0' : (diff>0 ? '+' : '−')+digits(Math.abs(diff));
    $('#delta').textContent = (backwards ? t('单价 ','Price ') : t('人均 ','Each ')) + change;
    $('#hint').textContent = pinned() ?
      t('运费已固定，倒推、试算和重置时保持不变。点运费旁的锁可解锁。','Shipping stays fixed through backsolves, ruler changes and resets. Tap its lock to unpin.') :
      $('.freight').matches(':focus-within') ?
      t('点运费旁的锁，倒推和重置时保留这笔运费。','Tap the lock to keep shipping fixed when backsolving or resetting.') :
      backwards ?
      t('改人均目标，橙色单价随之倒推。显示值按需取舍。','Edit the target per person to solve for the orange price. Display values may be rounded.') :
      t('拖动刻度尺，或点输入格改数。点运费，还能锁定这笔费用。','Drag the ruler or edit a shaded value. Tap shipping to pin it.');
  }
  function render(animate=true) {
    const m = model();
    $('#playground').classList.toggle('backsolve',backwards);
    $('#reverse').setAttribute('aria-checked',String(backwards));
    $('#price').readOnly = backwards;
    shipping.readOnly = pinned();
    $('#share').readOnly = !backwards;
    for (const input of fields) formatField(input,m[input.id]);
    for (const el of [$('#sum'),$('#linked')]) formatField(el,m.total);
    updateRuler(m);
    sheet(m);
    deepLink(m);
    drawWire(animate);
  }
  function change(key, value) {
    let limited = false;
    if (key === 'share') target = value;
    else order[key] = value;
    if (backwards && key !== 'share') {
      const [lo,hi] = bounds('share');
      if (target < lo || target > hi) {
        target = Math.min(hi, Math.max(lo,target));
        limited = true;
      }
    }
    render();
    if (limited) $('#hint').textContent = t('为保持单价在 0 到 999.99 之间，已同步调整目标。','Target adjusted to keep the price between 0 and 999.99.');
  }
  for (const input of fields) {
    input.addEventListener('focus', () => { if(!input.readOnly) input.select() });
    input.addEventListener('input', () => {
      if (input.readOnly) return;
      const value = input.value.trim(), n=Number(value), [lo,hi] = bounds(input.id);
      const valid = (input.inputMode==='numeric' ? /^\d+$/ : /^\d+(?:\.\d{0,2})?$/).test(value) && n>=lo && n<=hi;
      input.setAttribute('aria-invalid',String(!valid));
      if (valid) change(input.id,n);
      else $('#hint').textContent = t('请输入 '+lo+' 至 '+hi+' 之间的'+(input.inputMode==='numeric'?'整数。':'金额，最多两位小数。'),
        'Enter '+(input.inputMode==='numeric'?'a whole number':'an amount with up to two decimals')+' from '+lo+' to '+hi+'.');
    });
    input.addEventListener('blur', () => { input.removeAttribute('aria-invalid'); render(false) });
    input.addEventListener('keydown', e => { if(e.key==='Enter') input.blur() });
  }
  // Keep the control available as focus moves from the field to its lock, including on touch.
  pin.onpointerdown = () => pin.focus({preventScroll:true});
  pin.onclick = () => {
    pin.setAttribute('aria-pressed',String(!pinned()));
    render(false);
  };
  $('.freight').addEventListener('focusin', () => updateRuler(model()));
  pin.onblur = () => updateRuler(model());
  $('#reverse').onclick = () => {
    const m=model();
    if (backwards) order.price=m.price;
    else target=m.share;
    backwards=!backwards;
    render();
  };
  $('#reset').onclick = () => {
    order={...defaults, shipping:pinned()?order.shipping:defaults.shipping};
    backwards=false; target=168; selected='E2';
    render();
  };
  range.oninput = () => change(backwards?'share':'price',Number(range.value));
  const observer = new ResizeObserver(measureWire);
  observer.observe($('#canvas'));
  document.fonts.ready.then(measureWire);

  const equations = {E2:'=B2*C2+D2',E3:'=E2/B3',E4:'=D2/B3'};
  function cells(m) {
    return {A1:t('项目','Item'), B1:t('数量','Qty'), C1:t('单价','Price'), D1:t('运费','Freight'), E1:t('结果','Result'),
      A2:t('整单','Order'), B2:m.qty, C2:m.price, D2:m.shipping, E2:m.total,
      A3:t('每人','Each'), B3:m.people, E3:m.share,
      A4:t('人均运费','Fee each'), E4:m.shipping/m.people};
  }
  function highlight(animate=false) {
    const fx=equations[selected];
    $('#fx').textContent=fx;
    $('#address').textContent=selected;
    all('td').forEach(cell => cell.classList.remove('source','selected'));
    for(const button of all('td button')) button.setAttribute('aria-pressed',String(button.id===selected));
    $('#'+selected).parentElement.classList.add('selected');
    for(const ring of all('.precursor')) ring.remove();
    const sources=fx.match(/[A-E]\d/g);
    sources.forEach((ref,i)=>{
      const cell=$('#'+ref).closest('td');
      cell.classList.add('source');
      if(!animate || reduced.matches) return;
      const ring=document.createElement('i');
      ring.className='precursor';
      ring.setAttribute('aria-hidden','true');
      cell.append(ring);
      const effect=play(ring,'precedent-'+ref,[
        {opacity:0,transform:'scale(.93)'},{opacity:1,transform:'scale(.99)',offset:.23},
        {opacity:.62,transform:'scale(1.02)',offset:.55},{opacity:0,transform:'scale(1.06)'}
      ],520,[0,74,132][i]);
      effect?.finished.then(()=>ring.remove(),()=>ring.remove());
    });
    if(animate) play($('#fx'),'formula-change',[
      {opacity:.4,transform:'translateY(3px) scale(.98)'},{opacity:1,transform:'scale(1.038)',offset:.4},
      {opacity:1,transform:'none'}
    ],395);
  }
  function sheet(m) {
    for(const [id,value] of Object.entries(cells(m))) {
      const el=$('#'+id);
      const n = typeof value === 'number';
      el.textContent=n ? digits(value) : value;
      if (n) {
        el.style.fontSize = el.textContent.length>6?'0.76em':'';
        el.title=ungroup(value,10);
      }
    }
    $('#paper-a').textContent = m.qty+' × '+digits(m.price,4)+' + '+digits(m.shipping)+' = '+digits(m.total);
    $('#paper-b').textContent = digits(m.total)+' ÷ '+m.people+' = '+digits(m.share);
    highlight();
  }
  all('td button').forEach(btn=>btn.onclick=()=>{selected=btn.id; highlight(true)});
  all('[data-view]').forEach(btn=>btn.onclick=()=>{
    const view=btn.dataset.view;
    if (btn.getAttribute('aria-pressed')==='true') return;
    leaveCopy(view==='sheet'?$('#sheet-paper'):$('#sheet'),$('.book-stage'),view==='sheet'?8:-8);
    setPressed('[data-view]','view',view);
    $('#sheet').hidden = view!=='sheet';
    $('#sheet-paper').hidden = view==='sheet';
    play(view==='sheet'?$('#sheet'):$('#sheet-paper'),'book-turn',[
      {opacity:.15,transform:'translate3d(0,8px,-85px) rotateX('+(view==='sheet'?-9:9)+'deg) scale(.96)'},
      {opacity:1,transform:'none'}
    ],485);
  });

  // This switch compares the two app exports. The web sample always has one sheet.
  const clean = $('#clean-export');
  clean.onclick = () => clean.setAttribute('aria-checked',String(clean.getAttribute('aria-checked')!=='true'));

  // A small, uncompressed ZIP containing the five parts of an OOXML workbook.
  // All text fields are fixed translations. User input is validated as numeric.
  function workbook(data) {
    const office='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
    const pack='http://schemas.openxmlformats.org/package/2006';
    const main='http://schemas.openxmlformats.org/spreadsheetml/2006/main';
    const mime='application/vnd.openxmlformats-officedocument.spreadsheetml.';
    const rel=(kind,file)=>'<Relationships xmlns="'+pack+'/relationships"><Relationship Id="rId1" Type="'+office+'/'+kind+'" Target="'+file+'"/></Relationships>';
    const rows=[1,2,3,4].map(row => {
      const values=Object.keys(data).filter(id=>id.endsWith(row)).map(id=>{
        const v=data[id];
        if(typeof v==='string') return '<c r="'+id+'" t="inlineStr"><is><t>'+v+'</t></is></c>';
        const formula=equations[id] ? '<f>'+equations[id].slice(1)+'</f>' : '';
        return '<c r="'+id+'">'+formula+'<v>'+v+'</v></c>';
      });
      return '<row r="'+row+'">'+values.join('')+'</row>';
    });
    const parts={
      '[Content_Types].xml':'<Types xmlns="'+pack+'/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="'+mime+'sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="'+mime+'worksheet+xml"/></Types>',
      '_rels/.rels':rel('officeDocument','xl/workbook.xml'),
      'xl/workbook.xml':'<workbook xmlns="'+main+'" xmlns:r="'+office+'"><sheets><sheet name="Foldsum" sheetId="1" r:id="rId1"/></sheets><calcPr fullCalcOnLoad="1"/></workbook>',
      'xl/_rels/workbook.xml.rels':rel('worksheet','worksheets/sheet1.xml'),
      'xl/worksheets/sheet1.xml':'<worksheet xmlns="'+main+'"><cols><col min="1" max="5" width="19" customWidth="1"/></cols><sheetData>'+rows.join('')+'</sheetData></worksheet>'
    };
    const encode=str=>new TextEncoder().encode(str);
    const u16=n=>[n&255,n>>>8&255], u32=n=>[...u16(n),...u16(n>>>16)];
    const local=[],central=[];
    for (const [name,xml] of Object.entries(parts)) {
      const label=encode(name), body=encode(xml);
      let crc=-1;
      for(const byte of body) {
        crc^=byte;
        for(let i=0;i<8;i++) crc=(crc>>>1)^((crc&1)?0xedb88320:0);
      }
      const common=[...u16(20),...u16(0),...u16(0),...u16(0),...u16(33),...u32(~crc),
        ...u32(body.length),...u32(body.length),...u16(label.length),...u16(0)];
      central.push(...u32(0x02014b50),...u16(20),...common,...Array(10).fill(0),...u32(local.length),...label);
      local.push(...u32(0x04034b50),...common,...label,...body);
    }
    const count=Object.keys(parts).length;
    const end=[...u32(0x06054b50),...u32(0),...u16(count),...u16(count),...u32(central.length),...u32(local.length),...u16(0)];
    return new Blob([new Uint8Array([...local,...central,...end])],{type:mime+'sheet'});
  }
  $('#download').onclick=()=>{
    const a=document.createElement('a');
    a.href=URL.createObjectURL(workbook(cells(model())));
    a.download='Foldsum-'+t('拼单','Order')+'.xlsx';
    document.body.append(a);
    a.click(); a.remove();
    setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  };

  let device='dual', compact=true;
  function showDevice(animate=true) {
    const options={
      outer:[t('合上，随手记一笔','Folded for quick math.'),t('在外屏敲下数字，刚算的结果就在键盘上方。','On the cover display, your latest result sits just above the keys.')],
      inner:[t('展开，连起每一步','Open for the whole picture.'),t('展开画布，刚才的算式还在。把悬浮键盘挪到一旁，留出空间整理连线。','Expand the canvas and pick up where you left off. Move the floating keypad to make room for linked calculations.')],
      dual:[t('90°，面对面一起看','Share across the table at 90°.'),t('你在内屏把每份餐费改为 21，对方在外屏同步看到总价 162、人均 27。','Change the meal price to 21 on the inner canvas. The other person sees the total update to 162 and the split to 27 each.')],
      phone:[t('竖屏，单手查看','Clear at a glance on iPhone.'),t('在 iPhone 上，从键盘往上看，单价、总价和每人的份额一目了然。','On iPhone, follow the unit price through the total to each person’s share above the keypad.')],
      pad:[t('并排核对','Compare side by side.'),t('在 iPad 上一边读清单，一边算分摊。需要更多空间时，切回整张画布。','On iPad, keep the order beside the split or expand the canvas when you need more room.'),t('分屏为布局示意，采用合算限宽窗口画面。','Split layout illustrated with a compact Foldsum window.')]
    };
    const mode=device==='pad'&&compact?'compact':device;
    setPressed('[data-device]','device',device);
    const view=$('.device-view');
    const next=view.querySelector('[data-mode="'+mode+'"]');
    const prior=view.querySelector('[aria-hidden=false]');
    view.dataset.mode=mode;
    for (const layer of all('.device-layer')) {
      layer.classList.remove('retiring');
      layer.setAttribute('aria-hidden',String(layer!==next));
      active(layer)?.cancel();
    }
    if (prior && prior!==next && animate && !reduced.matches) {
      prior.classList.add('retiring');
      const fade=play(prior,'device-fade',[
        {opacity:1,transform:'none'},
        {opacity:0,transform:'perspective(1500px) translateZ(-72px) scale(.955)'}
      ],260,0,'ease-out');
      const retire=()=>{ if(!active(prior)) prior.classList.remove('retiring') };
      if(fade) fade.finished.then(retire,retire); else retire();
    }
    $('#device-image')?.removeAttribute('id');
    const image=next.querySelector('img');
    image.id='device-image';
    image.alt=device==='dual' ? t('同一台折叠设备立在桌上。左图内屏将六人拼餐倒推至每人 27，右图只读外屏同步显示总价 162 和每人 27。','Two views of one foldable device standing upright. On the left, the inner canvas solves for 27 per person. On the right, the read-only cover shows 162 split six ways.') : options[device][0];
    $('#device-title').textContent=options[device][0];
    $('#device-text').textContent=options[device][1];
    $('#sharing-note').hidden=device!=='dual';
    $('#layout-note').textContent=(!compact&&device==='pad')?'':options[device][2]||'';
    $('#pad-toggle').hidden=device!=='pad';
    $('#pad-toggle').textContent=compact?t('查看全屏画布','Show full canvas'):t('查看分屏示意','Show split layout');
    if(animate){
      play(next,'device-depth',[
        {opacity:.08,transform:'perspective(1500px) translate3d(0,10px,38px) scale(1.018)'},
        {opacity:1,transform:'none'}
      ],460);
      enter($('.caption'),7,350,24);
    }
  }
  const deviceButtons=all('[data-device]');
  onStage((index,animate)=>{
    const next=deviceButtons[index].dataset.device;
    if (next===device) return;
    device=next; compact=true;
    showDevice(animate);
  });
  deviceButtons.forEach((b,i)=>b.onclick=()=>selectDevice(i));
  $('#pad-toggle').onclick=()=>{compact=!compact;showDevice()};
  const materials=[
    ['fur','樱花长绒','Sakura Plush','胖圆软笔，绒毛顺着笔画转弯。轻点一下，听见柔软的沙沙声。','Plump, rounded strokes. Fine fibers follow every bend, with a soft rustle on contact.'],
    ['jelly','葡萄果冻','Grape Jelly','宽圆糖果体，圆润的截面裹住细小气泡。轻按，听它弹回来。','Wide candy lettering wraps tiny air bubbles in soft curves. A tap springs back with a pop.'],
    ['ice','冰川冰晶','Glacier Ice','建筑感方体，三道切棱折出冰蓝的光。落下一笔，声音清脆。','Squared forms with three beveled facets catch the blue light. Each stroke lands with a crisp tick.'],
    ['chocolate','黑巧克力','Dark Chocolate','粗细分明的笔画，配上双层斜肩。按下去，像掰开一格黑巧。','Bold strokes taper to fine edges. A firm press has the dry snap of a square of dark chocolate.'],
    ['glass','水晶玻璃','Crystal Glass','光线沿着圆拱形的笔画流动。轻触，留下一声透亮的回响。','Light travels along the curved strokes. A gentle touch leaves a clear, ringing tail.'],
    ['metal','原色拉丝钛','Brushed Titanium','细密的横向拉丝，棱角处透出冷光。每次落键都干脆利落。','Light catches the edges of the brushed metal. Each keystroke ends in a precise click.']
  ];
  // Offline Cycles atlas metadata. Columns run left to right before each new row.
  const grid={cols:6,rows:6,count:31,centerFrame:15,stepDeg:1.6};
  const turntables={
    fur:{cellWidth:455,cellHeight:214},
    jelly:{cellWidth:531,cellHeight:213},
    ice:{cellWidth:596,cellHeight:280},
    chocolate:{cellWidth:624,cellHeight:288},
    glass:{cellWidth:624,cellHeight:288},
    metal:{cellWidth:624,cellHeight:288}
  };
  let material=0;
  const sample=$('#sample');
  const plinth=$('.plinth'), tilt=$('.tilt'), specimen=$('.specimen'), coating=$('.coating');
  const lighting=['#f2739433','#9777ef36','#81caff39','#ce805232','#d8f4ff30','#e6ddd42e'];
  const gestures={
    fur:{ms:660,shine:.26,frames:['scale(1)','scale(1.022,.926) translateY(3px)','scale(.992,1.028)','scale(1.006,.99)','none']},
    jelly:{ms:735,shine:.54,frames:['scale(1)','scale(1.092,.82) skewX(-3deg)','scale(.936,1.124) skewX(2deg)','scale(1.034,.95) skewX(-1deg)','scale(.984,1.022)','scale(1.007,.993)','none']},
    ice:{ms:300,shine:.97,frames:['translateX(0)','translate3d(-2px,1px,0) rotate(-.28deg)','translate3d(2px,-1px,0) rotate(.18deg)','translateX(-1px)','none']},
    chocolate:{ms:190,shine:.18,frames:['translateY(0)','translate3d(1px,3px,0) scale(.985)','translate3d(-1px,0,0) scale(1.002)','none']},
    glass:{ms:455,shine:1,frames:['rotate(0)','rotate(.38deg) scale(.991)','rotate(-.25deg) scale(1.014)','rotate(.12deg)','rotate(-.055deg)','none']},
    metal:{ms:325,shine:.8,frames:['translateZ(0)','translate3d(0,2px,-6px) scale(.992)','translate3d(0,1px,-1px) scale(.998)','none']}
  };
  function strike(key) {
    const {ms,shine,frames}=gestures[key];
    play(specimen,'press-'+key,frames.map(transform=>({transform})),ms,0,'cubic-bezier(.27,.04,.25,1)');
    play($('.glint'),'sheen-'+key,[
      {opacity:0,transform:'translateX(-68%)'},
      {opacity:shine,transform:'translateX(-14%)',offset:.34},
      {opacity:shine*.74,transform:'translateX(22%)',offset:.6},
      {opacity:0,transform:'translateX(68%)'}
    ],ms+70,0,'ease-out');
  }
  // All visited sheets stay mounted. Only the active sheet can take over a gesture.
  const sheets=new Map(), viewport=$('#turntable'), image=$('#sculpture');
  const reflection=$('.reflection'), mobile=matchMedia('(max-width:720px)');
  const {cols,rows,centerFrame,stepDeg}=grid;
  const limit=centerFrame*stepDeg;
  const offsets=Array.from({length:grid.count},(_,i)=>
    'translate3d('+(-(i%cols)*100/cols)+'%, '+(-Math.floor(i/cols)*100/rows)+'%, 0)');
  let turnImage=null, pointer=null, release=null, flight=null, keyTimer, keyStart;
  let angle=0, shown=false, frameId=0, skipClick=false, stageWidth=0, dragSpan=0;
  let stageBounds=null, hoverX=0, hoverY=0, hoverPending=false;

  function loadTurntable(key=plinth.dataset.surface) {
    if (key===plinth.dataset.surface) {
      if (turnImage || plinth.dataset.sheet==='loading') return;
      plinth.dataset.sheet='loading';
    }
    if (!sheets.has(key)) {
      const atlas=new Image();
      atlas.alt='';
      atlas.draggable=false;
      atlas.decoding='async';
      // Reserve the fixed-size layer before the download, outside the handoff frame.
      atlas.style.transform=offsets[centerFrame];
      atlas.src='assets/turntable/'+key+'.webp';
      viewport.append(atlas);
      const {cellWidth,cellHeight}=turntables[key];
      const decoded=atlas.decode().then(()=>{
        if (atlas.naturalWidth!==cols*cellWidth || atlas.naturalHeight!==rows*cellHeight)
          throw new Error('Unexpected turntable size');
        return atlas;
      }).catch(error=>{
        atlas.remove();
        sheets.delete(key);
        throw error;
      });
      sheets.set(key,decoded);
    }
    sheets.get(key).then(atlas=>{
      if (plinth.dataset.surface!==key) return;
      turnImage=atlas;
      atlas.classList.add('current');
      plinth.dataset.sheet='ready';
      // A stationary finger produces no more moves. Present its current angle next frame.
      if (plinth.dataset.turn!=='idle') scheduleTurn();
    },()=>{
      if (plinth.dataset.surface===key) plinth.dataset.sheet='fallback';
    });
  }
  // Only the default material warms up. Other sheets start on explicit selection.
  const warmFur=()=>loadTurntable('fur');
  if (document.readyState==='complete') warmFur();
  else window.addEventListener('load',warmFur,{once:true});

  function measureStage() {
    stageBounds=plinth.getBoundingClientRect();
    stageWidth=stageBounds.width;
    dragSpan=mobile.matches ? stageWidth*.55 : Math.min(260,Math.max(220,stageWidth*.42));
  }
  function rest() {
    hoverPending=false;
    plinth.classList.remove('tracking');
    tilt.style.transform='';
    reflection.style.transform='';
  }
  plinth.addEventListener('pointerenter',e=>{
    if (!pointer && e.pointerType!=='touch') measureStage();
  });
  plinth.addEventListener('pointerleave',()=>{if (!pointer) rest()});
  addEventListener('resize',()=>{rest();measureStage()},{passive:true});
  addEventListener('scroll',()=>{
    if (!pointer && stageBounds) {rest();stageBounds=null}
  },{passive:true});

  // The only frame loop for hover, direct manipulation, keyboard and spring return.
  function scheduleTurn() {
    if (!frameId) frameId=requestAnimationFrame(turnFrame);
  }
  function moveTurn(e) {
    if (pointer) {
      if (pointer.id!==e.pointerId || pointer.vertical) return;
      pointer.latestX=e.clientX;
      pointer.latestY=e.clientY;
      pointer.latestTime=e.timeStamp;
      pointer.dirty=true;
    } else {
      if (!stageBounds || flight || release || e.pointerType==='touch' || reduced.matches) return;
      hoverX=e.clientX;
      hoverY=e.clientY;
      hoverPending=true;
    }
    scheduleTurn();
  }
  function rubber(value) {
    const excess=Math.abs(value)-limit;
    return excess<=0 ? value : Math.sign(value)*(limit+6*(1-Math.exp(-excess/6)));
  }
  function followPointer(p) {
    p.dirty=false;
    const dx=p.latestX-p.x, dy=p.latestY-p.y;
    if (!p.drag) {
      if (Math.abs(dy)>=8 && Math.abs(dy)>Math.abs(dx)) {
        p.vertical=skipClick=true;
        return;
      }
      if (Math.abs(dx)<8) return;
      p.drag=skipClick=true;
      plinth.dataset.turn='dragging';
    }
    const next=rubber(p.start+dx*limit/dragSpan);
    if (angle===next) return;
    const dt=Math.max(8,p.latestTime-p.time);
    p.speed=Math.max(-96,Math.min(96,(next-angle)*1000/dt));
    p.time=p.latestTime;
    angle=next;
  }
  function displayTurn() {
    if (!turnImage) {
      tilt.style.transform='perspective(1100px) rotateY('+(angle*.72).toFixed(3)+'deg)';
      return;
    }
    const clampedAngle=Math.min(limit,Math.max(-limit,angle));
    const frame=Math.round((clampedAngle+limit)/stepDeg);
    const frameAngle=-limit+frame*stepDeg;
    const residualAngle=angle-frameAngle;
    if (frame!==lastFrame) {
      turnImage.style.transform=offsets[frame];
      lastFrame=frame;
    }
    viewport.style.transform='perspective(1200px) rotateY('+(residualAngle*.9)+'deg)';
    if (!shown) {
      // Set the correct cell before revealing it. Only a cold drag needs a crossfade.
      const pose=tilt.style.transform;
      tilt.style.transform='';
      shown=true;
      plinth.classList.add('has-frame');
      if (pose && angle) {
        play(image,'still-out',[{transform:pose,opacity:1},{transform:pose,opacity:0}],85);
        play(viewport,'turn-in',[{opacity:0},{opacity:1}],85);
      }
    }
  }
  let lastFrame=centerFrame;
  function turnFrame(now) {
    frameId=0;
    const p=pointer || release;
    if (p?.dirty) followPointer(p);
    if (release) {
      release=null;
      returnFront(p.endTime-p.time<80?p.speed:0);
    }
    if (flight) {
      angle=flight.sample(now);
      if (angle===flight.target) {
        flight=null;
        if (angle===0) {finishTurn();return}
      } else scheduleTurn();
    }
    if (p?.drag || flight || shown || plinth.dataset.turn==='keyboard') {
      displayTurn();
    } else if (hoverPending && stageBounds && !pointer) {
      hoverPending=false;
      const x=Math.min(1,Math.max(-1,(hoverX-stageBounds.left)*2/stageWidth-1));
      const y=Math.min(1,Math.max(-1,(hoverY-stageBounds.top)*2/stageBounds.height-1));
      plinth.classList.add('tracking');
      tilt.style.transform='rotateX('+(-y*3.75)+'deg) rotateY('+(x*5.25)+'deg) translateZ(5px)';
      reflection.style.transform='translate3d('+(x*42)+'%,'+(y*43)+'%,0)';
    }
  }
  function stopTurn() {
    cancelAnimationFrame(frameId);
    frameId=0;
    release=flight=null;
    clearTimeout(keyTimer);
    rest();
  }
  function finishTurn() {
    angle=0;
    plinth.dataset.turn='idle';
    tilt.style.transform='';
    if (shown) {
      active(viewport)?.cancel();
      active(image)?.cancel();
      shown=false;
      plinth.classList.remove('has-frame');
      viewport.style.transform='';
      if (lastFrame!==centerFrame) turnImage.style.transform=offsets[centerFrame];
      lastFrame=centerFrame;
    }
  }
  function returnFront(speed=0) {
    clearTimeout(keyTimer);
    plinth.dataset.turn='returning';
    flight=Foldsum.motion.spring(angle,0,speed);
    scheduleTurn();
  }
  function resetTurn() {
    stopTurn();
    if (pointer && plinth.hasPointerCapture(pointer.id)) plinth.releasePointerCapture(pointer.id);
    pointer=null;
    finishTurn();
  }
  function beginTurn() {
    stopTurn();
    // Direct manipulation owns the pose even on the first frame of a switch or press.
    for (const el of [image,specimen,tilt,$('.glint')]) {
      active(el)?.cancel();
      el.style.transform='';
    }
    active(viewport)?.cancel();
    const outgoing=specimen.querySelector('.outgoing');
    if (outgoing) {
      active(outgoing)?.cancel();
      outgoing.remove();
    }
    loadTurntable();
  }
  plinth.addEventListener('pointerdown',e=>{
    if (!e.isPrimary || e.button!==0 || pointer) return;
    measureStage();
    beginTurn();
    skipClick=false;
    // Invert the rubber band so re-grabbing a stretched pose preserves its position.
    const excess=Math.abs(angle)-limit;
    const start=excess<=0 ? angle : Math.sign(angle)*(limit-6*Math.log(Math.max(1e-6,1-excess/6)));
    pointer={id:e.pointerId,x:e.clientX,y:e.clientY,start,time:e.timeStamp,
      latestX:e.clientX,latestY:e.clientY,speed:0,drag:false,vertical:false,dirty:false};
    plinth.dataset.turn='held';
    plinth.setPointerCapture(e.pointerId);
  });
  function releaseTurn(e) {
    const p=pointer;
    if (!p || e.pointerId!==p.id) return;
    pointer=null;
    // A fast swipe can end before the queued frame. Block its native click immediately.
    if (e.type==='pointerup' && !p.vertical) {
      skipClick=p.drag || Math.max(Math.abs(p.latestX-p.x),Math.abs(p.latestY-p.y),
        Math.abs(e.clientX-p.x),Math.abs(e.clientY-p.y))>=8;
      if (e.clientX!==p.latestX || e.clientY!==p.latestY) {
        p.latestX=e.clientX;p.latestY=e.clientY;p.latestTime=e.timeStamp;p.dirty=true;
      }
    } else {
      skipClick=true;
      p.speed=0;p.dirty=false;
    }
    p.endTime=e.timeStamp;
    release=p;
    scheduleTurn();
  }
  plinth.addEventListener('pointermove',moveTurn,{passive:true});
  for (const name of ['pointerup','pointercancel','lostpointercapture']) plinth.addEventListener(name,releaseTurn);
  plinth.addEventListener('click',e=>{
    if (skipClick && e.detail) {
      e.preventDefault();
      e.stopImmediatePropagation();
      skipClick=false;
    }
  },true);
  plinth.addEventListener('keydown',e=>{
    if (e.key==='Escape') {resetTurn();return}
    if (pointer || !['ArrowLeft','ArrowRight'].includes(e.key)) return;
    e.preventDefault();
    beginTurn();
    plinth.dataset.turn='keyboard';
    keyStart=performance.now();
    const target=(e.key==='ArrowLeft'?-1:1)*limit*(e.repeat?1:.72);
    flight=Foldsum.motion.spring(angle,target,0);
    scheduleTurn();
    keyTimer=setTimeout(returnFront,480);
  });
  plinth.addEventListener('keyup',e=>{
    if (plinth.dataset.turn!=='keyboard' || !['ArrowLeft','ArrowRight'].includes(e.key)) return;
    clearTimeout(keyTimer);
    keyTimer=setTimeout(returnFront,Math.max(0,155-(performance.now()-keyStart)));
  });
  plinth.addEventListener('blur',()=>{if (!pointer) resetTurn()});
  addEventListener('blur',resetTurn);
  addEventListener('pagehide',resetTurn);
  reduced.addEventListener('change',resetTurn);
  materials.forEach(([key],i)=>{
    const button=document.createElement('button');
    button.dataset.material=key;
    const lamp=document.createElement('span');
    lamp.dataset.light=key;
    lamp.style.setProperty('--light-color',lighting[i]);
    $('.lights').append(lamp);
    button.innerHTML='<span class="thumb"><img loading="lazy" src="assets/'+key+'.webp" alt=""></span><span></span>';
    button.onclick=()=>{if(i!==material){material=i;showMaterial()}};
    $('.swatches').append(button);
  });
  function showMaterial(animate=true) {
    const [key,zh,en,infoZh,infoEn]=materials[material];
    sample.pause();
    $('#listen').classList.remove('playing');
    $('#sound-error').textContent='';
    if (plinth.dataset.surface) resetTurn();
    for (const el of [specimen,$('.glint'),tilt]) active(el)?.cancel();
    if(animate) leaveCopy(image,specimen);
    image.src='assets/'+key+'.webp';
    coating.style.setProperty('--shape','url("assets/'+key+'.webp")');
    if (plinth.dataset.surface!==key) {
      turnImage?.classList.remove('current');
      turnImage=null;
      const {cellWidth,cellHeight}=turntables[key];
      viewport.style.aspectRatio=cellWidth+' / '+cellHeight;
      plinth.dataset.sheet='cold';
      plinth.dataset.surface=key;
      if (!plinth.dataset.turn) resetTurn();
    }
    if (animate) loadTurntable(key);
    plinth.setAttribute('aria-label',t('试听'+zh+'音效','Play '+en+' sound'));
    all('[data-light]').forEach(lamp=>lamp.classList.toggle('lit',lamp.dataset.light===key));
    image.alt=t(zh+'材质的数字 168','168 rendered in '+en);
    $('#spec-name').textContent=t(zh,en);
    $('#spec-info').textContent=t(infoZh,infoEn);
    $('#spec-index').textContent='0'+(material+1)+' / 06';
    all('[data-material]').forEach((btn,i)=>btn.lastElementChild.textContent=t(materials[i][1],materials[i][2]));
    setPressed('[data-material]','material',key);
    if(animate) {
      play(image,'material-depth',[
        {opacity:.16,transform:'perspective(950px) translateZ(-55px) rotateY(-5deg)'},
        {opacity:1,transform:'none'}
      ],510);
      enter($('.spec>div'),7,350);
      play($('.ambient-sweep'),'studio-sweep',[
        {opacity:0,transform:'translateX(-50%)'},
        {opacity:1,transform:'translateX(-5%)',offset:.42},
        {opacity:0,transform:'translateX(55%)'}
      ],760,0,'ease-in-out');
    }
  }
  plinth.onclick=$('#listen').onclick=async()=>{
    if (!pointer) resetTurn();
    strike(materials[material][0]);
    const src='assets/'+materials[material][0]+'.wav';
    if(sample.getAttribute('src')!==src) sample.src=src;
    sample.currentTime=0;
    $('#sound-error').textContent='';
    try { await sample.play() }
    catch(err) { if(err.name!=='AbortError') $('#sound-error').textContent=t('暂时无法播放，请再试一次。','Unable to play. Please try again.') }
  };
  sample.onplaying=()=>$('#listen').classList.add('playing');
  sample.onpause=()=>$('#listen').classList.remove('playing');

  // Only individual, explicitly played keys create audio.
  let audioContext;
  function beep(key){
    const Audio=window.AudioContext || window.webkitAudioContext;
    if(!Audio) return;
    try {
      audioContext ||= new Audio();
      if(audioContext.state==='suspended') audioContext.resume().catch(()=>{});
      const time=audioContext.currentTime;
      const note=audioContext.createOscillator(), level=audioContext.createGain();
      note.type='square';
      note.frequency.value=({4:349.23,5:392,6:440})[key];
      level.gain.setValueAtTime(.0001,time);
      level.gain.exponentialRampToValueAtTime(.032,time+.007);
      level.gain.exponentialRampToValueAtTime(.0001,time+.205);
      note.connect(level).connect(audioContext.destination);
      note.start(time);note.stop(time+.21);
      note.onended=()=>{note.disconnect();level.disconnect()};
    } catch { /* Pressure feedback also works without audio output. */ }
  }
  all('[data-key]').forEach(key=>{
    key.addEventListener('click',()=>{
      beep(key.dataset.key);
      const ripple=document.createElement('i');
      ripple.className='key-wave';
      ripple.setAttribute('aria-hidden','true');
      key.append(ripple);
      const wave=play(ripple,'key-ripple',[
        {opacity:.85,transform:'scale(.08)'},{opacity:0,transform:'scale(1.65)'}
      ],440);
      if(wave) wave.finished.then(()=>ripple.remove(),()=>ripple.remove()); else ripple.remove();
      play(key,'key-press',[
        {transform:'translateY(4px) scale(.94)'},{transform:'translateY(-1px) scale(1.02)',offset:.56},
        {transform:key.dataset.key==='5'?'translateY(3px)':'none'}
      ],310);
    });
  });
  const wave=[4,8,15,8,31,53,37,13,19,11,21,55,78,60,33,44,22,15,23,12,36,18,42,75,92,52,32,49,37,14,21,50,65,35,16,27,13,29,47,30,11,14,7,5];
  wave.forEach((n,i)=>{
    const bar=document.createElement('span');
    bar.style.height=n+'%';bar.style.animationDelay=-(i*.137+n*.019)+'s'; $('.wave').append(bar);
  });
  let copyTimeout;
  function copyLabel() { $('#copy-text').textContent=t('复制链接','Copy link') }
  function deepLink(m) {
    const first=m.qty+'*'+ungroup(m.price,10)+'+'+ungroup(m.shipping);
    const second='#1/'+m.people;
    const steps=first+'\n'+second;
    $('#steps').textContent=steps;
    $('#uri').textContent='foldsum://import?title=Order&steps='+encodeURIComponent(steps).replaceAll('*','%2A');
    $('#intents').href='support.html?lang='+Foldsum.lang+t('#ai-zh-Hans','#ai-en');
    copyLabel();
  }
  $('#copy').onclick=async()=>{
    const link=$('#uri');
    try {
      await navigator.clipboard.writeText(link.textContent);
      $('#copy-text').textContent=t('已复制','Copied');
    } catch {
      const range=document.createRange();
      range.selectNodeContents(link);
      getSelection().removeAllRanges(); getSelection().addRange(range);
      let copied=false;
      try { copied=document.execCommand('copy') } catch {}
      $('#copy-text').textContent=copied?t('已复制','Copied'):t('请手动复制','Select and copy');
    }
    clearTimeout(copyTimeout); copyTimeout=setTimeout(copyLabel,2200);
  };
  // Independent examples never change the live order, its link or its workbook.
  const scalePill=$('.constant-bar [data-divisor-en]');
  const divisor=Number(scalePill.dataset.divisorEn), sampleAmount=8000;
  function showConstant(button) {
    const {value, labelZh, labelEn}=button.dataset;
    setPressed('.constant-bar button','value',value);
    $('.constant-demo strong').textContent=button===scalePill && Foldsum.lang==='en' ?
      `${digits(sampleAmount)} ${value} = ${digits(sampleAmount/divisor)}` : value;
    $('.constant-demo output span').textContent=t(labelZh,labelEn);
  }
  all('.constant-bar button').forEach(button=>button.onclick=()=>showConstant(button));
  const example = $('#pin-example'), preview = $('#redact-example');
  function exampleText() {
    scalePill.dataset.value=t(scalePill.dataset.valueZh,'÷'+digits(divisor));
    showConstant($('.constant-bar [aria-pressed=true]'));
    const solving = example.getAttribute('aria-pressed')==='true';
    $('#mini-unit').textContent=solving?'135':'120';
    $('#pin-action').textContent=solving ?
      t('运费仍是 48 · 复原','Shipping stays at 48 · Restore') :
      t('锁定运费，倒推人均 188','Pin shipping and solve for 188 each');
    const state=preview.dataset.state;
    const cost=$('.mini-quote .cost');
    cost.setAttribute('aria-hidden',String(state==='hidden'));
    cost.querySelector('strong').setAttribute('aria-hidden',String(state!=='original'));
    $('#redact-action').textContent={
      original:t('给成本打码','Redact cost'),
      redacted:t('已打码 · 隐藏整行','Redacted · Hide row'),
      hidden:t('已隐藏 · 复原','Hidden · Restore')
    }[state];
  }
  example.onclick=()=>{
    example.setAttribute('aria-pressed',String(example.getAttribute('aria-pressed')!=='true'));
    exampleText();
    enter($('#mini-unit'),5,280);
  };
  preview.onclick=()=>{
    preview.dataset.state={original:'redacted',redacted:'hidden',hidden:'original'}[preview.dataset.state];
    exampleText();
  };
  const keySize = $('#key-size'), sizePaper = $('.size-paper'), voicePaper = $('.voice-paper');
  const sizes = all('.size-options button'), lastSize = sizes.length - 1;
  let keyPosition = 0, grip = null;
  function resizeKeys(position = keyPosition) {
    // Positions are stops in the illustration. The paper defines its own safe bounds.
    keyPosition = Math.max(0, Math.min(position, lastSize));
    const label = i => sizes[i].querySelector('.' + Foldsum.lang).textContent;
    const preset = sizes[keyPosition];
    const from = label(Math.floor(keyPosition)), to = label(Math.ceil(keyPosition));
    sizePaper.style.setProperty('--key-contrast', keyPosition / lastSize);
    keySize.setAttribute('aria-valuenow', keyPosition);
    keySize.setAttribute('aria-valuetext', preset ? from :
      t(from + '与' + to + '之间', 'Between ' + from + ' and ' + to));
    $('#size-value').textContent = preset ? from : t('微调', 'Fine-tuned');
    setPressed('.size-options button', 'size', preset?.dataset.size);
  }
  keySize.addEventListener('pointerdown', e => {
    if (grip || e.button !== 0) return;
    const pad = $('.size-pad');
    const travel = (pad.offsetWidth + pad.offsetHeight) *
      (1 - Number(getComputedStyle(sizePaper).getPropertyValue('--rest-scale')));
    grip = {id:e.pointerId, start:e.clientX + e.clientY, position:keyPosition, travel};
    keySize.setPointerCapture(e.pointerId);
    sizePaper.classList.add('dragging');
  });
  keySize.addEventListener('pointermove', e => {
    if (grip?.id !== e.pointerId) return;
    const delta = (grip.start - e.clientX - e.clientY) / grip.travel;
    resizeKeys(Math.round((grip.position + delta * lastSize) * 10) / 10);
  });
  keySize.addEventListener('lostpointercapture', () => {
    grip = null;
    sizePaper.classList.remove('dragging');
  });
  keySize.addEventListener('keydown', e => {
    if (e.metaKey || e.altKey || e.ctrlKey) return;
    const smaller = (Math.ceil(keyPosition * 2) - 1) / 2;
    const larger = (Math.floor(keyPosition * 2) + 1) / 2;
    const next = {ArrowLeft:smaller, ArrowDown:smaller, ArrowRight:larger,
      ArrowUp:larger, Home:0, End:lastSize}[e.key];
    if (next === undefined) return;
    e.preventDefault();
    resizeKeys(next);
  });
  function showCue(cue) {
    const price = cue === 'step' ? 25 : 24;
    const meal = 6 * price, total = meal + 36, share = total / 6;
    const amounts = {price, meal, total, share};
    const lines = {
      read: t('第 2 行，合计 180。餐费 144 来自第 1 行。配送费 36，已锁定。用于第 3 行。',
        'Row 2. Total, 180. Meal, 144, from row 1. Delivery, 36, pinned. Total used in row 3.'),
      source: t('为第 2 行选择来源。第 1 行，餐费，144。双击引用，无需拖拽。',
        'Choose a source for row 2. Row 1, meal, 144. Double-tap to link. No dragging needed.'),
      step: t('向上轻扫，单价加 1，现为 25。合计 186。每人 31，比原来多 1。',
        'Swipe up. Unit price up by 1 to 25. Total, 186. Each person pays 31, up by 1.'),
      mask: t('导出预览。第 2 行，餐费和合计已打码。关联行已隐藏。',
        'Export preview. Row 2, meal and total redacted. Linked rows hidden.')
    };
    setPressed('.access-options [data-cue]', 'cue', cue);
    voicePaper.dataset.cue = cue;
    // Replace masked numbers in the illustration as well as its accessible name.
    for (const node of voicePaper.querySelectorAll('[data-amount]')) {
      node.textContent = cue === 'mask' ? '•••' : amounts[node.dataset.amount];
    }
    voicePaper.setAttribute('aria-label', cue === 'mask' ?
      t('预览中仅显示第 2 行，餐费和合计已打码。','Only row 2 is shown. Meal and total are redacted.') :
      t('第 1 行，6 份餐，每份 ' + price + '，餐费 ' + meal + '。第 2 行，加配送费 36，合计 ' + total + '。第 3 行，6 人平摊，每人 ' + share + '。',
        'Row 1, six meals at ' + price + ' cost ' + meal + '. Row 2, plus 36 delivery makes ' + total + '. Row 3, split six ways, ' + share + ' each.'));
    const line = $('#voice-line');
    if (line.textContent !== lines[cue]) line.textContent = lines[cue];
  }
  for (const group of all('.access-options')) {
    const buttons = [...group.querySelectorAll('button')];
    for (const [index, button] of buttons.entries()) {
      button.addEventListener('click', () => {
        if (button.dataset.size) resizeKeys(index);
        else showCue(button.dataset.cue);
      });
      button.addEventListener('keydown', e => {
        if (e.metaKey || e.altKey || e.ctrlKey) return;
        const stride = buttons[2].offsetTop !== buttons[0].offsetTop ? 2 : 1;
        const next = {ArrowLeft:index-1, ArrowRight:index+1, ArrowUp:index-stride,
          ArrowDown:index+stride, Home:0, End:buttons.length-1}[e.key];
        if (next === undefined) return;
        e.preventDefault();
        const target = buttons[(next + buttons.length) % buttons.length];
        target.focus();
        target.click();
      });
    }
  }
  function refresh() {
    render(false);showDevice(false);showMaterial(false);exampleText();
    resizeKeys();showCue(voicePaper.dataset.cue);
    $('.film-preview img').src = filmPath('accessibility') + '-poster.webp';
    if (cinema.open) showFilm();
  }
  document.addEventListener('foldsum-language',refresh);
  refresh();
})();
