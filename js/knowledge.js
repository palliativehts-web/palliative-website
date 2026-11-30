/* หน้า "ความรู้": รายการ (pages/knowledge.html) และรายละเอียด (pages/knowledge-detail.html)
   ข้อมูลมาจาก data/knowledge.json ที่ build.js สร้างจาก content/knowledge/*.json (เฉพาะที่ "เผยแพร่แล้ว") */
(function () {
  var B = document.body.dataset.base || '';
  var SIZE = 10; /* จำนวนรายการต่อหน้า */
  var MON = ['มกราคม','กุมภาพันธ์','มีนาคม','เมษายน','พฤษภาคม','มิถุนายน','กรกฎาคม','สิงหาคม','กันยายน','ตุลาคม','พฤศจิกายน','ธันวาคม'];
  var K = { items: [], categories: [] };

  function $(s, r) { return (r || document).querySelector(s); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function src(p) { p = String(p || ''); if (/^(https?:|data:)/.test(p)) return p; p = p.replace(/^\//, ''); return (window.IMGMAP && IMGMAP[p]) || (B + p); }
  function fmt(d) { var m = String(d || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m && MON[+m[2] - 1] ? (+m[3]) + ' ' + MON[+m[2] - 1] + ' ' + (+m[1] + 543) : ''; }
  function itemHref(id) { return B + 'pages/knowledge-detail.html?id=' + encodeURIComponent(id); }
  function listHref(cat) { return B + 'pages/knowledge.html' + (cat ? '?cat=' + encodeURIComponent(cat) : ''); }
  function catOf(id) { return K.categories.filter(function (c) { return c.id === id; })[0] || null; }
  /* ไม่มีรูปปก: ใช้รูปของหมวดหมู่ ถ้าไม่มีให้ใช้ไทล์สีพร้อมไอคอนหนังสือ (สีต่างกันตามหมวดหมู่) */
  var BOOK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6.5C10.5 5 8 4.5 4 4.5v13c4 0 6.5.5 8 2 1.5-1.5 4-2 8-2v-13c-4 0-6.5.5-8 2z"/><path d="M12 6.5v13"/></svg>';
  function hue(id) { var h = 0; String(id || '').split('').forEach(function (c) { h = (h * 31 + c.charCodeAt(0)) % 5; }); return h; }
  function thumb(k) {
    if (k.cover) return '<img src="' + esc(src(k.cover)) + '" alt="" loading="lazy">';
    var c = catOf(k.category);
    if (c && c.image) return '<img src="' + esc(src(c.image)) + '" alt="" loading="lazy">';
    return '<span class="k-tile h' + hue(k.category) + '" aria-hidden="true">' + BOOK + '</span>';
  }
  function pageList(pg, pages) {
    if (pages <= 7) { var all = []; for (var i = 1; i <= pages; i++) all.push(i); return all; }
    var out = [1];
    if (pg > 3) out.push('…');
    for (var n = Math.max(2, pg - 1); n <= Math.min(pages - 1, pg + 1); n++) out.push(n);
    if (pg < pages - 2) out.push('…');
    out.push(pages);
    return out;
  }
  function qs(n) { return new URLSearchParams(location.search).get(n); }
  function setText(el, t) { if (el) el.textContent = t; }

  /* ---------- Markdown (หัวข้อ ตัวหนา/เอียง ลิงก์ รูป รายการ ตาราง คำอ้างอิง กล่อง Tips/Warning) ---------- */
  function safeUrl(u) {
    u = String(u || '').replace(/&amp;/g, '&').trim();
    if (/^(https?:|mailto:|tel:|#)/i.test(u)) return u;
    if (/^[a-z][a-z0-9+.-]*:/i.test(u) || /^\/\//.test(u)) return '';
    return src(u);
  }
  function inline(t) {
    var keep = [];
    function hold(h) { keep.push(h); return '\u0000' + (keep.length - 1) + '\u0000'; }
    t = esc(t)
      .replace(/!\[([^\]]*)\]\(([^)\s]+)(?:\s+&quot;.*?&quot;)?\)/g, function (m, a, u) { var s = safeUrl(u); return s ? hold('<img src="' + esc(s) + '" alt="' + a + '" loading="lazy">') : a; })
      .replace(/\[([^\]]+)\]\(([^)\s]+)(?:\s+&quot;.*?&quot;)?\)/g, function (m, a, u) {
        var s = safeUrl(u);
        return s ? hold('<a href="' + esc(s) + '"' + (/^https?:/i.test(s) ? ' target="_blank" rel="noopener"' : '') + '>' + a + '</a>') : a;
      });
    t = t.replace(/\*\*(.+?)\*\*|__(.+?)__/g, function (m, a, b) { return '<strong>' + (a || b) + '</strong>'; })
      .replace(/(^|[^*\w])\*([^*\n]+)\*(?!\*)|(^|[^_\w])_([^_\n]+)_(?!\w)/g, function (m, p1, a, p2, b) { return (p1 || p2 || '') + '<em>' + (a || b) + '</em>'; });
    return t.replace(/\u0000(\d+)\u0000/g, function (m, i) { return keep[+i]; });
  }
  var CALL = {
    tip: { cls: 'tip', label: 'เคล็ดลับ', ico: '💡' },
    note: { cls: 'tip', label: 'ข้อควรรู้', ico: '📌' },
    warning: { cls: 'warn', label: 'ข้อควรระวัง', ico: '⚠️' },
    caution: { cls: 'warn', label: 'ข้อควรระวัง', ico: '⚠️' },
    important: { cls: 'warn', label: 'สำคัญ', ico: '❗' }
  };
  function callout(lines) {
    var first = lines[0] || '', m = first.match(/^\\?\[!(TIP|NOTE|WARNING|CAUTION|IMPORTANT)\\?\]\s*(.*)$/i), kind = null, rest = lines.slice();
    if (m) { kind = CALL[m[1].toLowerCase()]; rest[0] = m[2]; }
    else if (/^\*\*\s*(เคล็ดลับ|ข้อควรรู้|Tips?)/i.test(first)) kind = CALL.tip;
    else if (/^\*\*\s*(ข้อควรระวัง|คำเตือน|Warning)/i.test(first)) kind = CALL.warning;
    rest = rest.filter(function (x, i) { return i > 0 || x.trim() !== ''; });
    var html = rest.map(inline).join('<br>');
    if (!kind) return '<blockquote>' + html + '</blockquote>';
    return '<div class="k-callout ' + kind.cls + '" role="note"><div class="k-callout-h"><span aria-hidden="true">' + kind.ico + '</span> ' + kind.label + '</div><div>' + html + '</div></div>';
  }
  function md(text, toc) {
    var L = String(text || '').replace(/\r\n?/g, '\n').split('\n'), o = [], p = [], list = null, q = [], tb = null, hn = 0;
    function fp() { if (p.length) { o.push('<p>' + p.map(inline).join('<br>') + '</p>'); p = []; } }
    function fl() { if (list) { o.push('<' + list.t + '>' + list.i.map(function (x) { return '<li>' + inline(x) + '</li>'; }).join('') + '</' + list.t + '>'); list = null; } }
    function fq() { if (q.length) { o.push(callout(q)); q = []; } }
    function ft() {
      if (!tb) return;
      var head = tb[0], body = tb.slice(2);
      o.push('<div class="k-table"><table><thead><tr>' + head.map(function (c) { return '<th>' + inline(c) + '</th>'; }).join('') + '</tr></thead><tbody>' +
        body.map(function (r) { return '<tr>' + r.map(function (c) { return '<td>' + inline(c) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>');
      tb = null;
    }
    function all() { fp(); fl(); fq(); ft(); }
    function cells(l) { return l.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(function (c) { return c.trim(); }); }
    L.forEach(function (l) {
      var m;
      if (!l.trim()) { all(); return; }
      if (/^\s*\|.*\|\s*$/.test(l)) { fp(); fl(); fq(); (tb = tb || []).push(cells(l)); return; }
      ft();
      if ((m = l.match(/^(#{1,6})\s+(.*)$/))) {
        all();
        var n = m[1].length <= 2 ? 2 : m[1].length === 3 ? 3 : 4, id = 'h-' + (++hn);
        if (toc && n <= 3) toc.push({ id: id, level: n, text: m[2].replace(/[*_`]/g, '') });
        o.push('<h' + n + ' id="' + id + '">' + inline(m[2]) + '</h' + n + '>');
        return;
      }
      if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(l)) { all(); o.push('<hr>'); return; }
      if ((m = l.match(/^>\s?(.*)$/))) { fp(); fl(); q.push(m[1]); return; }
      if ((m = l.match(/^\s*[-*+]\s+(.*)$/))) { fp(); fq(); if (!list || list.t !== 'ul') { fl(); list = { t: 'ul', i: [] }; } list.i.push(m[1]); return; }
      if ((m = l.match(/^\s*\d+[.)]\s+(.*)$/))) { fp(); fq(); if (!list || list.t !== 'ol') { fl(); list = { t: 'ol', i: [] }; } list.i.push(m[1]); return; }
      fl(); fq(); p.push(l.trim());
    });
    all();
    return o.join('');
  }

  /* ---------- โหลดข้อมูล ---------- */
  function load() {
    function fromSite() { var d = window.SITE_DATA && window.SITE_DATA.knowledge; return d ? { items: d.items || [], categories: d.categories || [] } : null; }
    if (fromSite() && (location.protocol === 'file:' || window.SITE_INLINE)) return Promise.resolve(fromSite());
    return fetch(B + 'data/knowledge.json', { cache: 'no-cache' })
      .then(function (r) { if (!r.ok) throw 0; return r.json(); })
      .then(function (d) { return { items: d.items || [], categories: d.categories || [] }; })
      .catch(function () { var f = fromSite(); if (f) return f; throw 0; });
  }

  /* ---------- หน้ารายการ ---------- */
  function row(k) {
    var c = catOf(k.category), when = fmt(k.updated_at) || fmt(k.published_at);
    return '<article class="k-item"><a class="k-thumb" href="' + esc(itemHref(k.id)) + '" tabindex="-1" aria-hidden="true">' +
      thumb(k) + '</a>' +
      '<div class="k-body">' +
      '<div class="k-meta">' + (c ? '<a class="k-chip" href="' + esc(listHref(c.id)) + '">' + esc(c.name) + '</a>' : '') + (when ? '<span>' + (fmt(k.updated_at) ? 'ปรับปรุง ' : '') + esc(when) + '</span>' : '') + '</div>' +
      '<h3><a href="' + esc(itemHref(k.id)) + '">' + esc(k.title) + '</a></h3>' +
      '<p>' + esc(k.summary) + '</p>' +
      '<a class="more" href="' + esc(itemHref(k.id)) + '">อ่านเพิ่มเติม →</a></div></article>';
  }
  function sidebar(activeCat) {
    var counts = {};
    K.items.forEach(function (k) { counts[k.category] = (counts[k.category] || 0) + 1; });
    var cats = $('#k-cats');
    if (cats) {
      cats.innerHTML = '<li><a href="' + esc(listHref('')) + '"' + (!activeCat ? ' class="on" aria-current="page"' : '') + '><span>ทั้งหมด</span><b>' + K.items.length + '</b></a></li>' +
        K.categories.map(function (c) {
          return '<li><a href="' + esc(listHref(c.id)) + '"' + (c.id === activeCat ? ' class="on" aria-current="page"' : '') + '><span>' + esc(c.name) + '</span><b>' + (counts[c.id] || 0) + '</b></a></li>';
        }).join('');
    }
    var latest = $('#k-latest');
    if (latest) {
      latest.innerHTML = K.items.slice(0, 5).map(function (k) {
        return '<li><a href="' + esc(itemHref(k.id)) + '"><span>' + esc(k.title) + '</span>' + (fmt(k.published_at) ? '<time>' + esc(fmt(k.published_at)) + '</time>' : '') + '</a></li>';
      }).join('') || '<li class="k-none">ยังไม่มีรายการ</li>';
    }
  }
  function list() {
    var cat = qs('cat') || '', pg = Math.max(1, parseInt(qs('p'), 10) || 1);
    var q = $('#k-q'), form = $('#k-search'), out = $('#k-list'), empty = $('#k-empty'), pager = $('#k-pager'), status = $('#k-status');
    var activeCat = catOf(cat) ? cat : '';
    sidebar(activeCat);
    function draw() {
      var v = q ? q.value.trim().toLowerCase() : '';
      var all = K.items.filter(function (k) {
        if (activeCat && k.category !== activeCat) return false;
        return !v || (k.title + ' ' + k.summary + ' ' + (k.tags || []).join(' ')).toLowerCase().indexOf(v) > -1;
      });
      var pages = Math.max(1, Math.ceil(all.length / SIZE));
      if (pg > pages) pg = pages;
      out.innerHTML = all.slice((pg - 1) * SIZE, pg * SIZE).map(row).join('');
      empty.hidden = all.length > 0;
      var c = catOf(activeCat);
      var parts = [];
      if (c) parts.push('หมวดหมู่: ' + c.name);
      if (v || c) parts.push('พบ ' + all.length + ' รายการ');
      if (pages > 1) parts.push('หน้า ' + pg + ' จาก ' + pages);
      setText(status, parts.join(' · '));
      var h = '';
      if (pages > 1) {
        if (pg > 1) h += '<a href="#" data-p="' + (pg - 1) + '" rel="prev">‹ ก่อนหน้า</a>';
        pageList(pg, pages).forEach(function (n) {
          h += n === '…' ? '<span class="k-gap" aria-hidden="true">…</span>' : '<a href="#"' + (n === pg ? ' class="on" aria-current="page"' : '') + ' data-p="' + n + '">' + n + '</a>';
        });
        if (pg < pages) h += '<a href="#" data-p="' + (pg + 1) + '" rel="next">ถัดไป ›</a>';
      }
      pager.innerHTML = h;
    }
    pager.addEventListener('click', function (e) {
      var a = e.target.closest('a[data-p]'); if (!a) return;
      e.preventDefault(); pg = +a.dataset.p; draw();
      var top = $('.k-layout'); if (top && top.scrollIntoView) top.scrollIntoView();
    });
    if (q) q.addEventListener('input', function () { pg = 1; draw(); });
    if (form) form.addEventListener('submit', function (e) { e.preventDefault(); pg = 1; draw(); });
    draw();
  }

  /* ---------- หน้ารายละเอียด ---------- */
  function detail() {
    var el = $('#k-article'), id = qs('id');
    var k = K.items.filter(function (x) { return x.id === id; })[0];
    var crumbList = $('#k-crumb-title');
    if (!k) {
      el.innerHTML = '<p class="k-missing">ไม่พบเนื้อหานี้ หรือเนื้อหายังไม่เผยแพร่</p><p><a class="back" href="' + esc(listHref('')) + '">← กลับไปหน้าความรู้ทั้งหมด</a></p>';
      sidebar('');
      return;
    }
    var c = catOf(k.category), toc = [], body = md(k.body, toc);
    if (crumbList) crumbList.textContent = k.title;
    document.title = (k.seo_title || k.title) + ' | ศูนย์บริรักษ์ ศิริราช';
    var desc = k.seo_description || k.summary;
    var md_ = $('meta[name="description"]'); if (md_ && desc) md_.setAttribute('content', desc);

    var related = [];
    (k.related || []).forEach(function (rid) {
      var r = K.items.filter(function (x) { return x.id === rid; })[0]; if (r && r.id !== k.id && related.indexOf(r) < 0) related.push(r);
    });
    K.items.forEach(function (r) { if (related.length < 3 && r.id !== k.id && r.category === k.category && related.indexOf(r) < 0) related.push(r); });
    K.items.forEach(function (r) { if (related.length < 3 && r.id !== k.id && related.indexOf(r) < 0) related.push(r); });
    related = related.slice(0, 3);

    var tocHtml = toc.length > 1 ? '<nav class="k-toc" aria-label="สารบัญ"><details open><summary>สารบัญ</summary><ol>' +
      toc.map(function (t) { return '<li class="l' + t.level + '"><a href="#' + t.id + '">' + esc(t.text) + '</a></li>'; }).join('') + '</ol></details></nav>' : '';
    var pdf = k.pdf ? '<aside class="k-pdf"><span class="k-pdf-ico" aria-hidden="true">PDF</span><div><strong>' + esc(k.pdf_title || 'เอกสารประกอบ (PDF)') +
      '</strong><small>ดาวน์โหลดไว้อ่านหรือพิมพ์ได้</small></div><a class="btn btn-sm" href="' + esc(src(k.pdf)) + '" target="_blank" rel="noopener">เปิด / ดาวน์โหลด</a></aside>' : '';
    var dates = '<p class="k-dates">' + (fmt(k.published_at) ? 'เผยแพร่เมื่อ ' + esc(fmt(k.published_at)) : '') +
      (fmt(k.updated_at) ? ' · ปรับปรุงล่าสุด ' + esc(fmt(k.updated_at)) : '') + (k.owner ? ' · จัดทำโดย ' + esc(k.owner) : '') + '</p>';
    var tags = (k.tags || []).length ? '<ul class="k-tags" aria-label="คำค้นหา">' + k.tags.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>' : '';

    el.innerHTML =
      '<header class="k-head">' + (c ? '<a class="k-chip" href="' + esc(listHref(c.id)) + '">' + esc(c.name) + '</a>' : '') + '<h1>' + esc(k.title) + '</h1>' + dates + '</header>' +
      (k.cover ? '<figure class="k-cover"><img src="' + esc(src(k.cover)) + '" alt="' + esc(k.cover_alt || k.title) + '"></figure>' : '') +
      (k.summary ? '<p class="k-lead">' + esc(k.summary) + '</p>' : '') +
      tocHtml + '<div class="prose k-prose">' + (body || '<p>' + esc(k.summary) + '</p>') + '</div>' + pdf + tags +
      (related.length ? '<section class="k-related"><h2>ความรู้ที่เกี่ยวข้อง</h2><div class="k-rel-grid">' + related.map(function (r) {
        return '<a class="k-rel" href="' + esc(itemHref(r.id)) + '">' + thumb(r) +
          '<span>' + esc(r.title) + '</span></a>';
      }).join('') + '</div></section>' : '') +
      '<p class="k-backwrap"><a class="back" href="' + esc(listHref(c ? c.id : '')) + '">← กลับไปหน้าความรู้</a></p>';
    sidebar(k.category);
    if (location.hash) { var t = document.getElementById(location.hash.slice(1)); if (t) t.scrollIntoView(); }
  }

  load().then(function (d) {
    K = d;
    if ($('#k-list')) list();
    if ($('#k-article')) detail();
    document.dispatchEvent(new Event('site:rendered'));
  }).catch(function () {
    var t = $('#k-list') || $('#k-article');
    if (t) t.innerHTML = '<p class="k-missing">โหลดเนื้อหาไม่ได้ กรุณาลองใหม่อีกครั้ง</p>';
  });
})();
