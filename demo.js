(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const all = s => [...document.querySelectorAll(s)];
  const {choose:t, asset} = window.Foldsum;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const setPressed = (selector, key, value) => all(selector).forEach(b => {
    b.setAttribute('aria-pressed', String(b.dataset[key] === value));
  });
  function appear(el) {
    if (!motion.matches) el.animate([{opacity:.3,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:280,easing:'ease-out'});
  }
  all('.shape-switch button').forEach(button => button.onclick = () => {
    const shape = button.dataset.shape;
    $('#models').dataset.shape = shape;
    $('.unfolded').setAttribute('aria-hidden', String(shape === 'closed'));
    $('.folded').setAttribute('aria-hidden', String(shape === 'open'));
    setPressed('.shape-switch button','shape',shape);
  });
  if ('IntersectionObserver' in window && !motion.matches) {
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) if (entry.isIntersecting) {
        entry.target.classList.remove('awaiting');
        observer.unobserve(entry.target);
      }
    }, {rootMargin:'0px 0px 100px'});
    for (const el of all('.reveal')) {
      el.classList.add('awaiting');
      observer.observe(el);
    }
  }
  let scrolling = false;
  function shift() {
    scrolling = false;
    const y = Math.min(scrollY, innerHeight);
    $('.fold').style.translate = motion.matches ? '' : '0 ' + (y * .062) + 'px';
  }
  addEventListener('scroll', () => {
    if (!scrolling && scrollY < innerHeight * 1.2 && !motion.matches) {
      scrolling = true;
      requestAnimationFrame(shift);
    }
  }, {passive:true});
  motion.addEventListener('change', shift);

  // Forward calculations use integer cents. A backsolve holds the exact total
  // and carries the unrounded unit price into the workbook and the link.
  const defaults = {qty:8, price:120, shipping:48, people:6};
  let order = {...defaults}, backwards = false, target = 168, selected = 'E2';
  const fields = all('.expression input');
  const range = $('#ruler');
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
  function formatField(input, value) {
    let display = ungroup(value, input.id==='price' ? 4 : 2);
    if (input!==document.activeElement || input.readOnly) input.value = display;
    const width = [...input.value].reduce((w,c) => w + (c==='.' ? .28 : .58), 0);
    input.style.width = (width + .52) + 'em';
  }
  function fitRows() {
    for (const row of all('.expression')) {
      row.style.fontSize = '';
      const first = row.firstElementChild.getBoundingClientRect();
      const last = row.lastElementChild.getBoundingClientRect();
      const ratio = (row.clientWidth - 14) / (last.right - first.left);
      if (ratio < 1) row.style.fontSize = parseFloat(getComputedStyle(row).fontSize) * ratio + 'px';
    }
  }
  let pulse;
  function drawWire(animate=false) {
    fitRows();
    const box = $('#canvas').getBoundingClientRect();
    const upper = $('#sum').getBoundingClientRect(), lower = $('#linked').getBoundingClientRect();
    const a = [upper.left + upper.width/2 - box.left, upper.bottom - box.top + 3];
    const b = [lower.left + lower.width/2 - box.left, lower.top - box.top - 5];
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
    if (animate && !motion.matches) {
      const length = $('#link').getTotalLength();
      pulse?.cancel();
      pulse = $('#flow').animate([
        {strokeDashoffset:0,opacity:1},{strokeDashoffset:-length,opacity:1}
      ],{duration:430,easing:'ease-in-out'});
    }
  }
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
    $('#hint').textContent = backwards ?
      t('改人均目标，橙色单价随之倒推。显示值按需取舍。','Edit the target per person to solve for the orange price. Display values may be rounded.') :
      t('拖动刻度尺，或点上方带底色的输入格改数。','Move the ruler or edit any shaded input above.');
  }
  function render(animate=true) {
    const m = model();
    $('#playground').classList.toggle('backsolve',backwards);
    $('#reverse').setAttribute('aria-checked',String(backwards));
    $('#price').readOnly = backwards;
    $('#share').readOnly = !backwards;
    for (const input of fields) formatField(input,m[input.id]);
    $('#sum').textContent = $('#linked').textContent = digits(m.total);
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
  $('#reverse').onclick = () => {
    const m=model();
    if (backwards) order.price=m.price;
    else target=m.share;
    backwards=!backwards;
    render();
  };
  $('#reset').onclick = () => {
    order={...defaults}; backwards=false; target=168; selected='E2';
    render();
  };
  range.oninput = () => change(backwards?'share':'price',Number(range.value));
  const observer = new ResizeObserver(() => drawWire());
  observer.observe($('#canvas'));
  document.fonts.ready.then(() => drawWire());

  const equations = {E2:'=B2*C2+D2',E3:'=E2/B3',E4:'=D2/B3'};
  function cells(m) {
    return {A1:t('项目','Item'), B1:t('数量','Qty'), C1:t('单价','Price'), D1:t('运费','Freight'), E1:t('结果','Result'),
      A2:t('整单','Order'), B2:m.qty, C2:m.price, D2:m.shipping, E2:m.total,
      A3:t('每人','Each'), B3:m.people, E3:m.share,
      A4:t('人均运费','Fee each'), E4:m.shipping/m.people};
  }
  function highlight() {
    const fx=equations[selected];
    $('#fx').textContent=fx;
    $('#address').textContent=selected;
    all('td').forEach(cell => cell.classList.remove('source','selected'));
    for(const button of all('td button')) button.setAttribute('aria-pressed',String(button.id===selected));
    $('#'+selected).parentElement.classList.add('selected');
    for(const ref of fx.match(/[A-E]\d/g)) $('#'+ref).closest('td').classList.add('source');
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
  all('td button').forEach(btn=>btn.onclick=()=>{selected=btn.id; highlight()});
  all('[data-view]').forEach(btn=>btn.onclick=()=>{
    const view=btn.dataset.view;
    setPressed('[data-view]','view',view);
    $('#sheet').hidden = view!=='sheet';
    $('#sheet-paper').hidden = view==='sheet';
    appear(view==='sheet'?$('#sheet'):$('#sheet-paper'));
  });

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
      outer:[t('合上，随手记一笔。','Folded for quick math.'),t('在 iPhone Duo 外屏敲下数字，刚算的结果就在键盘上方。','On the cover display, your latest result sits just above the keys.')],
      inner:[t('展开，连起每一步。','Open for the whole picture.'),t('展开 iPhone Duo，刚才的算式还在。把悬浮键盘挪到一旁，留出空间整理连线。','Unfold iPhone Duo and pick up where you left off. Move the floating keypad to make room for linked calculations.')],
      dual:[t('90°，面对面一起看。','At 90°, share the other side.'),t('你在内屏改账，对面的人在外屏只读核对。','Edit the bill on the inside while someone across the table follows a read-only view on the cover display.'),t('双屏示意。外屏同步需相机权限，不保存或上传画面。','Device visualization. Sharing requires camera permission. No frames are saved or uploaded.')],
      phone:[t('iPhone，竖着也好算。','Made for portrait on iPhone.'),t('从键盘往上看，单价、总价和每人的份额，来龙去脉都清楚。','Above the keypad, follow the unit price through the total to each person’s share.')],
      pad:[t('iPad，并排核对。','Side by side on iPad.'),t('一边读清单，一边算分摊。需要更多空间时，切回整张画布。','Keep the order beside the split, or expand the canvas when you need more room.'),t('分屏为布局示意，采用合算限宽窗口画面。','Split layout illustrated with a compact Foldsum window.')]
    };
    const mode=device==='pad'&&compact?'compact':device;
    setPressed('[data-device]','device',device);
    $('.device-view').dataset.mode=mode;
    const split=mode==='compact';
    $('.split-screen').hidden=!split;
    $('#screen').hidden=split;
    $('#device-image').src=asset(device);
    $('#device-image').alt=options[device][0];
    $('#device-title').textContent=options[device][0];
    $('#device-text').textContent=options[device][1];
    $('#device-note').textContent=(!compact&&device==='pad')?'':options[device][2]||'';
    $('#pad-toggle').hidden=device!=='pad';
    $('#pad-toggle').textContent=compact?t('查看全屏画布','Show full canvas'):t('查看分屏示意','Show split layout');
    if(animate) appear($('.device-view'));
  }
  all('[data-device]').forEach(b => b.onclick=()=>{device=b.dataset.device;compact=true;showDevice()});
  $('#pad-toggle').onclick=()=>{compact=!compact;showDevice()};
  const materials=[
    ['fur','樱花长绒','Sakura Fur','胖圆软笔，绒毛顺着笔画转弯。轻点一下，听见柔软的沙沙声。','Plump, rounded strokes. Fine fibers follow every bend, with a soft rustle on contact.'],
    ['jelly','葡萄果冻','Grape Jelly','宽圆糖果体，圆润的截面裹住细小气泡。轻按，听它弹回来。','Wide candy lettering wraps tiny air bubbles in soft curves. A tap springs back with a pop.'],
    ['ice','冰川冰晶','Glacier Ice','建筑感方体，三道切棱折出冰蓝的光。落下一笔，声音清脆。','Squared forms with three beveled facets catch the blue light. Each stroke lands with a crisp tick.'],
    ['chocolate','黑巧克力','Dark Chocolate','Didot Bold 的粗细对比，配上双层斜肩。按下去，像掰开一格黑巧。','Didot Bold meets double bevels. A firm press has the dry snap of a square of dark chocolate.'],
    ['glass','水晶玻璃','Crystal Glass','Optima Bold 的圆拱截面，光线沿着字身流动。轻触，留下一声透亮的回响。','An arched Optima Bold profile carries light along the stroke. A light touch leaves a clear, ringing tail.'],
    ['metal','原色拉丝钛','Brushed Titanium','DIN Alternate Bold，45° 精切倒角，横向拉丝。每次落键都干脆利落。','DIN Alternate Bold with 45° machined bevels and a horizontal grain. Each keystroke ends in a precise click.']
  ];
  let material=0;
  const sample=$('#sample');
  materials.forEach(([key],i)=>{
    const button=document.createElement('button');
    button.dataset.material=key;
    button.innerHTML='<span class="thumb"><img loading="lazy" src="assets/'+key+'.webp" alt=""></span><span></span>';
    button.onclick=()=>{material=i;showMaterial()};
    $('.swatches').append(button);
  });
  function showMaterial(animate=true) {
    const [key,zh,en,infoZh,infoEn]=materials[material];
    sample.pause();
    $('#listen').classList.remove('playing');
    $('#sound-error').textContent='';
    const image=$('#sculpture');
    image.src='assets/'+key+'.webp';
    image.alt=t(zh+'材质的数字 168','168 rendered in '+en);
    $('#spec-name').textContent=t(zh,en);
    $('#spec-info').textContent=t(infoZh,infoEn);
    $('#spec-index').textContent='0'+(material+1)+' / 06';
    all('[data-material]').forEach((btn,i)=>btn.lastElementChild.textContent=t(materials[i][1],materials[i][2]));
    setPressed('[data-material]','material',key);
    if(animate) appear(image);
  }
  $('#listen').onclick=async()=>{
    const src='assets/'+materials[material][0]+'.wav';
    if(sample.getAttribute('src')!==src) sample.src=src;
    sample.currentTime=0;
    $('#sound-error').textContent='';
    try { await sample.play() }
    catch(err) { if(err.name!=='AbortError') $('#sound-error').textContent=t('暂时无法播放，请再试一次。','Unable to play. Please try again.') }
  };
  sample.onplaying=()=>$('#listen').classList.add('playing');
  sample.onpause=()=>$('#listen').classList.remove('playing');

  const wave=[4,8,15,8,31,53,37,13,19,11,21,55,78,60,33,44,22,15,23,12,36,18,42,75,92,52,32,49,37,14,21,50,65,35,16,27,13,29,47,30,11,14,7,5];
  wave.forEach(n=>{
    const bar=document.createElement('span');
    bar.style.height=n+'%'; $('.wave').append(bar);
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
  function refresh() { render(false);showDevice(false);showMaterial(false) }
  document.addEventListener('foldsum-language',refresh);
  refresh();
})();
