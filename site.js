// Shared behaviour for every page. Each block checks that its elements exist.
const $ = id => document.getElementById(id);

// Footer year
const yr = $('yr'); if (yr) yr.textContent = new Date().getFullYear();

// Nav scroll
const nav = $('nav');
if (nav) window.addEventListener('scroll', () => nav.classList.toggle('scrolled', scrollY > 60), { passive: true });

// Hero image crossfade
const heroImgs = document.querySelectorAll('.hero-img');
if (heroImgs.length > 1) {
  let hi = 0;
  setInterval(() => {
    heroImgs[hi].classList.remove('active');
    hi = (hi + 1) % heroImgs.length;
    heroImgs[hi].classList.add('active');
  }, 5000);
}

// Mobile drawer
const burger = $('burger'), drawer = $('drawer'), ov = $('ov'), dc = $('dc');
function cd() { drawer.classList.remove('open'); ov.classList.remove('open'); }
if (burger) {
  burger.onclick = () => { drawer.classList.add('open'); ov.classList.add('open'); };
  dc.onclick = cd; ov.onclick = cd;
  drawer.querySelectorAll('a').forEach(a => a.addEventListener('click', cd));
}

// Scroll reveal
const obs = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) e.target.classList.add('visible'); }), { threshold: .1, rootMargin: '0px 0px -30px 0px' });
document.querySelectorAll('.reveal').forEach(el => obs.observe(el));

// Gallery: show a tidy first set, expand on request
const galGrid = $('galGrid'), galToggle = $('galToggle');
if (galGrid && galToggle) {
  galToggle.addEventListener('click', () => {
    const open = galGrid.classList.toggle('collapsed') === false;
    galToggle.setAttribute('aria-expanded', open);
    galToggle.textContent = open ? 'Show fewer photos' : 'View all ' + galToggle.dataset.count + ' photos';
    if (!open) galGrid.scrollIntoView({ block: 'start' });
  });
}

// Gallery lightbox
const lb = $('lb');
if (lb) {
  const gis = document.querySelectorAll('.gi'), lbImg = $('lbImg'), lbC = $('lbC');
  const srcs = Array.from(document.querySelectorAll('.gi img')).map(i => i.src);
  let li = 0;
  gis.forEach((g, i) => g.addEventListener('click', () => { li = i; lbImg.src = srcs[i]; lbC.textContent = (i + 1) + ' / ' + srcs.length; lb.classList.add('open'); }));
  $('lbX').onclick = () => lb.classList.remove('open');
  $('lbP').onclick = () => { li = (li - 1 + srcs.length) % srcs.length; lbImg.src = srcs[li]; lbC.textContent = (li + 1) + ' / ' + srcs.length; };
  $('lbN').onclick = () => { li = (li + 1) % srcs.length; lbImg.src = srcs[li]; lbC.textContent = (li + 1) + ' / ' + srcs.length; };
  lb.addEventListener('click', e => { if (e.target === lb) lb.classList.remove('open'); });
  document.addEventListener('keydown', e => { if (!lb.classList.contains('open')) return; if (e.key === 'Escape') lb.classList.remove('open'); if (e.key === 'ArrowLeft') $('lbP').click(); if (e.key === 'ArrowRight') $('lbN').click(); });

  // Swipe left/right in the lightbox
  let tx = 0, ty = 0;
  lb.addEventListener('touchstart', e => { tx = e.changedTouches[0].clientX; ty = e.changedTouches[0].clientY; }, { passive: true });
  lb.addEventListener('touchend', e => { const dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty; if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.5) $(dx < 0 ? 'lbN' : 'lbP').click(); }, { passive: true });
}

// Touch support for menu tiles on mobile
document.querySelectorAll('.menu-tile').forEach(tile => {
  tile.addEventListener('touchstart', () => tile.classList.add('touched'), { passive: true });
  tile.addEventListener('touchend', () => setTimeout(() => tile.classList.remove('touched'), 600), { passive: true });
});

// Booking modal
const bk = $('bk'), bkFrame = $('bkFrame');
function openBk(url) { const target = url || bkFrame.dataset.src; if (bkFrame.getAttribute('src') !== target) bkFrame.src = target; bk.classList.add('open'); document.body.style.overflow = 'hidden'; }
function closeBk() { bk.classList.remove('open'); document.body.style.overflow = ''; }
document.addEventListener('click', e => {
  const b = e.target.closest('[data-book]'); if (!b) return;
  e.preventDefault(); if (drawer) cd();
  if (window.openBooking) window.openBooking({ date: b.dataset.bookDate, label: b.dataset.bookLabel }); else openBk();
});
window.openWidgetBooking = openBk;   // fallback: the original ResDiary form
$('bkX').onclick = closeBk;
bk.addEventListener('click', e => { if (e.target === bk) closeBk(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && bk.classList.contains('open')) closeBk(); });

