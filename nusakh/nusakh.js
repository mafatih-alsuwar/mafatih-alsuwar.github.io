/*
 * صفحةُ النسخِ الإلكترونيّة. لكلِّ مرحلةٍ ومستوًى ونسخةٍ رمزٌ عشوائيٌّ بعدَ # في الرابط، ومنه اسمُ ملفِّها ومفتاحُ فكِّه.
 * والملفّاتُ (*.bin) مشفّرة، والرموزُ ليست في هذا المستودع، فلا يُعرَفُ منه رابطٌ ولا ما وراءَه.
 */
(function () {
  var main = document.getElementById('nusakh');

  function el(tag, text, props) {
    var e = Object.assign(document.createElement(tag), props || {});
    if (text) e.textContent = text;
    return e;
  }
  function sha(text) { return crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)); }

  async function load(code) {
    var id = Array.from(new Uint8Array(await sha('name:' + code)), function (b) { return b.toString(16).padStart(2, '0'); }).join('').slice(0, 20);
    var res = await fetch(id + '.bin', { cache: 'no-cache' });
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(res.status);
    var data = new Uint8Array(await res.arrayBuffer());
    var key = await crypto.subtle.importKey('raw', await sha('key:' + code), 'AES-GCM', false, ['decrypt']);
    var plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: data.slice(0, 12) }, key, data.slice(12));
    return JSON.parse(new TextDecoder().decode(plain));
  }

  async function copy(url) {
    try { await navigator.clipboard.writeText(url); return true; } catch (e) {}
    var t = el('textarea', '', { value: url });
    document.body.append(t); t.select();
    var ok = document.execCommand('copy');
    t.remove();
    return ok;
  }

  // السورةُ التي لم يجهزْ كتيّبُها ليس لها url، فيظهرُ اسمُها في موضعِه من خطّةِ الدروس.
  function waiting(book) {
    var li = el('li', '', { className: 'wait' });
    li.append(el('b', book.sura), el('span', 'تُضاف حين تجهز'));
    return li;
  }

  function card(book, level) {
    var url = new URL(book.url, location.href).href;
    var li = el('li'), pic = el('a', '', { href: url, tabIndex: -1 }), box = el('div', '', { className: 'do' });
    pic.setAttribute('aria-hidden', 'true');
    pic.append(el('img', '', { src: book.cover, alt: '', width: 642, height: 909 }));

    var bCopy = el('button', 'نسخ الرابط', { type: 'button' });
    bCopy.setAttribute('aria-live', 'polite');
    bCopy.onclick = async function () {
      if (!await copy(url)) { prompt('انسخ الرابط من هنا:', url); return; }
      bCopy.textContent = 'نُسخ ✓'; bCopy.classList.add('done');
      setTimeout(function () { bCopy.textContent = 'نسخ الرابط'; bCopy.classList.remove('done'); }, 2000);
    };

    var bShare = el('button', 'مشاركة الرابط', { type: 'button' });
    bShare.onclick = function () {
      var text = book.sura + '، ' + level;
      // المتصفّحُ الذي لا قائمةَ مشاركةٍ فيه يفتحُ واتساب.
      if (navigator.share) navigator.share({ title: text, text: text, url: url }).catch(function () {});
      else open('https://wa.me/?text=' + encodeURIComponent(text + '\n' + url), '_blank', 'noopener');
    };

    box.append(el('b', book.sura), el('a', 'افتح', { href: url }), bCopy, bShare);
    // نسخةُ المربّي بلا نسخٍ ولا مشاركة، حتى لا تُرسَلَ إلى الأولادِ خطأً.
    if (book.murabbi) box.append(el('a', 'نسخة المربي', { href: book.murabbi, className: 'murabbi' }));
    li.append(pic, box);
    return li;
  }

  async function render() {
    var code = location.hash.slice(1), page = null, failed = false;
    try { page = code ? await load(code) : null; } catch (e) { failed = true; }
    if (code !== location.hash.slice(1)) return;
    if (!page) {
      document.getElementById('title').textContent = 'النسخ الإلكترونية';
      main.replaceChildren(el('p', failed ? 'لم تُفتح الصفحة. تحقق من الاتصال ثم أعد المحاولة.'
        : 'هذا الرابط ناقص أو غير صحيح. افتحه كما هو في الرسالة التي وصلتك.', { className: 'note' }));
      return;
    }
    document.getElementById('title').textContent = 'النسخ الإلكترونية: ' + page.stage;
    var ul = el('ul', '', { className: 'books' });
    page.books.forEach(function (b) { ul.append(b.url ? card(b, page.level) : waiting(b)); });
    main.replaceChildren(el('h2', page.edition + ': ' + page.level), ul);
  }

  addEventListener('hashchange', render);
  render();
})();
