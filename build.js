/* build.js — รวมไฟล์ที่แก้ใน CMS เข้าเป็นข้อมูลที่หน้าเว็บอ่าน
   Netlify รันไฟล์นี้อัตโนมัติทุกครั้งที่มีการ Publish (ดู netlify.toml)
   อ่าน: content/articles/*.json (หรือ articles/*.json), data/stories.json, data/pages/*.json
   เขียน: data/data.js, data/articles.json และ data/knowledge.json */
const fs = require('fs');
const path = require('path');
const root = __dirname;

function readJSON(rel) {
  try { return JSON.parse(fs.readFileSync(path.join(root, rel), 'utf8')); }
  catch (e) { return null; }
}

/* 1) เริ่มจาก data.js เดิม (กันข้อมูลส่วนอื่นหาย) */
let base = {};
try {
  const t = fs.readFileSync(path.join(root, 'data/data.js'), 'utf8');
  const m = t.match(/window\.SITE_DATA\s*=\s*([\s\S]*?);?\s*$/);
  if (m) base = JSON.parse(m[1]);
} catch (e) { console.warn('[build] อ่าน data/data.js เดิมไม่ได้ จะสร้างใหม่:', e.message); }
base.articles = base.articles || [];
base.stories = base.stories || [];
base.pages = base.pages || {};

/* 2) บทความ: อ่านทุกไฟล์ใน articles/ (ชื่อไฟล์ = id ของบทความ) */
/* โฟลเดอร์บทความ: ใช้ content/articles (ตาม admin/config.yml) ถ้าไม่มีให้ใช้ articles */
const dir = ['content/articles', 'articles']
  .map((d) => path.join(root, d))
  .find((d) => fs.existsSync(d));
if (dir) {
  const list = [];
  for (const f of fs.readdirSync(dir)) {
    if (!f.endsWith('.json')) continue;
    try {
      const a = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
      if (a.draft === true) continue; // ฉบับร่างไม่แสดงบนเว็บ
      list.push({
        id: f.slice(0, -5),
        title: String(a.title || ''),
        image: a.image || '',
        excerpt: a.excerpt || '',
        body: a.body || '',
        date: a.date ? String(a.date) : '',
        featured: a.featured === true,
        order: typeof a.order === 'number' ? a.order : null
      });
    } catch (e) { console.warn('[build] ข้ามไฟล์ที่อ่านไม่ได้:', f, e.message); }
  }
  /* เรียง: มีวันที่ -> ใหม่ก่อน / ไม่มีวันที่ -> ตามเลขลำดับ (น้อยก่อน) */
  list.sort((a, b) => {
    if (a.date && b.date && a.date !== b.date) return a.date < b.date ? 1 : -1;
    if (!!a.date !== !!b.date) return a.date ? -1 : 1;
    const oa = a.order == null ? 1e9 : a.order;
    const ob = b.order == null ? 1e9 : b.order;
    return (oa - ob) || a.id.localeCompare(b.id);
  });
  base.articles = list.map(({ order, ...rest }) => rest);
}

/* 3) เรื่องสั้นและหนังสือ + หน้าเว็บ (ถ้ามีไฟล์จาก CMS ให้ใช้ไฟล์นั้น) */
const st = readJSON('data/stories.json');
if (st && Array.isArray(st.items)) base.stories = st.items;
for (const n of ['settings', 'home', 'about', 'contact', 'media']) {
  const p = readJSON('data/pages/' + n + '.json');
  if (p) base.pages[n] = p;
}

/* 3.5) ความรู้ (Knowledge): content/knowledge/*.json + หมวดหมู่ content/knowledge-categories/*.json */
function readFolder(rel, map) {
  const d = path.join(root, rel);
  if (!fs.existsSync(d)) return [];
  const out = [];
  for (const f of fs.readdirSync(d)) {
    if (!f.endsWith('.json')) continue;
    try { out.push(map(f.slice(0, -5), JSON.parse(fs.readFileSync(path.join(d, f), 'utf8')))); }
    catch (e) { console.warn('[build] ข้ามไฟล์ที่อ่านไม่ได้:', rel + '/' + f, e.message); }
  }
  return out;
}
const kCatsRaw = readFolder('content/knowledge-categories', (id, c) => ({
  id: id,
  name: String(c.name_th || '').trim(),
  name_en: c.name_en || '',
  description: c.description || '',
  image: c.image || '',
  order: typeof c.order === 'number' ? c.order : 999
})).filter((c) => {
  if (!c.name) { console.warn('[build] ข้ามหมวดหมู่ที่ไม่มีชื่อ: ' + c.id); return false; }
  return true;
}).sort((a, b) => (a.order - b.order) || a.id.localeCompare(b.id));