// Enquiry popup (catering)
const enq = $('enquire-modal');
if (enq) {
  document.querySelectorAll('[data-enquire]').forEach(b => b.addEventListener('click', () => enq.classList.add('open')));
  enq.addEventListener('click', e => { if (e.target === enq || e.target.hasAttribute('data-close')) enq.classList.remove('open'); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') enq.classList.remove('open'); });
}

// Dialog focus management: move focus in on open, trap Tab, restore on close
(function () {
  const dialogs = [bk, document.getElementById('book-modal'), enq, lb].filter(Boolean), FOCUSABLE = 'a[href],button:not([disabled]),iframe,[tabindex]:not([tabindex="-1"])';
  let last = null;
  const openOne = () => dialogs.find(d => d.classList.contains('open'));
  dialogs.forEach(d => {
    if (!d.hasAttribute('aria-modal')) d.setAttribute('aria-modal', 'true');
    let was = false;
    new MutationObserver(() => {
      const is = d.classList.contains('open');
      if (is && !was) { last = document.activeElement; const f = d.querySelector(FOCUSABLE); if (f) f.focus(); }
      if (!is && was && last && document.body.contains(last)) { last.focus(); last = null; }
      was = is;
    }).observe(d, { attributes: true, attributeFilter: ['class'] });
  });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Tab') return;
    const d = openOne(); if (!d) return;
    const f = d.querySelectorAll(FOCUSABLE); if (!f.length) return;
    const first = f[0], end = f[f.length - 1];
    if (!d.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
    else if (e.shiftKey && document.activeElement === first) { e.preventDefault(); end.focus(); }
    else if (!e.shiftKey && document.activeElement === end) { e.preventDefault(); first.focus(); }
  });
})();

// "We've updated our online ordering" notice: shown for 15 seconds, then the visitor is taken to the ordering site
// (once per browser session; later clicks go straight through)
(function () {
  const ORDER = 'veerdhara.3s-pos.com', SECONDS = 15;
  let box = null, timer = null, last = null;
  const seen = () => { try { return sessionStorage.getItem('orderNotice') === '1'; } catch (e) { return false; } };
  const mark = () => { try { sessionStorage.setItem('orderNotice', '1'); } catch (e) {} };
  function build() {
    box = document.createElement('div');
    box.className = 'modal'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-labelledby', 'ordn-t');
    box.innerHTML = '<div class="modal-box"><button class="modal-x" data-close aria-label="Stay on this page">&times;</button>' +
      '<div class="sec-label" style="justify-content:center">Online Ordering</div>' +
      '<h3 id="ordn-t">We&rsquo;ve updated our online ordering</h3>' +
      '<p>Order direct from Veer Dhara and get <strong>rice, naan or roti for just 1p</strong> with every main dish ordered online.</p>' +
      '<p class="ordn-note">You will need to register as a new customer, but only <u>once</u>.</p>' +
      '<p class="ordn-sub">Already registered on our new online ordering? Just log in, no need to register again.</p>' +
      '<div class="ordn-bar" aria-hidden="true"><i></i></div>' +
      '<a class="btn-p" id="ordn-go">Order Now</a></div>';
    document.body.appendChild(box);
    box.addEventListener('click', e => { if (e.target === box || e.target.hasAttribute('data-close')) close(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && box.classList.contains('open')) close(); });
    // coming back with the Back button should not leave the notice open
    window.addEventListener('pageshow', e => { if (e.persisted && box.classList.contains('open')) close(true); });
  }
  function go(href) { mark(); location.href = href; }
  function open(href) {
    if (!box) build();
    const link = box.querySelector('#ordn-go'); link.href = href;
    link.onclick = e => { e.preventDefault(); clearTimeout(timer); go(href); };
    const bar = box.querySelector('.ordn-bar i');
    bar.style.animation = 'none'; void bar.offsetWidth; bar.style.animation = 'ordn-fill ' + SECONDS + 's linear forwards';
    last = document.activeElement; box.classList.add('open'); link.focus({ preventScroll: true });
    clearTimeout(timer); timer = setTimeout(() => go(href), SECONDS * 1000);
  }
  function close(keepFocus) {
    clearTimeout(timer); box.classList.remove('open');
    if (!keepFocus && last && document.body.contains(last)) last.focus();
  }
  document.addEventListener('click', e => {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest && e.target.closest('a[href]');
    if (!a || a.hostname !== ORDER || seen()) return;
    e.preventDefault(); open(a.href);
  });
})();

// Christmas snow: soft falling snow with depth from 1 Dec to 2 Jan each year (add ?snow=1 to any page to preview out of season).
// Three layers (far, middle, near) drift on a slow shared breeze; a few near flakes are crystals. Skipped for visitors who ask
// their device for reduced motion; pauses when the tab is hidden.
(function () {
  const now = new Date(), m = now.getMonth(), d = now.getDate();
  const season = m === 11 || (m === 0 && d <= 2), forced = /[?&]snow=1/.test(location.search);
  if (!(season || forced)) return;
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches && !forced) return;
  const cv = document.createElement('canvas');
  cv.setAttribute('aria-hidden', 'true');
  cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:90';
  document.body.appendChild(cv);
  const ctx = cv.getContext('2d');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  let w = 0, h = 0, flakes = [], raf = 0, last = 0, wind = 0;

  // pre-drawn soft flake sprite (a white blob that fades out at the edge), so each frame is just drawImage
  function soft(sizePx, core) {
    const c = document.createElement('canvas'); c.width = c.height = sizePx;
    const g = c.getContext('2d'), r = sizePx / 2, grad = g.createRadialGradient(r, r, 0, r, r, r);
    grad.addColorStop(0, 'rgba(255,255,255,1)'); grad.addColorStop(core, 'rgba(255,255,255,.85)'); grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad; g.fillRect(0, 0, sizePx, sizePx); return c;
  }
  // pre-drawn six-armed crystal
  function crystal(sizePx) {
    const c = document.createElement('canvas'); c.width = c.height = sizePx;
    const g = c.getContext('2d'), r = sizePx / 2;
    g.translate(r, r); g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineCap = 'round'; g.lineWidth = Math.max(1.2, sizePx / 22);
    for (let i = 0; i < 6; i++) {
      g.save(); g.rotate(i * Math.PI / 3);
      g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -r * .86); g.stroke();
      for (const k of [.38, .62]) {
        g.beginPath(); g.moveTo(0, -r * k); g.lineTo(-r * .2, -r * (k + .17)); g.moveTo(0, -r * k); g.lineTo(r * .2, -r * (k + .17)); g.stroke();
      }
      g.restore();
    }
    return c;
  }
  const sprites = { far: soft(24, .35), mid: soft(40, .3), near: soft(96, .12), xtal: crystal(96) };
  const LAYERS = [
    { k: 'far',  share: .45, size: [3, 5],   speed: [.5, .9],  alpha: [.35, .6] },
    { k: 'mid',  share: .38, size: [7, 12],  speed: [.9, 1.5], alpha: [.5, .8] },
    { k: 'near', share: .17, size: [16, 34], speed: [1.6, 2.6], alpha: [.35, .6] }
  ];
  const rnd = (a, b) => a + Math.random() * (b - a);
  function make(L, anywhere) {
    const crystalFlake = L.k === 'near' && Math.random() < .3;
    return { L, x: Math.random() * (w + 80) - 40, y: anywhere ? Math.random() * h : rnd(-60, -10),
      size: crystalFlake ? rnd(20, 34) : rnd(L.size[0], L.size[1]), vy: rnd(L.speed[0], L.speed[1]),
      a: rnd(L.alpha[0], L.alpha[1]) * (crystalFlake ? 1.4 : 1), ph: Math.random() * 6.28, sw: rnd(.4, 1.1),
      rot: Math.random() * 6.28, spin: rnd(-.012, .012), crystal: crystalFlake };
  }
  function size() {
    w = innerWidth; h = innerHeight; cv.width = w * dpr; cv.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const total = Math.round(Math.min(160, Math.max(50, w / 9)));
    flakes = []; LAYERS.forEach(L => { for (let i = 0, n = Math.round(total * L.share); i < n; i++) flakes.push(make(L, true)); });
  }
  function frame(t) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(48, t - (last || t)) / 16.7; last = t;
    wind = Math.sin(t / 5200) * .55 + Math.sin(t / 1900) * .18;          // slow shared breeze
    ctx.clearRect(0, 0, w, h);
    for (const f of flakes) {
      f.ph += .018 * f.sw * dt;
      f.y += f.vy * dt;
      f.x += (Math.sin(f.ph) * .35 + wind * (f.size / 14 + .3)) * dt;
      f.rot += f.spin * dt;
      if (f.y > h + 40) Object.assign(f, make(f.L, false));
      if (f.x < -60) f.x = w + 50; else if (f.x > w + 60) f.x = -50;
      ctx.globalAlpha = f.a;
      if (f.crystal) {
        ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.rot); ctx.drawImage(sprites.xtal, -f.size / 2, -f.size / 2, f.size, f.size); ctx.restore();
      } else {
        ctx.drawImage(sprites[f.L.k], f.x - f.size / 2, f.y - f.size / 2, f.size, f.size);
      }
    }
    ctx.globalAlpha = 1;
  }
  size(); addEventListener('resize', size);
  raf = requestAnimationFrame(frame);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else if (!raf) { last = 0; raf = requestAnimationFrame(frame); }
  });
})();

