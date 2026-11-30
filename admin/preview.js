/* admin/preview.js — Preview หน้าเว็บจริงสำหรับ บทความ และ ตั้งค่าทั่วไป (Decap CMS / Sveltia CMS)
   วางไว้ที่ admin/preview.js แล้วเพิ่มบรรทัดนี้ใน admin/index.html (ต่อจากบรรทัด script ของ CMS):
   <script src="/admin/preview.js"></script> */
(function () {
  var CMS = window.CMS;
  var h = window.h;
  if (!CMS || !h) { console.warn('[preview] CMS หรือ h ไม่พร้อม ข้าม Preview แบบกำหนดเอง'); return; }

  /* ใช้ CSS และฟอนต์ของเว็บจริง */
  CMS.registerPreviewStyle('https://fonts.googleapis.com/css2?family=Mitr:wght@500;600&family=Prompt:wght@300;400;500;600&display=swap');
  CMS.registerPreviewStyle('/css/style.css');
  CMS.registerPreviewStyle(
    '.pv-label{font:600 12px/1 Prompt,sans-serif;color:#6b4a86;letter-spacing:.04em;margin:28px 0 12px;padding-top:12px;border-top:1px dashed #cdb8e0}' +
    '.pv-label:first-child{margin-top:0;border-top:0;padding-top:0}' +
    '.pv-wrap{max-width:820px;margin:0 auto;padding:24px 20px 48px}' +
    '.pv-wrap .grid3{display:block}.pv-wrap .grid3>div{max-width:360px}' +
    '.pv-wrap .prose img{max-width:100%;height:auto}' +
    '.pv-site .site-header{position:static!important}' +
    '.pv-site .nav{display:flex!important;position:static!important;flex-wrap:wrap}' +
    '.pv-site .nav-toggle{display:none!important}' +
    '.pv-site .logo img{max-height:56px;width:auto}' +
    '.pv-page{min-height:200px;overflow-x:hidden}' +
    '.pv-page .reveal,.pv-page .fade,.pv-page [data-reveal],.pv-page .in-view{opacity:1!important;transform:none!important}' +
    '.pv-page .site-header{position:relative!important}' +
    '.pv-page .nav{display:flex!important;position:static!important;flex-wrap:wrap}' +
    '.pv-page .nav-toggle{display:none!important}' +
    '.pv-blank{min-height:110px;display:flex;align-items:center;justify-content:center;color:#9a86ad;font:400 14px Prompt,sans-serif;background:#faf6fc}',
    { raw: true }
  );

  var MON = ['มกราคม','กุมภาพันธ์','มีนาคม','เมษายน','พฤษภาคม','มิถุนายน','กรกฎาคม','สิงหาคม','กันยายน','ตุลาคม','พฤศจิกายน','ธันวาคม'];

  function field(entry, key) {
    if (!entry) return '';
    var v = entry.getIn ? entry.getIn(['data', key]) : (entry.data ? entry.data[key] : '');
    return v == null ? '' : v;
  }
  function fmtDate(d) {
    var m = String(d || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
    return m && MON[+m[2] - 1] ? (+m[3]) + ' ' + MON[+m[2] - 1] + ' ' + (+m[1] + 543) : String(d || '');
  }
  function imageUrl(props, path) {
    if (!path) return '';
    try { return String(props.getAsset ? props.getAsset(path) : path) || ''; } catch (e) { return ''; }
  }

  function ArticlePreview(props) {
    var entry = props.entry;
    var title = field(entry, 'title') || '(ยังไม่ได้ใส่ชื่อบทความ)';
    var excerpt = field(entry, 'excerpt');
    var date = field(entry, 'date');
    var img = imageUrl(props, field(entry, 'image'));
    var body = props.widgetFor ? props.widgetFor('body') : null;

    var card = h('div', { className: 'grid3' },
      h('div', {},
        h('article', { className: 'card art' },
          img ? h('img', { className: 'thumb', src: img, alt: '' }) : h('div', { className: 'thumb ph' }),
          h('div', { className: 'body' },
            h('h3', {}, h('a', { href: '#' }, title)),
            h('p', {}, excerpt),
            h('a', { className: 'more', href: '#' }, 'อ่านเพิ่มเติม →')
          )
        )
      )
    );

    var detail = h('div', {},
      h('a', { className: 'back', href: '#' }, '← บทความทั้งหมด'),
      h('h1', {}, title),
      date ? h('p', { className: 'meta' }, fmtDate(date)) : null,
      img ? h('img', { className: 'cover', src: img, alt: '' }) : null,
      h('div', { className: 'prose' }, body || h('p', {}, excerpt))
    );

    return h('div', { className: 'pv-wrap' },
      h('div', { className: 'pv-label' }, 'ตัวอย่างในหน้า "บทความ" (การ์ด)'),
      card,
      h('div', { className: 'pv-label' }, 'ตัวอย่างหน้าอ่านบทความเต็ม'),
      detail
    );
  }

  /* ---------- ตั้งค่าทั่วไป: แถบเมนู + footer แบบเว็บจริง ---------- */
  var LABEL = { home: 'หน้าหลัก', posts: 'โพสต์', about: 'เกี่ยวกับ', articles: 'บทความ', knowledge: 'ความรู้', stories: 'เรื่องสั้น', media: 'สื่อ', contact: 'ติดต่อเรา' };
  var ORDER = ['home', 'posts', 'about', 'articles', 'knowledge', 'stories', 'media', 'contact'];
  function has(v) { return v != null && String(v).trim() !== ''; }
  function plain(entry) {
    var d = entry && (entry.get ? entry.get('data') : entry.data);
    return d && d.toJS ? d.toJS() : (d || {});
  }
  function absUrl(u) {
    if (!u) return '';
    return /^(https?:|data:|blob:|\/)/.test(u) ? u : '/' + u;
  }
  function menuItems(s) {
    var seen = {}, out = [];
    (s.menu || []).forEach(function (m) {
      var k = m.page || m.key;
      if (!LABEL[k] || seen[k]) return;
      seen[k] = 1;
      out.push({ page: k, label: has(m.label) ? m.label : LABEL[k], show: m.show !== false });
    });
    ORDER.forEach(function (k) { if (!seen[k]) out.push({ page: k, label: LABEL[k], show: true }); });
    return out.filter(function (m) { return m.show; });
  }

  function SettingsPreview(props) {
    var s = plain(props.entry);
    var name = has(s.site_name) ? s.site_name : 'ศูนย์บริรักษ์ ศิริราช';
    var logo = imageUrl(props, s.logo) || absUrl(s.logo || 'images/logo.png');
    logo = absUrl(logo);

    var nav = menuItems(s).map(function (m) {
      return h('a', { key: m.page, href: '#', className: m.page === 'home' ? 'active' : '' }, m.label);
    });
    var header = h('header', { className: 'site-header' },
      h('div', { className: 'wrap' },
        h('a', { className: 'logo', href: '#' }, h('img', { src: logo, alt: name })),
        h('nav', { className: 'nav' }, nav)
      )
    );

    var cols = (s.footer_columns || []).map(function (col, i) {
      return h('div', { key: i },
        h('h4', {}, col.title || ''),
        h('ul', {}, (col.links || []).map(function (l, j) {
          var linked = l.page || l.url;
          return h('li', { key: j }, linked ? h('a', { href: '#' }, l.label || '') : (l.label || ''));
        }))
      );
    });
    var footer = h('footer', { className: 'site-footer' },
      h('div', { className: 'wrap' },
        h('div', { className: 'foot' },
          h('div', {}, h('img', { src: logo, alt: name }), h('p', { className: 'tag' }, has(s.tagline) ? s.tagline : '')),
          cols,
          h('div', {},
            h('h4', {}, has(s.footer_contact_title) ? s.footer_contact_title : 'ติดต่อเรา'),
            h('ul', {}, h('li', {}, '(เบอร์โทร/อีเมล แก้ที่หน้า "ติดต่อเรา")'))
          )
        ),
        h('div', { className: 'copy' }, has(s.copyright) ? s.copyright : '')
      )
    );

    return h('div', { className: 'pv-site' },
      header,
      h('div', { className: 'pv-blank' }, '— เนื้อหาของแต่ละหน้า —'),
      footer
    );
  }

  /* ---------- หน้าเว็บจริง: ดึง HTML ของหน้าจริงมา แล้วเติมข้อมูลที่กำลังแก้ลงไป ---------- */
  var PATH = { home: 'index.html', posts: 'pages/posts.html', about: 'pages/about.html', articles: 'pages/articles.html', knowledge: 'pages/knowledge.html', stories: 'pages/stories.html', media: 'pages/media.html', contact: 'pages/contact.html' };
  var ICONS = {
    body: '<circle cx="12" cy="5" r="2.5"/><path d="M12 8v6m0 0l-3 6m3-6l3 6M6 10.5l6-1.5 6 1.5"/>',
    heart: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
    spirit: '<circle cx="12" cy="12" r="3.5"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6L7 7M17 17l1.4 1.4M18.4 5.6L17 7M7 17l-1.4 1.4"/>',
    family: '<path d="M4 11l8-7 8 7v9H4z"/><path d="M10 20v-6h4v6"/>',
    social: '<circle cx="8" cy="8" r="2.5"/><circle cx="16.5" cy="9" r="2"/><path d="M3.5 19c0-3 2-5 4.5-5s4.5 2 4.5 5M14 14.5c2.5-.5 6.5.5 6.5 4.5"/>',
    plan: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M8 3v4M16 3v4M9 15l2 2 4-4"/>'
  };
  var DEFS = { site_name: 'ศูนย์บริรักษ์ ศิริราช', tagline: 'พื้นที่แห่งความรู้และการดูแล สำหรับผู้ป่วย ครอบครัว และผู้ดูแล', logo: 'images/logo.png', copyright: '© 2569 ศูนย์บริรักษ์ ศิริราช สงวนลิขสิทธิ์' };

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function empty(v) { return v == null || String(v).trim() === ''; }
  function pick(o, path) { return String(path).split('.').reduce(function (a, k) { return a == null ? a : a[k]; }, o); }
  function paras(t) {
    return String(t || '').split(/\n\s*\n/).filter(function (x) { return x.trim(); }).map(function (x) {
      return '<p>' + esc(x.trim()).replace(/\*\*(.+?)\*\*/g, '<b class="pu">$1</b>').replace(/\n/g, '<br>') + '</p>';
    }).join('');
  }
  function linkOf(p, u) {
    u = String(u || '').trim();
    if (u) return /^(https?:|mailto:|tel:|#)/i.test(u) ? u : '/' + u.replace(/^\//, '');
    return p && PATH[p] ? '/' + PATH[p] : '';
  }
  function wrapLink(l, inner) { return l ? '<a href="' + esc(l) + '">' + inner + '</a>' : inner; }

  var textCache = {}, jsonCache = {};
  function loadText(url) {
    return textCache[url] || (textCache[url] = fetch(url, { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error(url + ' ' + r.status); return r.text(); }));
  }
  function loadJSON(url) {
    return jsonCache[url] || (jsonCache[url] = fetch(url, { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }));
  }

  /* header + footer (เหมือน js/components.js) */
  function chromeHtml(s, c, activePage, logoUrl) {
    s = s || {}; c = c || {};
    var name = has(s.site_name) ? s.site_name : DEFS.site_name;
    var logo = logoUrl || absUrl(has(s.logo) ? s.logo : DEFS.logo);
    var links = menuItems(s).map(function (m) {
      return '<a href="#"' + (m.page === activePage ? ' class="active"' : '') + '>' + esc(m.label) + '</a>';
    }).join('');
    var header = '<header class="site-header"><div class="wrap"><a class="logo" href="#"><img src="' + esc(logo) + '" alt="' + esc(name) + '"></a><nav class="nav">' + links + '</nav></div></header>';
    var cols = (s.footer_columns || []).map(function (col) {
      return '<div><h4>' + esc(col.title) + '</h4><ul>' + (col.links || []).map(function (l) {
        return '<li>' + ((l.page || l.url) ? '<a href="#">' + esc(l.label) + '</a>' : esc(l.label)) + '</li>';
      }).join('') + '</ul></div>';
    }).join('');
    var ct = [c.phone, c.email, c.hours].filter(has).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('');
    var footer = '<footer class="site-footer"><div class="wrap"><div class="foot"><div><img src="' + esc(logo) + '" alt="' + esc(name) + '">' +
      '<p class="tag">' + esc(has(s.tagline) ? s.tagline : DEFS.tagline) + '</p></div>' + cols +
      '<div><h4>' + esc(has(s.footer_contact_title) ? s.footer_contact_title : 'ติดต่อเรา') + '</h4><ul>' + ct + '</ul></div></div>' +
      '<div class="copy">' + esc(has(s.copyright) ? s.copyright : DEFS.copyright) + '</div></div></footer>';
    return { header: header, footer: footer };
  }

  /* เติมข้อมูลตาม data-f / data-fp / data-fsrc / data-falt (กติกาเดียวกับ js/site-data.js) */
  function bindData(root, d, from, page, asset) {
    function mine(el) { return (el.getAttribute('data-from') || page) === from; }
    [].forEach.call(root.querySelectorAll('[data-f]'), function (el) {
      if (!mine(el)) return;
      var v = pick(d, el.getAttribute('data-f'));
      el.textContent = empty(v) ? '' : v;
      if (el.hasAttribute('data-opt')) { var w = el.closest('[data-optwrap]') || el; w.style.display = empty(v) ? 'none' : ''; }
    });
    [].forEach.call(root.querySelectorAll('[data-fp]'), function (el) {
      if (!mine(el)) return;
      var v = pick(d, el.getAttribute('data-fp'));
      if (!empty(v)) el.innerHTML = paras(v);
    });
    [].forEach.call(root.querySelectorAll('[data-fsrc]'), function (el) {
      if (!mine(el)) return;
      var v = pick(d, el.getAttribute('data-fsrc'));
      if (!empty(v)) el.setAttribute('src', asset(v));
    });
    [].forEach.call(root.querySelectorAll('[data-falt]'), function (el) {
      if (!mine(el)) return;
      var v = pick(d, el.getAttribute('data-falt'));
      if (v != null) el.setAttribute('alt', v);
    });
  }
  function fillList(root, name, arr, fn) {
    var el = root.querySelector('[data-list="' + name + '"]');
    if (el && Array.isArray(arr) && arr.length) el.innerHTML = arr.map(fn).join('');
  }

  var FILLERS = {
    home: function (root, d, asset) {
      var ph = function (i) { return i ? '<img src="' + esc(asset(i)) + '" alt="">' : '<div class="ph"></div>'; };
      var hero = d.hero || {}, b = root.querySelector('.hero .btn');
      if (b && !empty(hero.button_text)) b.textContent = hero.button_text;
      fillList(root, 'intro-cards', (d.intro || {}).cards, function (c) {
        return '<article class="card">' + ph(c.image) + '<div class="body"><h3>' + wrapLink(linkOf(c.page, c.url), esc(c.title)) + '</h3><p>' + esc(c.text) + '</p></div></article>';
      });
      fillList(root, 'care-items', (d.care || {}).items, function (c) {
        return '<div class="mini"><span class="ico"><svg viewBox="0 0 24 24" aria-hidden="true">' + (ICONS[c.icon] || ICONS.heart) + '</svg></span><div><h4>' + wrapLink(linkOf(c.page, c.url), esc(c.title)) + '</h4><p>' + esc(c.text) + '</p></div></div>';
      });
    },
    about: function (root, d, asset) {
      var ph = function (i) { return i ? '<img src="' + esc(asset(i)) + '" alt="">' : '<div class="ph"></div>'; };
      fillList(root, 'services', d.services, function (s) {
        return '<div class="svc">' + '<div class="svc-text"><h3>' + esc(s.title) + '</h3><p>' + esc(s.text) + '</p></div></div>';
      });
    },
    contact: function () {},
    media: function (root, d, asset) {
      var el = root.querySelector('[data-list="gallery"]');
      var im = (d.images || []).filter(function (x) { return x && x.image; });
      if (!el || !im.length) return;
      function fig(x) { return '<figure><img src="' + esc(asset(x.image)) + '" alt="' + esc(x.alt || '') + '"></figure>'; }
      function cols(a) {
        var c1 = a.filter(function (_, i) { return i % 2 === 0; }), c2 = a.filter(function (_, i) { return i % 2 === 1; });
        return '<div class="mcol">' + c1.map(fig).join('') + '</div>' + (c2.length ? '<div class="mcol">' + c2.map(fig).join('') + '</div>' : '');
      }
      var html = '', i = 0, g;
      while (im.length - i >= 7) {
        g = im.slice(i, i + 7);
        html += '<div class="mrow r1">' + cols(g.slice(0, 4)) + '</div><div class="mrow r3"><div class="mcol">' + fig(g[4]) + fig(g[6]) + '</div>' + fig(g[5]) + '</div>';
        i += 7;
      }
      while (i < im.length) { g = im.slice(i, i + 4); html += '<div class="mrow r1">' + cols(g) + '</div>'; i += 4; }
      el.innerHTML = html;
    }
  };

  function paintPage(el, page, props) {
    var token = (el.__pv = (el.__pv || 0) + 1);
    var d = plain(props.entry);
    var url = '/' + PATH[page];
    function asset(p) { return imageUrl(props, p) ? absUrl(imageUrl(props, p)) : absUrl(p); }
    if (!el.__bound) {
      el.__bound = true;
      el.addEventListener('click', function (e) { var a = e.target && e.target.closest && e.target.closest('a'); if (a) e.preventDefault(); });
    }
    Promise.all([
      loadText(url),
      loadJSON('/data/pages/settings.json'),
      page === 'contact' ? Promise.resolve(d) : loadJSON('/data/pages/contact.json')
    ]).then(function (r) {
      if (el.__pv !== token) return;
      var doc = new DOMParser().parseFromString(r[0], 'text/html');
      var body = doc.body;
      [].forEach.call(body.querySelectorAll('script'), function (n) { n.parentNode.removeChild(n); });
      var base = new URL(url, location.origin).href;
      [].forEach.call(body.querySelectorAll('img[src]'), function (img) {
        var sv = img.getAttribute('src');
        if (!/^(https?:|data:|blob:|\/)/.test(sv)) img.setAttribute('src', new URL(sv, base).pathname);
      });
      var chrome = chromeHtml(r[1], r[2], page);
      var hd = body.querySelector('#site-header'), ft = body.querySelector('#site-footer');
      if (hd) hd.outerHTML = chrome.header;
      if (ft) ft.outerHTML = chrome.footer;
      bindData(body, d, page, page, asset);
      if (FILLERS[page]) FILLERS[page](body, d, asset);
      var bd = el.ownerDocument && el.ownerDocument.body;
      if (bd) { bd.setAttribute('data-page', page); bd.setAttribute('data-base', ''); }
      el.innerHTML = body.innerHTML;
    }).catch(function (err) {
      if (el.__pv === token) el.innerHTML = '<p style="padding:24px">ไม่สามารถโหลดตัวอย่างหน้าเว็บได้ (' + esc(err && err.message) + ')</p>';
      console.warn('[preview] โหลดหน้า ' + page + ' ไม่ได้', err);
    });
  }

  function makePagePreview(page) {
    function Render(props) {
      return h('div', { className: 'pv-page', ref: function (el) { if (el) paintPage(el, page, props); } });
    }
    return window.createClass ? window.createClass({ render: function () { return Render(this.props); } }) : Render;
  }

  ['home', 'about', 'contact', 'media'].forEach(function (name) {
    CMS.registerPreviewTemplate(name, makePagePreview(name));
  });

  var Component = window.createClass
    ? window.createClass({ render: function () { return ArticlePreview(this.props); } })
    : ArticlePreview;

  CMS.registerPreviewTemplate('articles', Component);

  var SettingsComponent = window.createClass
    ? window.createClass({ render: function () { return SettingsPreview(this.props); } })
    : SettingsPreview;
  CMS.registerPreviewTemplate('settings', SettingsComponent);
})();