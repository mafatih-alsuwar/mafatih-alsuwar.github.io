/* ما تشتركُ فيه صفحةُ الملفِّ والمكتبة: قراءةُ الرابطِ المباشر، وجلبُ الملفِّ باسمِه، ومشاركتُه.
   الرابط: #<اسمُ الملفِّ المشفَّر>.<مفتاحُه>.<وصفُه>، وحرفُ p في آخرِه للطباعة. وليس فيه رمزُ صفحةِ المشاركة. */
window.Malaf = (() => {
  const SUWAR = ['سورة الفاتحة', 'سورة الإخلاص', 'سورة الكافرون', 'سورتا الفلق والناس', 'سورة الكوثر', 'سورة العصر', 'سورة الضحى', 'سورة المسد', 'سورة الشرح', 'سورة الماعون', 'سورة الهمزة', 'سورة التين', 'سورتا الفيل وقريش', 'سورة التكاثر', 'سورة العلق', 'سورة الزلزلة', 'سورة القدر', 'سورة القارعة', 'سورة العاديات', 'سورة الطارق', 'سورة البلد', 'سورة الانفطار', 'سورة الشمس', 'سورة الليل', 'سورة الأعلى', 'سورة الغاشية', 'سورة التكوير', 'سورة الفجر', 'سورة الانشقاق', 'سورة البينة', 'سورة عبس', 'سورة المطففين', 'سورة البروج', 'سورة النبأ', 'سورة النازعات', 'سورة النصر'],
    RATIB = ['الأولى', 'الثانية', 'الثالثة', 'الرابعة', 'الخامسة', 'السادسة'], held = {};
  function read(link) {
    const [id, key, w = ''] = link.split('#').pop().split('.'), x = /^([kmsfj])(\d\d)([123])([01])(p?)$/.exec(w);
    if (!/^[0-9a-f]{20}$/.test(id) || !/^[\w-]{43}$/.test(key || '')) return null;
    let title = 'ملف للطباعة';
    if (x) {
      const n = +x[2] - 1;
      title = { k: 'كراسة ' + SUWAR[n], m: 'ملحق المربي، ' + SUWAR[n], s: 'ورقة الصور، ' + SUWAR[n], f: 'جدول المفاتيح فارغًا، المرحلة ' + RATIB[n], j: 'جدول المفاتيح مملوءًا، المرحلة ' + RATIB[n] }[x[1]]
        + '، المستوى ' + ['الأول', 'الثاني', 'الثالث'][x[3] - 1] + (x[4] === '1' ? '، للطالبات' : '، للطلاب');
    }
    return { id, key, title, name: 'مفاتيح-السور_' + title.replace(/، /g, '_').replace(/ /g, '-') + '.pdf', kind: x && x[1], print: !!(x && x[5]) };
  }
  // الرابطُ المباشرُ لملفٍّ في صفحةِ المشاركة: نوعُه k أو m بسورتِه، وf أو j بمرحلتِه.
  function link(id, key, kind, of, page) {
    const n = (/[fj]/.test(kind) ? RATIB.indexOf(page.stage.replace('المرحلة ', '')) : SUWAR.indexOf(of)) + 1,
      l = ['المستوى الأول', 'المستوى الثاني', 'المستوى الثالث'].indexOf(page.level) + 1;
    return new URL('/malaf/', location.href).href + '#' + id + '.' + btoa(String.fromCharCode(...key)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
      + (n && l ? '.' + kind + String(n).padStart(2, '0') + l + (/الطالبات/.test(page.edition) ? 1 : 0) : '');
  }
  // يُجلَبُ مرّةً ثمّ يبقى حاضرًا. وعددُ الخطأِ ٤٠٤ لما ليس موجودًا.
  function get(link) {
    const f = read(link);
    return held[f.id] || (held[f.id] = (async () => {
      const r = await fetch('/nusakh/' + f.id + '.bin', { cache: 'no-cache' });
      if (!r.ok) throw r.status;
      const d = new Uint8Array(await r.arrayBuffer()), raw = Uint8Array.from(atob(f.key.replace(/-/g, '+').replace(/_/g, '/') + '='), c => c.charCodeAt(0));
      const k = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['decrypt']);
      return new File([await crypto.subtle.decrypt({ name: 'AES-GCM', iv: d.slice(0, 12) }, k, d.slice(12))], f.name, { type: 'application/pdf' });
    })().catch(e => { delete held[f.id]; throw e; }));
  }
  const can = file => !!(navigator.canShare && navigator.canShare({ files: [file] }));
  function save(file) {
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(file), download: file.name });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  }
  // يُشارَكُ الملفُّ وحدَه بلا رابطٍ ولا نصّ، فلا يصلُ معه ملفٌّ ثانٍ. ويعودُ بما يُقالُ على الزرّ.
  async function share(file) {
    if (!can(file)) { save(file); return 'نُزّل'; }
    try { await navigator.share({ files: [file] }); } catch (e) {
      if (e.name === 'NotAllowedError') return 'اضغط ثانية';
      if (e.name !== 'AbortError') throw e;
    }
  }
  return { read, link, get, can, save, share };
})();