// Christmas extras (all switch themselves off after 2 Jan; add ?xmas=1 to any page to preview out of season):
//  - a Santa hat on the logo, 1 Dec to 2 Jan
//  - a one-off greeting on the home page, 20 Dec to 2 Jan, once per browser session
(function () {
  const now = new Date(), m = now.getMonth(), d = now.getDate(), y = now.getFullYear();
  const forced = /[?&]xmas=1/.test(location.search);
  const hatSeason = m === 11 || (m === 0 && d <= 2);
  if (hatSeason || forced) document.documentElement.classList.add('xmas');

  const onHome = /\/(index\.html)?$/.test(location.pathname);
  const greetSeason = (m === 11 && d >= 20) || (m === 0 && d <= 2);
  if (!onHome || !(greetSeason || forced)) return;
  try { if (sessionStorage.getItem('xmasGreet') === '1' && !forced) return; } catch (e) {}
  const beforeNye = m === 11 && d <= 26 || forced;       // Merry Christmas + New Year's Eve booking, then Happy New Year
  const nyeYear = m === 0 ? y - 1 : y;
  setTimeout(() => {
    if (document.querySelector('.modal.open')) return;
    const box = document.createElement('div');
    box.className = 'modal open xm-greet'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-labelledby', 'xmg-t');
    box.innerHTML = '<div class="modal-box"><button class="modal-x" data-close aria-label="Close">&times;</button>' +
      '<svg class="xm-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2v20M4.9 7l14.2 10M19.1 7L4.9 17"/><path d="M12 5l-2-2M12 5l2-2M12 19l-2 2M12 19l2 2M7 8.5H4M7 8.5V5.5M17 15.5h3M17 15.5v3M17 8.5h3M17 8.5V5.5M7 15.5H4M7 15.5v3"/></svg>' +
      '<div class="sec-label" style="justify-content:center">' + (beforeNye ? 'Season&rsquo;s Greetings' : 'Happy New Year') + '</div>' +
      '<h3 id="xmg-t">' + (beforeNye ? 'Merry Christmas from all of us at Veer Dhara' : 'Wishing you a happy and healthy New Year') + '</h3>' +
      '<p>' + (beforeNye ? 'Thank you for being part of our year. ' + (m === 11 && d <= 25 || forced ? 'We are open as usual, except <b>Christmas Day evening, when we are closed</b>. ' : '') + 'Join us to see in the New Year with our special New Year&rsquo;s Eve menu.'
                          : 'Thank you for celebrating with us. We look forward to welcoming you in the year ahead.') + '</p>' +
      (beforeNye ? '<a class="btn-p" href="#" data-book data-book-date="' + nyeYear + '-12-31" data-book-label="New Year&rsquo;s Eve">Book New Year&rsquo;s Eve</a>'
                 : '<a class="btn-p" href="#" data-book>Book a Table</a>') +
      '</div>';
    document.body.appendChild(box);
    try { sessionStorage.setItem('xmasGreet', '1'); } catch (e) {}
    const close = () => { clearTimeout(auto); box.remove(); };
    const auto = setTimeout(close, 10000);   // disappears by itself after 10 seconds
    box.addEventListener('click', e => { if (e.target === box || e.target.hasAttribute('data-close') || e.target.closest('[data-book]')) close(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); }, { once: true });
  }, 1500);
})();
