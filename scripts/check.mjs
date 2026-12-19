// Validates the wishlist data before publishing. Runs locally and in GitHub Actions.
// Usage: node scripts/check.mjs
// Exits with code 1 on errors, so a broken list never goes live.

import { readFileSync, existsSync, statSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ART } from '../site/assets/js/art.js';

const SITE = join(dirname(fileURLToPath(import.meta.url)), '..', 'site');
const THEMES = ['craciun', 'aniversare', 'oricand'];
const ID = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const COLOR = /^#[0-9a-f]{6}$/i;
const ITEM_KEYS = ['id', 'name', 'category', 'price', 'note', 'image', 'art', 'link', 'reel', 'top', 'options', 'colors', 'hidden', 'todo'];
const IMAGE_MAX = 400 * 1024;

const errors = [];
const warnings = [];
const err = (where, msg) => errors.push(`${where}: ${msg}`);
const warn = (where, msg) => warnings.push(`${where}: ${msg}`);

function readJSON(path) {
  try {
    return JSON.parse(readFileSync(path, 'utf8'));
  } catch (e) {
    err(path.replace(SITE + '/', ''), `invalid JSON (${e.message})`);
    return null;
  }
}

const isText = (v) => typeof v === 'string' && v.trim() !== '';
const checkUrl = (where, url) => {
  if (url !== undefined && !/^https:\/\/\S+$/.test(url)) err(where, `invalid link, must start with https:// (${url})`);
};

const usedImages = new Set();

function checkItem(item, where, ids) {
  if (!item || typeof item !== 'object') return err(where, 'not an object');
  for (const key of Object.keys(item)) if (!ITEM_KEYS.includes(key)) err(where, `unknown field "${key}"`);
  if (!ID.test(item.id ?? '')) err(where, `missing or invalid "id" (lowercase letters, digits and hyphens only)`);
  else if (ids.has(item.id)) err(where, `duplicate "id": ${item.id}`);
  else ids.add(item.id);
  where = `${where} (${item.id})`;

  if (!isText(item.name)) err(where, 'missing "name"');
  if (!isText(item.category)) err(where, 'missing "category"');
  for (const key of ['price', 'note', 'todo']) {
    if (item[key] !== undefined && typeof item[key] !== 'string') err(where, `"${key}" must be a string`);
  }
  for (const key of ['top', 'hidden']) {
    if (item[key] !== undefined && typeof item[key] !== 'boolean') err(where, `"${key}" must be true or false`);
  }
  checkUrl(where, item.link);
  checkUrl(where, item.reel);

  if (item.image !== undefined) {
    const path = join(SITE, item.image);
    if (!/^images\/[a-z0-9-]+\.(jpg|png|webp)$/.test(item.image)) err(where, `"image" must look like images/<name>.jpg (${item.image})`);
    else if (!existsSync(path)) err(where, `photo not found: site/${item.image}`);
    else {
      usedImages.add(item.image);
      if (statSync(path).size > IMAGE_MAX) warn(where, `photo is over 400 KB; shrink it with scripts/image.py`);
    }
    if (item.art !== undefined) warn(where, '"art" is ignored when "image" is set');
  }
  if (item.art !== undefined && !(item.art in ART)) err(where, `unknown "art": ${item.art}. Available: ${Object.keys(ART).join(', ')}`);

  if (item.options !== undefined) {
    if (!Array.isArray(item.options)) err(where, '"options" must be an array');
    else item.options.forEach((o, i) => {
      const w = `${where} options[${i}]`;
      if (!isText(o?.name)) err(w, 'missing "name"');
      for (const k of Object.keys(o ?? {})) if (!['name', 'price', 'link'].includes(k)) err(w, `unknown field "${k}"`);
      checkUrl(w, o?.link);
    });
  }
  if (item.colors !== undefined) {
    if (!Array.isArray(item.colors)) err(where, '"colors" must be an array');
    else item.colors.forEach((c, i) => {
      const w = `${where} colors[${i}]`;
      if (!isText(c?.name)) err(w, 'missing "name"');
      if (!COLOR.test(c?.color ?? '')) err(w, `"color" must look like #a1b2c3 (${c?.color})`);
      for (const k of Object.keys(c ?? {})) if (!['name', 'color', 'have'].includes(k)) err(w, `unknown field "${k}"`);
    });
  }
}

const index = readJSON(join(SITE, 'data', 'lists.json'));
if (index) {
  if (!Array.isArray(index.lists) || index.lists.length === 0) err('lists.json', '"lists" must contain at least one list');
  const listIds = new Set();
  for (const [i, meta] of (index.lists ?? []).entries()) {
    const where = `lists.json lists[${i}]`;
    if (!ID.test(meta.id ?? '')) { err(where, 'missing or invalid "id"'); continue; }
    if (listIds.has(meta.id)) err(where, `duplicate "id": ${meta.id}`);
    listIds.add(meta.id);
    if (!isText(meta.title)) err(where, 'missing "title"');
    if (!THEMES.includes(meta.theme)) err(where, `"theme" must be one of: ${THEMES.join(', ')}`);

    const file = join(SITE, 'data', 'lists', `${meta.id}.json`);
    if (!existsSync(file)) { err(where, `missing file site/data/lists/${meta.id}.json`); continue; }
    const list = readJSON(file);
    if (!list) continue;
    const lw = `lists/${meta.id}.json`;
    if (!DATE.test(list.updated ?? '')) err(lw, '"updated" must be a YYYY-MM-DD date');
    if (!Array.isArray(list.items)) { err(lw, '"items" must be an array'); continue; }
    const ids = new Set();
    list.items.forEach((item, j) => checkItem(item, `${lw} items[${j}]`, ids));
  }
  if (!listIds.has(index.default)) err('lists.json', `"default" (${index.default}) is not in "lists"`);
}

for (const file of readdirSync(join(SITE, 'images'))) {
  if (!usedImages.has(`images/${file}`)) warn(`site/images/${file}`, 'not used by any item');
}

for (const w of warnings) console.warn(`warning  ${w}`);
for (const e of errors) console.error(`ERROR    ${e}`);
if (errors.length) {
  console.error(`\n${errors.length} error(s). Fix them before publishing.`);
  process.exit(1);
}
console.log(`All good${warnings.length ? ` (${warnings.length} warning(s))` : ''}.`);
