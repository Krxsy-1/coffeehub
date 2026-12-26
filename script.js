const PRICE = 4.5;
const money = (n) => `$${n.toFixed(2)}`;
const $ = (selector) => document.querySelector(selector);

/* ---------- What is in each cup ----------
   Each layer is [name, share of the mug in %, colour], from the bottom up.
   The order runs from straight coffee to mostly milk, and the slider follows it. */
const COFFEE = '#3A2015', WATER = '#8A5A3C', MILK = '#EAD9C6', FOAM = '#FBF6EF', CARAMEL = '#B9702A';
const RECIPES = {
  doppio:     [['Espresso', 34, COFFEE]],
  lungo:      [['Espresso', 28, COFFEE], ['Extra water', 22, WATER]],
  americano:  [['Espresso', 32, COFFEE], ['Hot water', 52, WATER]],
  filter:     [['Coffee, chicory', 32, COFFEE], ['Hot milk', 46, MILK], ['Froth', 11, FOAM]],
  iced:       [['Caramel', 9, CARAMEL], ['Milk and ice', 51, MILK], ['Coffee', 27, COFFEE]],
  affogato:   [['Ice cream', 54, FOAM], ['Espresso', 23, COFFEE]],
  cappuccino: [['Espresso', 26, COFFEE], ['Steamed milk', 32, MILK], ['Foam', 32, FOAM]],
  dalgona:    [['Cold milk', 64, MILK], ['Whipped coffee', 24, WATER]],
  latte:      [['Espresso', 21, COFFEE], ['Steamed milk', 60, MILK], ['Foam', 9, FOAM]],
};
const COFFEES = Object.keys(RECIPES);
const itemEl = (id) => $(`.item[data-id="${id}"]`);
const nameOf = (id) => itemEl(id).querySelector('h3').textContent;

const SVG = 'http://www.w3.org/2000/svg';
function svg(tag, attrs, parent) {
  const el = document.createElementNS(SVG, tag);
  for (const key in attrs) el.setAttribute(key, attrs[key]);
  if (parent) parent.append(el);
  return el;
}

/* ---------- Big mug and slider ---------- */
const MUG = { x: 196, top: 52, width: 228, height: 268 };
const bottom = MUG.top + MUG.height;
const layerRects = [0, 1, 2].map(() =>
  svg('rect', { class: 'layer', x: MUG.x, y: MUG.top, width: MUG.width, height: MUG.height }, $('#layers')));

function drawMug(id) {
  const recipe = RECIPES[id];
  const labels = $('#layer-labels');
  labels.replaceChildren();
  let filled = 0;

  // Every rect reaches the bottom of the mug and sits behind the one below it,
  // so sliding a rect up or down is all the animation needs.
  layerRects.forEach((rect, i) => {
    const layer = recipe[i];
    if (layer) { filled += layer[1]; rect.style.fill = layer[2]; }
    rect.style.transform = `translateY(${MUG.height * (1 - (layer ? filled : 0) / 100)}px)`;
  });

  let from = 0, lastY = Infinity;
  recipe.forEach(([name, share]) => {
    const middle = bottom - (MUG.height * (from + share / 2)) / 100;
    const y = Math.min(middle, lastY - 30);
    svg('path', { class: 'leader', d: `M160 ${y}L176 ${y}L204 ${middle}` }, labels);
    svg('text', { x: 152, y: y + 7, 'text-anchor': 'end' }, labels).textContent = name;
    from += share; lastY = y;
  });
}
// Lowest layer is painted last so it stays in front.
layerRects.slice().reverse().forEach((rect) => $('#layers').append(rect));

let picked = 'cappuccino';
function pick(id) {
  picked = id;
  const name = nameOf(id);
  const photo = itemEl(id).querySelector('img');
  drawMug(id);
  $('#mix').value = COFFEES.indexOf(id);
  $('#mix').setAttribute('aria-valuetext', name);
  $('#mug-title').textContent = `${name}: ${RECIPES[id].map((l) => l[0].toLowerCase()).join(', ')}`;
  $('#pick-name').textContent = name;
  $('#pick-text').textContent = itemEl(id).querySelector('p').textContent;
  $('#pick-photo').src = `img/${id}-s.webp`;
  $('#pick-photo').style.objectPosition = photo.style.objectPosition;
  $('#pick-add').textContent = `Add ${name.toLowerCase()}`;
  const total = RECIPES[id].reduce((sum, l) => sum + l[1], 0);
  $('.filled').style.setProperty('--level', `${80 - total * 0.3}%`);
}
$('#mix').addEventListener('input', (e) => pick(COFFEES[e.target.value]));
$('#pick-add').addEventListener('click', () => add(picked));

