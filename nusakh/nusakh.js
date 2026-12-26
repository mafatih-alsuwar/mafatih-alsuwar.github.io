/*
 * صفحةُ المشاركة. لكلِّ مرحلةٍ ومستوًى ونسخةٍ رمزٌ عشوائيٌّ بعدَ # في الرابط، ومنه اسمُ ملفِّها ومفتاحُ فكِّه.
 * والملفّاتُ (*.bin) مشفّرة، ومنها المطبوعات، والرموزُ ليست في هذا المستودع، فلا يُعرَفُ منه رابطٌ ولا ما وراءَه.
 */
(function () {
  var main = document.getElementById('nusakh'), tabs = document.getElementById('tabs');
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
  // قارئُ المتصفّحِ فيه الطباعةُ والتنزيل. والمتصفّحُ الذي لا قارئَ فيه، ككثيرٍ من متصفّحاتِ أندرويد، يُنزَّلُ إليه الملفُّ باسمِه.
  function openFile(f) {
    return button('افتح', async function (b) {
      var w = navigator.pdfViewerEnabled === false ? null : window.open('', '_blank');
      b.textContent = 'لحظة…';
      try {
        var x = await file(f);
        if (!w) { save(x); return 'نُزّل، افتحه'; }
        w.location = URL.createObjectURL(x);
      } catch (e) { if (w) w.close(); throw e; }
    }, 'main');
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

  /* الصفحة */
  function row(title, buttons) {
    var d = el('div', '', { className: 'row' }), g = el('div', '', { className: 'btns' });
    d.append(el('h4', title));
    if (buttons) { buttons.forEach(function (b) { g.append(b); }); d.append(g); }
    else d.append(el('p', WAIT, { className: 'later' }));
    return d;
  }
  function card(title, cover, rows) {
    var s = el('li', '', { className: 'card' }), h = el('div', '', { className: 'head' });
    if (cover) h.append(el('img', '', { src: cover, alt: '', width: 642, height: 909 }));
    h.append(el('h3', title));
    s.append(h);
    rows.forEach(function (r) { s.append(r); });
    return s;
  }
  function waiting(book) {
    var li = el('li', '', { className: 'wait' });
    li.append(el('b', book.sura), el('span', WAIT));
    return li;
  }

  function student(page) {
    var ul = el('ul', '', { className: 'list' }), t = page.tables;
    if (t) ul.append(card('جدول المفاتيح', '', [row('ورقة فارغة يملؤها الطالب بعد كل سورة', [openFile(t.blank), shareFile(t.blank)])]));
    page.books.forEach(function (b) {
      if (!b.url && !b.print) { ul.append(waiting(b)); return; }
      var url = b.url && new URL(b.url, location.href).href;
      ul.append(card(b.sura, b.cover, [
        row('النسخة الإلكترونية', url && [link('افتح', url, 'main'), copyLink(url), shareLink(url, b.sura + '، ' + page.level)]),
        row('النسخة المطبوعة', b.print && [openFile(b.print), shareFile(b.print), tool(b.print)])
      ]));
    });
    return ul;
  }
  function teacher(page) {
    var ul = el('ul', '', { className: 'list' }), t = page.tables, help = el('li', 'أول مرة تدرّس من النسخة الإلكترونية؟ ', { className: 'help' });
    help.append(link('اقرأ كيف تدرّس منها', '../tadris.html'));
    ul.append(help);
    if (t) ul.append(card('جدول المفاتيح', '', [row('الورقة مملوءة، تراجع بها', [openFile(t.full), shareFile(t.full)])]));
    page.books.forEach(function (b) {
      if (!b.murabbi && !b.guide) { ul.append(waiting(b)); return; }
      var url = b.murabbi && new URL(b.murabbi, location.href).href;
      ul.append(card(b.sura, b.cover, [
        row('نسخة المربي الإلكترونية', url && [link('افتح', url, 'main'), copyLink(url), shareLink(url, 'نسخة المربي، ' + b.sura + '، ' + page.level)]),
        row('ملحق المربي المطبوع', b.guide && [openFile(b.guide), shareFile(b.guide)])
      ]));
    });
    return ul;
  }

  function show(page, who) {
    tabs.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-selected', b.dataset.who === who); });
    document.body.dataset.who = who;
    main.replaceChildren(who === 'murabbi' ? teacher(page) : student(page));
  }

  async function render() {
    var code = location.hash.slice(1), page = null, failed = false;
    try { page = code ? await load(code) : null; } catch (e) { failed = true; }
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
