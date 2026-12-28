// Tabs, view switch, quotes, dialogs, play videos only while on screen.

// Testimonials: placeholders. Replace with real client quotes before launch.
const QUOTES = [
  { text: 'Client quote goes here. <b>The line you want people to remember</b> sits in dark text, the rest stays grey.', name: 'Client Name', role: 'Founder @company', mark: 'C' },
  { text: 'Second client quote goes here. <b>Highlight the result</b> they got from working with you.', name: 'Client Name', role: 'Head of Brand @company', mark: 'C' },
];

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

// splash: kraig.design's preloader timing. Waits for fonts and the media on the first screen,
// shows at least 900ms, gives up after 8s, eases the count toward the real progress, then fades out in 600ms.
(() => {
  const pl = $('[data-preloader]');
  if (!pl) return;
  const bar = $('.pl-bar', pl), num = $('.pl-num', pl), clip = $('.pl-video', pl);
  const MIN = 900, MAX = 8000, FADE = 600, t0 = performance.now();
  let target = 0, shown = 0, ready = false, leaving = false;
  // The Oblique opening (2026-12-18) plays once before the splash lifts. It counts as done when it ends, fails,
  // cannot start within 1.5s, under reduced motion, after MAX, or when the visitor clicks or presses a key.
  let clipDone = !clip || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const endClip = () => { clipDone = true; };
  if (clip && !clipDone) {
    clip.addEventListener('ended', endClip, { once: true });
    clip.addEventListener('error', endClip, { once: true });
    clip.play().catch(endClip);
    setTimeout(() => { if (clip.currentTime === 0) endClip(); }, 1500);
    setTimeout(endClip, MAX);
    pl.addEventListener('click', endClip);
    addEventListener('keydown', endClip, { once: true });
  }
  const finish = () => { if (ready) return; ready = true; target = 1; };
  const onScreen = el => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.top < innerHeight && r.bottom > 0; };
  const loaded = el => el instanceof HTMLImageElement
    ? (el.complete ? Promise.resolve() : new Promise(r => { el.addEventListener('load', r, { once: true }); el.addEventListener('error', r, { once: true }); }))
    : (el.readyState >= 2 ? Promise.resolve() : new Promise(r => { el.addEventListener('loadeddata', r, { once: true }); el.addEventListener('error', r, { once: true }); }));
  requestAnimationFrame(() => requestAnimationFrame(() => {
    const media = $$('img, video').filter(el => !el.closest('[data-preloader], .reel') && onScreen(el));
    const jobs = [document.fonts ? document.fonts.ready : Promise.resolve(), ...media.map(loaded)];
    let done = 0;
    const tick = () => { done += 1; target = Math.max(target, done / jobs.length * 0.9); };
    jobs.forEach(j => j.then(tick, tick));
    Promise.all(jobs).then(() => setTimeout(finish, Math.max(0, MIN - (performance.now() - t0))));
    setTimeout(finish, MAX);
  }));
  const frame = () => {
    const goal = target * 100;
    shown = Math.min(goal, shown + Math.max(0.6, (goal - shown) * 0.12));
    const n = Math.round(shown);
    bar.style.transform = `scaleX(${shown / 100})`;
    num.textContent = String(n).padStart(2, '0') + '%';
    pl.setAttribute('aria-valuenow', n);
    if (ready && shown >= 100 && clipDone && !leaving) {
      leaving = true;
      pl.classList.add('done');
      const reel = $('.reel'); if (reel) reel.classList.add('in');
      document.documentElement.classList.remove('is-loading');
      setTimeout(() => pl.remove(), FADE);
      return;
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
})();

// tabs
$$('.tab').forEach(t => t.addEventListener('click', () => {
  closeAll(); pill.hide();
  $$('.tab').forEach(x => x.classList.toggle('on', x === t));
  $$('.panel').forEach(p => p.classList.toggle('on', p.dataset.panel === t.dataset.tab));
  const isGrid = ['work', 'play'].includes(t.dataset.tab);
  $('.views').style.visibility = isGrid ? 'visible' : 'hidden';
  const bar = $('.tabbar');
  const y = bar.parentElement.getBoundingClientRect().top + scrollY - parseFloat(getComputedStyle(bar).top);
  if (scrollY > y) scrollTo({ top: y, behavior: 'smooth' });
  watchVideos();
}));

// rows / columns
$$('.view').forEach(v => v.addEventListener('click', () => {
  $$('.view').forEach(x => x.classList.toggle('on', x === v));
  $$('.grid').forEach(g => { g.classList.toggle('rows', v.dataset.view === 'rows'); g.classList.toggle('cols', v.dataset.view === 'cols'); });
  closeAll(); setFrames();
}));

// quotes
let qi = 0;
function showQuote() {
  const q = QUOTES[qi];
  $('#q-text').innerHTML = '“' + q.text + '”';
  $('#q-name').textContent = q.name;
  $('#q-role').textContent = q.role;
  $('#q-logo').textContent = q.mark;
}
$$('[data-q]').forEach(b => b.addEventListener('click', () => {
  qi = (qi + Number(b.dataset.q) + QUOTES.length) % QUOTES.length; showQuote();
}));
showQuote();

// dialogs
$$('[data-open]').forEach(b => b.addEventListener('click', () => $('#' + b.dataset.open).showModal()));
$$('[data-close]').forEach(b => b.addEventListener('click', () => b.closest('dialog').close()));
$$('dialog').forEach(d => d.addEventListener('click', e => { if (e.target === d) d.close(); }));

// videos: play in view, pause out of view
const io = new IntersectionObserver(entries => entries.forEach(e => {
  const v = e.target;
  if (e.isIntersecting) { if (v.preload === 'none') v.preload = 'auto'; v.play().catch(() => {}); }
  else v.pause();
}), { rootMargin: '200px 0px' });
function watchVideos() { $$('.panel.on video').forEach(v => io.observe(v)); }
watchVideos();

// hero reel (2026-12-18): plays while on screen like the tiles; a click restarts it from the Oblique opening
const reelVideo = $('.reel-video');
if (reelVideo) {
  io.observe(reelVideo);
  reelVideo.closest('.reel-media').addEventListener('click', () => { reelVideo.currentTime = 0; reelVideo.play().catch(() => {}); });
  if (!$('[data-preloader]')) $('.reel').classList.add('in');
}

// Open a project in place, as on kraig.design. In columns view a tile with a gallery is a button:
// a View / Close label follows the mouse, a click spans the tile across both columns while the
// other tiles glide to their new places (GSAP Flip, 0.9s power3.inOut), the gallery rises in
// (0.7s, 0.06s apart, after 0.3s) and the page scrolls to the project. One project open at a time.
const work = $('[data-panel="work"]');
const hasFlip = window.gsap && window.Flip;
if (hasFlip) gsap.registerPlugin(Flip);
const isCols = () => work.classList.contains('cols');
const frames = () => $$(':scope > .item', work).filter(i => $('.gallery', i)).map(i => $(':scope > .media', i));

function setFrames() {
  frames().forEach(f => {
    const open = f.parentElement.classList.contains('open');
    if (isCols()) {
      f.setAttribute('data-view-frame', ''); f.setAttribute('role', 'button'); f.tabIndex = 0;
      f.setAttribute('aria-expanded', open); f.setAttribute('aria-label', open ? 'Close project' : 'View project');
    } else {
      ['data-view-frame', 'role', 'tabindex', 'aria-expanded', 'aria-label'].forEach(a => f.removeAttribute(a));
    }
  });
}
function closeAll() { $$('.item.open', work).forEach(i => i.classList.remove('open')); setFrames(); }

const pill = (() => {
  const el = document.createElement('div');
  el.className = 'view-pill'; el.setAttribute('aria-hidden', 'true'); el.innerHTML = '<span>View</span>';
  document.body.appendChild(el);
  const span = $('span', el);
  let mx, my, shown = false;
  if (window.gsap) { mx = gsap.quickTo(el, 'x', { duration: .35, ease: 'power3.out' }); my = gsap.quickTo(el, 'y', { duration: .35, ease: 'power3.out' }); }
  return {
    move(x, y, text) {
      if (!shown && window.gsap) gsap.set(el, { x, y });
      if (mx) { mx(x); my(y); } else el.style.transform = `translate(${x}px,${y}px)`;
      span.textContent = text; el.classList.add('on'); shown = true;
    },
    text(t) { span.textContent = t; },
    hide() { el.classList.remove('on'); shown = false; },
  };
})();

function scrollToY(y, ms = 900) {
  const from = scrollY, d = y - from, t0 = performance.now();
  if (Math.abs(d) < 2) return;
  const step = now => {
    const p = Math.min(1, (now - t0) / ms), e = 1 - Math.pow(1 - p, 3);
    window.scrollTo({ top: from + d * e, behavior: 'instant' });
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

function toggle(item) {
  const items = $$(':scope > .item', work);
  const opening = !item.classList.contains('open');
  const state = hasFlip ? Flip.getState(items) : null;
  const h = work.offsetHeight;
  items.forEach(i => i.classList.toggle('open', i === item && opening));
  setFrames();
  // measure the new place before Flip moves the tiles back to their old spots to animate from
  const bar = $('.tabbar');
  const top = item.getBoundingClientRect().top + scrollY - parseFloat(getComputedStyle(bar).top) - bar.offsetHeight - 16;
  if (hasFlip) {
    work.style.height = Math.max(h, work.offsetHeight) + 'px';
    items.forEach(i => (i.style.overflow = 'hidden'));
    Flip.from(state, {
      targets: items, duration: .9, ease: 'power3.inOut', absolute: true,
      onComplete: () => { work.style.height = ''; items.forEach(i => (i.style.overflow = '')); },
    });
    if (opening) gsap.from($$('.gallery > *', item), { opacity: 0, y: 32, duration: .7, ease: 'power2.out', stagger: .06, delay: .3 });
  }
  if (opening || top < scrollY) scrollToY(top);
}

let pointer = null;
const updatePill = (x, y, target) => {
  const f = target && target.closest && target.closest('[data-view-frame]');
  if (!f) return pill.hide();
  pill.move(x, y, f.getAttribute('aria-expanded') === 'true' ? 'Close' : 'View');
};
work.addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse') return;
  pointer = { x: e.clientX, y: e.clientY };
  updatePill(e.clientX, e.clientY, e.target);
});
work.addEventListener('pointerleave', () => { pointer = null; pill.hide(); });
// scrolling moves the page under a still mouse, so check again what is under it
addEventListener('scroll', () => { if (pointer) updatePill(pointer.x, pointer.y, document.elementFromPoint(pointer.x, pointer.y)); }, { passive: true });
work.addEventListener('click', e => {
  const f = e.target.closest('[data-view-frame]');
  if (!f) return;
  pill.text(f.getAttribute('aria-expanded') === 'true' ? 'View' : 'Close');
  toggle(f.parentElement);
});
work.addEventListener('keydown', e => {
  const f = e.target.closest('[data-view-frame]');
  if (!f || (e.key !== 'Enter' && e.key !== ' ')) return;
  e.preventDefault(); toggle(f.parentElement);
});
setFrames();

// Opener (2026-12-27): "Josie" blurs and shrinks as the page slides over it, the page's own header
// drops in once the opener is covered, and the mouse leaves a trail of work across the first screen.
(() => {
  const opener = $('.opener');
  if (!opener) return;
  const stage = $('.op-stage'), name = $('.op-name'), trail = $('.op-trail'), top = $('.top');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let queued = false;
  const update = () => {
    queued = false;
    const h = opener.offsetHeight, p = Math.min(1, Math.max(0, scrollY / h));
    stage.classList.toggle('off', p >= 1);
    top.classList.toggle('show', scrollY >= h - 2);
    if (still) return;
    name.style.filter = p > 0 ? `blur(${(15 * p).toFixed(2)}px)` : '';
    name.style.transform = p > 0 ? `scale(${(1 - 0.3 * p).toFixed(4)})` : '';
  };
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue);
  update();

  if (still || !matchMedia('(hover: hover)').matches) return;
  const files = ['01-saloncentric-july', '02-slopdate-hearts', '03-foodkick-apple', '04-profitmind-mark', '05-brewdr-strawberry',
    '06-robin-egg', '07-saloncentric-texts', '08-slopdate-bubble', '09-profitmind-billboard', '10-saloncentric-october'].map(f => `media/hero/${f}.webp`);
  files.forEach(f => { new Image().src = f; });
  const STEP = 90, HOLD = 500; // px of mouse travel between pictures, ms each one stays
  let n = 0, last = null;
  const drop = (x, y) => {
    const img = new Image();
    img.src = files[n++ % files.length]; img.alt = '';
    trail.appendChild(img);
    const at = `translate(${x}px,${y}px) translate(-50%,-50%)`, easing = 'cubic-bezier(.22,1,.36,1)';
    img.animate([{ opacity: 0, transform: `${at} scale(.6) rotateX(40deg)` }, { opacity: 1, transform: `${at} scale(1) rotateX(0deg)` }], { duration: 450, easing, fill: 'both' });
    setTimeout(() => {
      img.animate([{ opacity: 1, transform: `${at} scale(1)` }, { opacity: 0, transform: `${at} translateY(24px) scale(.8)` }], { duration: 450, easing: 'ease-in', fill: 'forwards' })
        .finished.then(() => img.remove(), () => img.remove());
    }, HOLD);
  };
  addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || document.documentElement.classList.contains('is-loading') || !stage.contains(e.target)) { last = null; return; }
    if (last && Math.hypot(e.clientX - last.x, e.clientY - last.y) < STEP) return;
    if (last) drop(e.clientX, e.clientY);
    last = { x: e.clientX, y: e.clientY };
  }, { passive: true });
})();