/* ---------- Small mugs beside each coffee ---------- */
COFFEES.forEach((id) => {
  const small = svg('svg', { viewBox: '0 0 30 32' }, itemEl(id).querySelector('.mini-cup'));
  const clip = svg('clipPath', { id: `clip-${id}` }, small);
  const shape = 'M2 2H28V19A11 11 0 0 1 17 30H13A11 11 0 0 1 2 19Z';
  svg('path', { d: shape }, clip);
  const inside = svg('g', { 'clip-path': `url(#clip-${id})` }, small);
  let y = 30;
  RECIPES[id].forEach(([, share, colour]) => {
    const height = share * 0.28;
    y -= height;
    svg('rect', { x: 2, y, width: 26, height: height + 0.3, fill: colour }, inside);
  });
  svg('path', { d: shape, class: 'mini-line' }, small);
});

/* ---------- Order ---------- */
let order = {};
try { order = JSON.parse(localStorage.getItem('coffeehub-order')) || {}; } catch { /* storage is off: keep it in memory */ }
for (const id in order) if (!itemEl(id) || !(order[id] > 0)) delete order[id];
let cleared = null;
let showingTicket = false;
const dialog = $('#order');
const countAll = () => Object.values(order).reduce((a, b) => a + b, 0);

function save() {
  try { localStorage.setItem('coffeehub-order', JSON.stringify(order)); } catch { /* same */ }
  const count = countAll();
  $('#order-count').textContent = count;
  $('#order-count-text').textContent = count ? `, ${count} ${count === 1 ? 'item' : 'items'}` : ', empty';
  document.querySelectorAll('.item').forEach((item) => {
    const n = order[item.dataset.id];
    item.querySelector('.add').textContent = n ? `Add another (${n})` : `Add, ${money(PRICE)}`;
  });
}
function add(id) {
  order[id] = (order[id] || 0) + 1;
  cleared = null;
  save();
  $('#announce').textContent = `${nameOf(id)} added. ${countAll()} in your order.`;
}
function change(id, by) {
  order[id] += by;
  if (order[id] < 1) delete order[id];
  save();
  drawOrder();
  const again = $(`#order-body [data-act="${by > 0 ? 'more' : 'less'}"][data-id="${id}"]`);
  (again || $('#order-title')).focus();
}
function drawOrder() {
  const body = $('#order-body');
  const ids = Object.keys(order);
  dialog.classList.toggle('ticket', showingTicket);
  $('#order-title').textContent = showingTicket ? 'For the barista' : 'Your order';

  if (!ids.length) {
    body.innerHTML = `<p>${cleared ? 'Order cleared.' : 'Nothing here yet. Add a coffee or a dessert and it will show up in this list.'}</p>
      ${cleared ? '<button class="button" data-act="undo" type="button">Undo</button>' : ''}
      <button class="button primary" data-act="menu" type="button">See the menu</button>`;
    return;
  }
  const rows = ids.map((id) => showingTicket
    ? `<li><span class="qty">${order[id]}</span><span class="line-name">${nameOf(id)}</span></li>`
    : `<li><img src="img/${id}-s.webp" alt="" width="56" height="68">
        <span class="line-name">${nameOf(id)}</span>
        <span class="stepper">
          <button type="button" data-act="less" data-id="${id}" aria-label="One less ${nameOf(id)}">−</button>
          <span class="qty">${order[id]}</span>
          <button type="button" data-act="more" data-id="${id}" aria-label="One more ${nameOf(id)}">+</button>
        </span></li>`).join('');
  body.innerHTML = `<ul class="lines">${rows}</ul>
    <p class="total"><span>Total</span><span>${money(countAll() * PRICE)}</span></p>
    ${showingTicket
      ? `<button class="button" data-act="edit" type="button">Change the order</button>
         <button class="button" data-act="clear" type="button">Collected, clear it</button>`
      : `<button class="button primary" data-act="ticket" type="button">Show at the counter</button>
         <button class="button" data-act="clear" type="button">Clear the order</button>`}`;
}
function openOrder() { showingTicket = false; drawOrder(); dialog.showModal(); }

