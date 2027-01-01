// Choose the language before the first paint, including legacy links from the app.
(() => {
  const root = document.documentElement;
  const valid = value => ['zh', 'en'].includes(value);
  const hashLang = () => ({'#en':'en', '#zh-Hans':'zh', '#ai-en':'en', '#ai-zh-Hans':'zh'})[location.hash];
  const saved = () => { try { return localStorage.getItem('foldsum.lang') } catch { return null } };
  const query = new URLSearchParams(location.search).get('lang');
  const initial = valid(query) ? query : hashLang() || saved();
  let lang = valid(initial) ? initial : (navigator.language.startsWith('en') ? 'en' : 'zh');
  const choose = (zh, en) => lang === 'zh' ? zh : en;
  const setLang = () => {
    root.lang = choose('zh-Hans', 'en');
    try { localStorage.setItem('foldsum.lang', lang) } catch {}
  };
  setLang();
  const asset = name => 'assets/' + name + '-' + lang + '.webp';
  if (root.dataset.page === 'home') {
    const poster = document.createElement('link');
    poster.rel = 'preload';
    poster.as = 'image';
    poster.href = asset('hero');
    document.head.append(poster);
  }

  function localize() {
    document.querySelectorAll('[data-zh]').forEach(el => {
      const text = el.dataset[lang];
      if (el.matches('img')) el.alt = text;
      else if (el.matches('title')) document.title = text;
      else el.setAttribute('aria-label', text);
    });
    document.querySelectorAll('[data-art]').forEach(img => img.src = asset(img.dataset.art));
    document.querySelectorAll('a[href*=".html"]').forEach(link => {
      const url = new URL(link.href);
      if (url.origin !== location.origin) return;
      url.searchParams.set('lang', lang);
      link.setAttribute('href', url.pathname.split('/').pop() + url.search + url.hash);
    });
    document.querySelectorAll('article footer a').forEach(a => {
      const local = a.closest('article').classList.contains('zh') ? 'zh' : 'en';
      a.href = a.getAttribute('href').replace(/lang=(en|zh)/, 'lang=' + local);
    });
    document.querySelector('#nav-links [data-page="' + root.dataset.page + '"]')?.setAttribute('aria-current','page');
  }

  function switchTo(next) {
    const focus = document.activeElement;
    const visible = [...document.querySelectorAll('main > section, article > header, article > section, article > details, article > aside')]
      .filter(el => el.offsetWidth && el.getBoundingClientRect().bottom > 80)[0];
    const y = visible?.getBoundingClientRect().top;
    lang = next;
    setLang();
    const url = new URL(location.href);
    url.searchParams.set('lang', lang);
    if (hashLang()) url.hash = (url.hash.startsWith('#ai-') ? 'ai-' : '') + root.lang;
    try { history.replaceState(null, '', url) } catch {}
    localize();
    document.dispatchEvent(new Event('foldsum-language'));
    if (visible && scrollY > 40) {
      const article = visible.closest('article');
      const peer = article ? document.querySelector('article.' + lang).children[[...article.children].indexOf(visible)] : visible;
      if (peer) scrollBy({top:peer.getBoundingClientRect().top - y, behavior:'instant'});
    }
    if (focus?.offsetWidth) focus.focus({preventScroll:true});
  }

  window.Foldsum = {choose, asset, get lang() { return lang }};
  addEventListener('DOMContentLoaded', () => {
    localize();
    const header = document.querySelector('.site-header');
    const toggle = document.querySelector('#menu');
    const menu = open => {
      header.classList.toggle('expanded', open);
      toggle.setAttribute('aria-expanded', String(open));
    };
    toggle.addEventListener('click', e => {
      const opening = !header.classList.contains('expanded');
      menu(opening);
      // The links precede the toggle in Tab order. Enter the list on keyboard activation.
      if (opening && e.detail === 0) header.querySelector('#nav-links a')?.focus();
    });
    document.addEventListener('click', e => {
      if (!header.contains(e.target) || e.target.closest('a, #store')) menu(false);
    });
    document.addEventListener('focusin', e => { if (!header.contains(e.target)) menu(false) });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && header.classList.contains('expanded')) {menu(false); toggle.focus()}
    });
    document.querySelector('#language').addEventListener('click', () => switchTo(choose('en','zh')));
    window.addEventListener('hashchange', () => {
      if (hashLang() && hashLang() !== lang) switchTo(hashLang());
    });
    const dialog = document.querySelector('#availability');
    document.querySelector('#store').addEventListener('click', () => dialog.showModal());
    dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close() });
  });
})();