/* หมวดหมู่ชื่อซ้ำถือเป็นหมวดเดียวกัน: เก็บอันที่ลำดับน้อยกว่า แล้วย้ายเรื่องที่อ้างหมวดซ้ำไปหาอันนั้น */
const kCatMap = {}, kByName = {}, kCats = [];
kCatsRaw.forEach((c) => {
  const key = c.name.toLowerCase().replace(/\s+/g, ' ');
  if (kByName[key]) {
    kCatMap[c.id] = kByName[key].id;
    console.warn('[build] หมวดหมู่ซ้ำ "' + c.name + '" (' + c.id + ') รวมเข้ากับ ' + kByName[key].id + ' แนะนำให้ลบหมวดที่ซ้ำใน CMS');
  } else { kByName[key] = c; kCatMap[c.id] = c.id; kCats.push(c); }
});
kCats.sort((a, b) => (a.order - b.order) || a.name.localeCompare(b.name, 'th'));
const kCatIds = new Set(kCats.map((c) => c.id));

let kDraft = 0;
const kItems = readFolder('content/knowledge', (id, k) => {
  /* ไม่ใส่วันที่เผยแพร่ = ใช้วันที่สร้างจากชื่อไฟล์ (k20261113101530) */
  let pub = k.published_at ? String(k.published_at) : '';
  if (!pub) { const m = id.match(/^k(\d{4})(\d{2})(\d{2})/); if (m) pub = m[1] + '-' + m[2] + '-' + m[3]; }
  const cat = k.category ? (kCatMap[k.category] || k.category) : '';
  return {
    id: id,
    title: String(k.title || ''),
    summary: k.summary || '',
    cover: k.cover || '',
    cover_alt: k.cover_alt || '',
    category: cat,
    tags: Array.isArray(k.tags) ? k.tags : [],
    owner: k.owner || '',
    published_at: pub,
    updated_at: k.updated_at ? String(k.updated_at) : '',
    status: k.status || 'draft',
    body: k.body || '',
    pdf: k.pdf || '',
    pdf_title: k.pdf_title || '',
    related: Array.isArray(k.related) ? k.related : [],
    seo_title: k.seo_title || '',
    seo_description: k.seo_description || ''
  };
}).filter((k) => { if (k.status !== 'published') { kDraft++; return false; } return true; })
  .sort((a, b) => (a.published_at < b.published_at ? 1 : a.published_at > b.published_at ? -1 : b.id.localeCompare(a.id)));
kItems.forEach((k) => {
  if (k.category && !kCatIds.has(k.category)) console.warn('[build] ความรู้ "' + k.id + '" อ้างหมวดหมู่ที่ไม่มีอยู่: ' + k.category);
});
base.knowledge = { categories: kCats, items: kItems };

/* 4) เขียนผลลัพธ์ */
fs.mkdirSync(path.join(root, 'data'), { recursive: true });
fs.writeFileSync(path.join(root, 'data/data.js'), 'window.SITE_DATA=' + JSON.stringify(base) + ';\n');
fs.writeFileSync(path.join(root, 'data/articles.json'), JSON.stringify({ items: base.articles }, null, 1));
fs.writeFileSync(path.join(root, 'data/knowledge.json'), JSON.stringify(base.knowledge, null, 1));
console.log('[build] บทความ ' + base.articles.length + ' ชิ้น, เรื่องสั้น/หนังสือ ' + base.stories.length + ' เล่ม, ความรู้ ' + kItems.length + ' เรื่อง (ฉบับร่าง ' + kDraft + '), หมวดหมู่ความรู้ ' + kCats.length);
