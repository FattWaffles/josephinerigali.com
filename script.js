// Tabs, view switch, quotes, dialogs, play videos only while on screen.

// Testimonials: placeholders. Replace with real client quotes before launch.
const QUOTES = [
  { text: 'Client quote goes here. <b>The line you want people to remember</b> sits in dark text, the rest stays grey.', name: 'Client Name', role: 'Founder @company', mark: 'C' },
  { text: 'Second client quote goes here. <b>Highlight the result</b> they got from working with you.', name: 'Client Name', role: 'Head of Brand @company', mark: 'C' },
];

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

// tabs
$$('.tab').forEach(t => t.addEventListener('click', () => {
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
