/*
 * صفحةُ المشاركة. لكلِّ مرحلةٍ ومستوًى ونسخةٍ رمزٌ عشوائيٌّ بعدَ # في الرابط، ومنه اسمُ ملفِّها ومفتاحُ فكِّه.
 * والملفّاتُ (*.bin) مشفّرة، ومنها المطبوعات، والرموزُ ليست في هذا المستودع، فلا يُعرَفُ منه رابطٌ ولا ما وراءَه.
 */
(function () {
  var main = document.getElementById('nusakh'), tabs = document.getElementById('tabs');
  var pageKey, malaf = new Promise(function (ok, no) {
    document.head.append(Object.assign(document.createElement('script'), { src: '../malaf/malaf.js?v=2', onload: ok, onerror: no }));
  });
  malaf.catch(function () {});
  var WAIT = 'تُضاف حين تجهز';

  function el(tag, text, props) {
    var e = Object.assign(document.createElement(tag), props || {});
    if (text) e.textContent = text;
    return e;
  }
  function sha(text) { return crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)); }

  async function open(name, code) {
    var res = await fetch(name + '.bin', { cache: 'no-cache' });
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(res.status);
    var data = new Uint8Array(await res.arrayBuffer());
    var key = await crypto.subtle.importKey('raw', await sha('key:' + code), 'AES-GCM', false, ['decrypt']);
    return crypto.subtle.decrypt({ name: 'AES-GCM', iv: data.slice(0, 12) }, key, data.slice(12));
  }
  async function load(code) {
    var id = Array.from(new Uint8Array(await sha('name:' + code)), function (b) { return b.toString(16).padStart(2, '0'); }).join('').slice(0, 20);
    var plain = await open(id, code);
    return plain && JSON.parse(new TextDecoder().decode(plain));
  }

  // الملفُّ المطبوعُ يُجلَبُ عند أوّلِ ضغطة، ثمّ يبقى حاضرًا.
  var held = {};
  function file(f) {
    return held[f.file] || (held[f.file] = open(f.file, location.hash.slice(1)).then(function (b) {
      if (!b) throw new Error('missing');
      return new File([b], f.name, { type: 'application/pdf' });
    }).catch(function (e) { delete held[f.file]; throw e; }));
  }

  async function copy(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch (e) {}
    var t = el('textarea', '', { value: text });
    document.body.append(t); t.select();
    var ok = document.execCommand('copy');
    t.remove();
    return ok;
  }

  /* الأزرار */
  function button(label, run, cls) {
    var b = el('button', label, { type: 'button', className: cls || '' });
    b.setAttribute('aria-live', 'polite');
    b.onclick = async function () {
      if (b.disabled) return;
      b.disabled = true;
      var said;
      try { said = await run(b); } catch (e) { said = 'لم يُفتح، أعد الضغط'; }
      b.disabled = false;
      b.textContent = said || label;
      if (said) setTimeout(function () { b.textContent = label; }, 2500);
    };
    return b;
  }
  function link(label, url, cls) { return el('a', label, { href: url, className: cls || '' }); }

  function save(f) {
    var a = el('a', '', { href: URL.createObjectURL(f), download: f.name });
    document.body.append(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 60000);
  }
  function shareFile(f) {
    return button('مشاركة', async function (b) {
      b.textContent = 'لحظة…';
      var x = await file(f), d = { files: [x] };
      if (!navigator.canShare || !navigator.canShare(d)) { save(x); return 'نُزّل لتشاركه'; }
      try { await navigator.share(d); } catch (e) {
        if (e.name === 'NotAllowedError') return 'جاهز، اضغط ثانية';
        if (e.name !== 'AbortError') throw e;
      }
    });
  }
  // يُفتَحُ في صفحةِ الملفِّ (malaf)، لا برابطٍ مؤقّت (blob)، لأنّ مشاركةَ الآيفون ترسلُ ذلك الرابطَ ملفًّا ثانيًا فارغًا.
  function openFile(f, kind, page, sura) {
    return el('a', 'افتح', { href: Malaf.link(f.file, pageKey, kind, sura, page), target: '_blank', rel: 'noopener', className: 'main' });
  }
  // أداةُ الطباعةِ في الموقع: يُترَكُ لها الملفُّ في مخزنِ المتصفّح، فتفتحُه من غيرِ أن يختارَه المربّي.
  function tool(f) {
    return button('أداة الطباعة', async function (b) {
      b.textContent = 'لحظة…';
      var x = await file(f), c = await caches.open('tiba3a');
      await c.put('malaf', new Response(x, { headers: { 'X-Name': encodeURIComponent(f.name) } }));
      location.href = '../tiba3a.html#malaf';
    });
  }
  function shareLink(url, text) {
    return button('مشاركة', async function () {
      // المتصفّحُ الذي لا قائمةَ مشاركةٍ فيه يفتحُ واتساب.
      if (!navigator.share) { window.open('https://wa.me/?text=' + encodeURIComponent(text + '\n' + url), '_blank', 'noopener'); return; }
      try { await navigator.share({ title: text, text: text, url: url }); } catch (e) { if (e.name !== 'AbortError') throw e; }
    });
  }
  function copyLink(url) {
    return button('نسخ الرابط', async function () {
      if (await copy(url)) return 'نُسخ ✓';
      prompt('انسخ الرابط من هنا:', url);
    });
  }

  // للمستوى الثالثِ وحدَه، فقد يكونُ عندَ طلّابِه جوّالات. ورابطُه نسخةُ الطالب.
  function qr(url, page, sura) {
    return button('رمز QR', async function (b) {
      b.textContent = 'لحظة…';
      await (await import('../malaf/ramz.js')).default(url, sura, page.level + (/الطالبات/.test(page.edition) ? '، للطالبات' : '، للطلاب'));
    });
  }

  /* الصفحة */
  // أوّلُ الأزرارِ «افتح»، وموضعُه بجانبِ الاسم، وما بعدَه تحتَه.
  function row(title, buttons) {
    var d = el('div', '', { className: 'row' }), t = el('div', '', { className: 'top' }), g = el('div', '', { className: 'btns' });
    t.append(el('h4', title));
    d.append(t);
    if (!buttons) { d.append(el('p', WAIT, { className: 'later' })); return d; }
    t.append(buttons[0]);
    buttons.slice(1).forEach(function (b) { g.append(b); });
    d.append(g);
    return d;
  }
  function picture(cover) { return el('img', '', { src: cover, alt: '', width: 260, height: 369 }); }
  function card(title, cover, rows) {
    var s = el('li', '', { className: cover ? 'card' : 'card wide' }), d = el('div', '', { className: 'in' });
    if (cover) s.append(picture(cover));
    d.append(el('h3', title));
    rows.forEach(function (r) { d.append(r); });
    s.append(d);
    return s;
  }
  // الجاهزُ من السورِ أوّلًا، ثمّ جدولُ المفاتيح، ثمّ أغلفةُ ما لم يجهز.
  function sheet(page, ready, rows, table) {
    var box = document.createDocumentFragment(), ul = el('ul', '', { className: 'list' });
    var soon = page.books.filter(function (b) { return !ready(b); });
    page.books.filter(ready).forEach(function (b) { ul.append(card(b.sura, b.cover, rows(b))); });
    if (table) ul.append(card('جدول المفاتيح', '', [table]));
    if (ul.children.length) box.append(ul);
    if (soon.length) {
      var next = el('ul', '', { className: 'soon' });
      next.style.setProperty('--n', soon.length % 4 ? 3 : 4);
      soon.forEach(function (b) {
        var li = el('li');
        if (b.cover) li.append(picture(b.cover));
        li.append(el('span', b.sura.replace(/^سور(ة|تا) /, '')));
        next.append(li);
      });
      box.append(el('h2', 'سور ' + WAIT), next);
    }
    return box;
  }

  function student(page) {
    var t = page.tables;
    return sheet(page, function (b) { return b.url || b.print; }, function (b) {
      var url = b.url && new URL(b.url, location.href).href;
      return [
        row('الكراسة الإلكترونية', url && [link('افتح', url, 'main'), copyLink(url), shareLink(url, b.sura + '، ' + page.level)].concat(page.level === 'المستوى الثالث' ? qr(url, page, b.sura) : [])),
        row('الكراسة المطبوعة', b.print && [openFile(b.print, 'k', page, b.sura), shareFile(b.print), tool(b.print)])
      ];
    }, t && row('ورقة فارغة يملؤها الطالب بعد كل سورة', [openFile(t.blank, 'f', page), shareFile(t.blank)]));
  }
  function teacher(page) {
    var t = page.tables;
    return sheet(page, function (b) { return b.murabbi || b.guide; }, function (b) {
      var url = b.murabbi && new URL(b.murabbi, location.href).href;
      return [
        row('نسخة المربي الإلكترونية', url && [link('افتح', url, 'main'), copyLink(url), shareLink(url, 'نسخة المربي، ' + b.sura + '، ' + page.level)]),
        row('ملحق المربي المطبوع', b.guide && [openFile(b.guide, 'm', page, b.sura), shareFile(b.guide)])
      ];
    }, t && row('الورقة مملوءة، تراجع بها', [openFile(t.full, 'j', page), shareFile(t.full)]));
  }

  function show(page, who) {
    tabs.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-selected', b.dataset.who === who); });
    document.body.dataset.who = who;
    main.replaceChildren(who === 'murabbi' ? teacher(page) : student(page));
  }

  async function render() {
    var code = location.hash.slice(1), page = null, failed = false;
    try { page = code ? await load(code) : null; if (page) { pageKey = new Uint8Array(await sha('key:' + code)); await malaf; } } catch (e) { failed = true; }
    if (code !== location.hash.slice(1)) return;
    tabs.hidden = !page;
    document.getElementById('title').textContent = page ? page.stage : 'صفحة المشاركة';
    document.getElementById('sub').textContent = page ? page.edition + '، ' + page.level : '';
    var notes = document.getElementById('notes');
    notes.hidden = !(page && page.notes);
    if (page && page.notes) notes.href = page.notes;
    if (!page) {
      main.replaceChildren(el('p', failed ? 'لم تُفتح الصفحة. تحقق من الاتصال ثم أعد المحاولة.'
        : 'هذا الرابط ناقص أو غير صحيح. افتحه كما هو في الرسالة التي وصلتك.', { className: 'note' }));
      return;
    }
    tabs.querySelectorAll('button').forEach(function (b) {
      b.onclick = function () { show(page, b.dataset.who); window.scrollTo(0, 0); };
    });
    show(page, 'talib');
  }

  addEventListener('hashchange', render);
  render();
})();
