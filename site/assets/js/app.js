import { ART } from './art.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const isHttps = (url) => /^https:\/\//.test(url || '');
const THEMES = ['craciun', 'aniversare', 'oricand'];

async function getJSON(path) {
  const res = await fetch(path, { cache: 'no-cache' });
  if (!res.ok) throw new Error(`${path}: ${res.status}`);
  return res.json();
}

function formatDate(iso) {
  const d = new Date(`${iso}T12:00:00`);
  if (Number.isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat('ro-RO', { day: 'numeric', month: 'long', year: 'numeric' }).format(d);
}

/* ---------- Card parts ---------- */

function picture(item) {
  if (item.image) {
    return `<img class="pic" src="${esc(item.image)}" alt="${esc(item.name)}" loading="lazy" decoding="async">`;
  }
  const art = ART[item.art] || ART.gift;
  return `<svg class="pic" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${art}</svg>`;
}

function link(url, text) {
  return isHttps(url) ? `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(text)}</a>` : esc(text);
}

function options(item) {
  if (!item.options?.length) return '';
  const rows = item.options.map((o) =>
    `<li>${link(o.link, o.name)}${o.price ? `, <b>${esc(o.price)}</b>` : ''}</li>`);
  return `<ul class="options">${rows.join('')}</ul>`;
}

function colors(item) {
  if (!item.colors?.length) return '';
  const wanted = item.colors.filter((c) => !c.have);
  const owned = item.colors.filter((c) => c.have);
  const rows = wanted.map((c) =>
    `<li><i class="swatch" style="background:${esc(c.color)}"></i><span>${esc(c.name)}</span></li>`);
  return (rows.length ? `<ul class="colors">${rows.join('')}</ul>` : '') +
    (owned.length ? `<p class="have">Am deja, deci nu astea: ${esc(owned.map((c) => c.name).join(', '))}</p>` : '');
}

function card(item) {
  const buttons = [
    isHttps(item.link) && `<a class="btn pop" href="${esc(item.link)}" target="_blank" rel="noopener">Vezi linkul</a>`,
    isHttps(item.reel) && `<a class="btn" href="${esc(item.reel)}" target="_blank" rel="noopener">Vezi reelul</a>`,
  ].filter(Boolean).join('');

  return `<article class="card" id="${esc(item.id)}">
    ${picture(item)}
    ${item.top ? '<span class="top">top</span>' : ''}
    <div class="body">
      <h3>${esc(item.name)}</h3>
      ${item.price ? `<span class="price">${esc(item.price)}</span>` : ''}
      ${item.note ? `<p>${esc(item.note)}</p>` : ''}
      ${options(item)}
      ${colors(item)}
      ${buttons ? `<div class="actions">${buttons}</div>` : ''}
    </div>
  </article>`;
}

/* ---------- Page ---------- */

function renderListNav(index, current) {
  const visible = index.lists.filter((l) => !l.archived || l.id === current.id);
  const nav = $('lists');
  if (visible.length < 2) return;
  nav.innerHTML = visible.map((l) =>
    `<a href="?lista=${encodeURIComponent(l.id)}"${l.id === current.id ? ' aria-current="page"' : ''}>${esc(l.title)}</a>`).join('');
  nav.hidden = false;
}

function renderItems(items) {
  const visible = items.filter((i) => !i.hidden);
  const categories = [...new Set(visible.map((i) => i.category))];
  let active = 'Toate';

  const draw = () => {
    $('categories').innerHTML = (categories.length > 1 ? ['Toate', ...categories] : []).map((c) =>
      `<button class="chip" type="button" aria-pressed="${c === active}" data-category="${esc(c)}">${esc(c)}</button>`).join('');

    // "Toate" opens with a "Top" section holding every top item; those items are then
    // left out of their categories so nothing shows twice. A single category tab lists
    // all of its items, top ones first.
    const all = active === 'Toate';
    const tops = visible.filter((i) => i.top);
    const topSection = all && tops.length && categories.length > 1;
    const sections = [];
    if (topSection) sections.push(['Top', tops]);
    for (const c of categories) {
      if (!all && c !== active) continue;
      const inCategory = visible.filter((i) => i.category === c && !(topSection && i.top));
      if (inCategory.length) sections.push([c, [...inCategory.filter((i) => i.top), ...inCategory.filter((i) => !i.top)]]);
    }

    $('list').innerHTML = sections.map(([title, list]) => `<section style="--n:${Math.min(4, list.length)}">
        <h2>${esc(title)}</h2>
        <div class="grid">${list.map(card).join('')}</div>
      </section>`).join('') || '<p class="status">Lista e goală deocamdată.</p>';
  };

  $('categories').addEventListener('click', (e) => {
    const button = e.target.closest('[data-category]');
    if (!button) return;
    active = button.dataset.category;
    draw();
  });
  draw();
}

async function main() {
  const index = await getJSON('data/lists.json');
  const requested = new URLSearchParams(location.search).get('lista');
  const meta = index.lists.find((l) => l.id === (requested || index.default));

  if (!meta) {
    $('list').innerHTML = `<p class="status">Nu găsesc lista asta. <a href="./">Vezi lista principală</a>.</p>`;
    return;
  }

  const list = await getJSON(`data/lists/${meta.id}.json`);
  const owner = index.owner || 'Iasmi';

  document.documentElement.dataset.theme = THEMES.includes(meta.theme) ? meta.theme : 'oricand';
  document.title = `${meta.title} · Wishlist ${owner}`;
  $('title').textContent = `Wishlist ${owner}`;
  $('subtitle').textContent = meta.intro ? `${meta.title}. ${meta.intro}` : meta.title;
  if (list.updated) $('updated').textContent = `Actualizată pe ${formatDate(list.updated)}.`;

  renderListNav(index, meta);
  renderItems(list.items || []);

  if (location.hash) document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView();
}

main().catch((err) => {
  console.error(err);
  $('list').innerHTML = '<p class="status">Nu s-a putut încărca lista. Reîncarcă pagina.</p>';
});
