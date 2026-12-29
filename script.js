// Tabs, view switch, dialogs, play videos only while on screen.

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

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

// hero reel (2026-12-18): plays while on screen like the tiles; a click restarts it
const reelVideo = $('.reel-video');
if (reelVideo) {
  io.observe(reelVideo);
  reelVideo.closest('.reel-media').addEventListener('click', () => { reelVideo.currentTime = 0; reelVideo.play().catch(() => {}); });
  $('.reel').classList.add('in');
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
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return window.scrollTo({ top: y, behavior: 'instant' });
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

// Opener (2026-12-27): "Josie" blurs and shrinks as the page slides over it, and the page's own
// header drops in once the opener is covered.
(() => {
  const opener = $('.opener');
  if (!opener) return;
  const stage = $('.op-stage'), name = $('.op-name'), top = $('.top');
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
})();

// The "o" in "Josie" is an eye (2026-12-28), after Josie's eye animation. At rest it is the round letter with a hard corner
// at each side, where an upper and a lower curve meet; the hole is the pupil. When it blinks only the upper lid moves: it
// drops onto the lower one, which stays still, and opens more slowly. Now and then it blinks twice.
// No blinking under reduced motion, or while the opener or the browser tab is out of sight.
(() => {
  const o = $('.op-name i:nth-child(2)'), stage = $('.op-stage');
  if (!o) return;
  // What shows of the letter: the space between the lids. The corners sit at MID, the letter's widest point, INSET % in
  // from each side of its box. up is how far the upper lid's middle stands above the corners (negative once it sags below
  // them). Each lid is a slice of an oval: arc is how much of it, near 0 a shallow bow with sharp corners, 1 a full half
  // with none. Heights are in em from the top of the letter's box, where the letter runs from .17 to .71 and the white
  // page covers it from .66.
  const N = 40, MID = .455, INSET = 3.2, LOW = .262, LOW_ARC = .93;
  const lid = (h, arc) => Array.from({ length: N + 1 }, (_, i) => {
    const u = -Math.cos(Math.PI * i / N); // -1 to 1, closer together near the corners
    const end = Math.sqrt(1 - arc * arc), bow = (Math.sqrt(1 - (arc * u) ** 2) - end) / (1 - end);
    return `${(50 + u * (50 - INSET)).toFixed(2)}% ${(MID - h * bow).toFixed(4)}em`;
  });
  const eye = (up, arc) => `polygon(${[...lid(up, arc), ...lid(-LOW, LOW_ARC).reverse()].join(',')})`;
  const open = eye(.288, .74);
  o.style.clipPath = open;
  if (!o.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const shut = eye(-.232, .92);
  const frames = [ // ms, shape
    [0, open], [100, eye(.17, .6)], [170, eye(.02, .5)], [240, shut], [300, shut],
    [400, eye(-.06, .5)], [520, eye(.09, .5)], [680, eye(.23, .65)], [840, open],
  ];
  const ms = frames[frames.length - 1][0];
  const keys = frames.map(([t, clipPath]) => ({ offset: t / ms, clipPath }));
  const blink = () => {
    if (!document.hidden && !stage.classList.contains('off'))
      o.animate(keys, { duration: ms, iterations: Math.random() < .25 ? 2 : 1 });
    setTimeout(blink, 3000 + Math.random() * 3500);
  };
  setTimeout(blink, 2000); // once the name has risen into place
})();

// Link underline (2026-12-27): remember which side the pointer came in or went out by; styles.css draws the line.
$$('.op-col a, .op-col button, .content-foot a').forEach(el => {
  const side = e => {
    const r = el.getBoundingClientRect();
    el.style.setProperty('--from', e.clientX < r.left + r.width / 2 ? 'left' : 'right');
  };
  el.addEventListener('pointerenter', side);
  el.addEventListener('pointerleave', side);
});

// Links into the page (2026-12-27): the opener's words lead to a tab (#services, #play) or open a project
// in place (#saloncentric and the rest). Also runs on load, so those addresses can be shared.
(() => {
  const go = id => {
    const item = id && work.querySelector(':scope > .item[id="' + CSS.escape(id) + '"]');
    const tab = item ? 'work' : $$('.tab').map(t => t.dataset.tab).find(t => t === id && t !== 'work');
    if (!tab) return false;
    $('.tab[data-tab="' + tab + '"]').click();
    if (item && isCols() && $('.gallery', item)) { toggle(item); return true; }
    const bar = $('.tabbar'), to = item || bar.parentElement;
    scrollToY(to.getBoundingClientRect().top + scrollY - parseFloat(getComputedStyle(bar).top) - (item ? bar.offsetHeight + 16 : 0));
    return true;
  };
  $$('.op-col a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (go(a.hash.slice(1))) { e.preventDefault(); history.replaceState(null, '', a.hash); }
  }));
  go(decodeURIComponent(location.hash.slice(1)));
})();