$('#open-order').addEventListener('click', openOrder);
$('#open-order-2').addEventListener('click', openOrder);
$('#close-order').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
dialog.addEventListener('close', () => { cleared = null; });
$('#order-body').addEventListener('click', (e) => {
  const button = e.target.closest('button');
  if (!button) return;
  const { act, id } = button.dataset;
  if (act === 'more') return change(id, 1);
  if (act === 'less') return change(id, -1);
  if (act === 'menu') { dialog.close(); $('#coffee').scrollIntoView(); return; }
  if (act === 'ticket') showingTicket = true;
  if (act === 'edit') showingTicket = false;
  if (act === 'clear') { cleared = order; order = {}; showingTicket = false; }
  if (act === 'undo') { order = cleared; cleared = null; }
  save();
  drawOrder();
  $('#order-title').focus();
});
$('#menu').addEventListener('click', (e) => {
  if (e.target.closest('.add')) add(e.target.closest('.item').dataset.id);
});

/* ---------- Search ---------- */
const search = $('#menu-search');
// Ignore doubled letters, so "cappucino" still finds the cappuccino.
const simplify = (text) => text.toLowerCase().replace(/(.)\1+/g, '$1');
function filterMenu() {
  const words = simplify(search.value.trim()).split(/\s+/).filter(Boolean);
  let found = 0;
  document.querySelectorAll('.item').forEach((item) => {
    const recipe = (RECIPES[item.dataset.id] || []).map((l) => l[0]).join(' ');
    const text = simplify(`${item.querySelector('h3').textContent} ${item.querySelector('p').textContent} ${recipe}`);
    const match = words.every((word) => text.includes(word));
    item.hidden = !match;
    if (match) found += 1;
  });
  document.querySelectorAll('#menu > section').forEach((part) => {
    part.hidden = !part.querySelector('.item:not([hidden])');
  });
  $('#menu').classList.toggle('filtering', words.length > 0);
  $('#search-status').textContent = !words.length ? ''
    : found ? `${found} ${found === 1 ? 'match' : 'matches'}`
    : `Nothing on the menu matches “${search.value.trim()}”. Try an ingredient, like milk or chocolate.`;
  // Keep the search box in view when the page gets shorter.
  if (words.length && $('.search').getBoundingClientRect().top < 68) $('.search').scrollIntoView({ behavior: 'instant' });
}
search.addEventListener('input', filterMenu);
$('#search-link').addEventListener('click', (e) => {
  e.preventDefault();
  $('.search').scrollIntoView();
  search.focus({ preventScroll: true });
});
// Coffee and Desserts links should always land on the full menu.
document.querySelectorAll('a[href="#coffee"], a[href="#desserts"]').forEach((link) =>
  link.addEventListener('click', () => { if (search.value) { search.value = ''; filterMenu(); } }));

/* ---------- Carousels ---------- */
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const glide = () => (calm.matches ? 'instant' : 'smooth');
function slideTo(track, item) {
  const inset = parseFloat(getComputedStyle(track).paddingLeft);
  track.scrollTo({ left: item.offsetLeft - track.offsetLeft - inset, behavior: glide() });
}
document.querySelectorAll('.track').forEach((track) => {
  const [back, next] = track.parentElement.querySelectorAll('.arrows button');
  const update = () => {
    back.disabled = track.scrollLeft < 8;
    next.disabled = track.scrollLeft > track.scrollWidth - track.clientWidth - 8;
  };
  const step = (dir) => track.scrollBy({ left: dir * Math.max(300, track.clientWidth * 0.7), behavior: glide() });
  back.addEventListener('click', () => step(-1));
  next.addEventListener('click', () => step(1));
  track.addEventListener('scroll', update, { passive: true });
  new ResizeObserver(update).observe(track);
});
// The icons jump to the right section and slide its carousel to the right drink.
document.querySelectorAll('.kinds a').forEach((link) => link.addEventListener('click', () => {
  const item = itemEl(link.dataset.first);
  slideTo(item.parentElement, item);
}));

/* ---------- Mark the current section in the nav ---------- */
const watcher = new IntersectionObserver((entries) => entries.forEach((entry) => {
  const link = $(`.site-header nav a[href="#${entry.target.id}"]`);
  if (entry.isIntersecting) link.setAttribute('aria-current', 'true');
  else link.removeAttribute('aria-current');
}), { rootMargin: '-30% 0px -69% 0px' });
watcher.observe($('#coffee'));
watcher.observe($('#desserts'));

save();
pick(picked);
