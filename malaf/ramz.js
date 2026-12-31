/* رمزُ QR لرابطِ كرّاسةٍ إلكترونيّة، يعرضُه المعلّمُ على شاشتِه أو يشاركُه صورة. ويُصنَعُ هنا في الجهازِ نفسِه، فلا يخرجُ الرابطُ إلى خدمةٍ أخرى.
   يُحمَّلُ عندَ أوّلِ ضغطة: (await import('/malaf/ramz.js')).default(الرابط, السورة, الوصف). ويحتاجُ إلى malaf.js. */
let ready, box, shown;
const lib = () => ready || (ready = new Promise((ok, no) =>
  document.head.append(Object.assign(document.createElement('script'), { src: '/assets/vendor/qrcode-generator.js', onload: ok, onerror: no }))).catch(e => { ready = null; throw e; }));

function dialog() {
  document.head.append(Object.assign(document.createElement('style'), { textContent: `
#ramz{width:min(620px,calc(100vw - 24px));max-width:none;max-height:calc(100dvh - 24px);margin:auto;padding:14px 16px 16px;border:0;border-radius:16px;background:#fff;color:#12212E;text-align:center;box-shadow:0 12px 40px #0006}
#ramz::backdrop{background:#0a141cb8}
#ramz canvas{display:block;width:min(100%,calc(100dvh - 190px));height:auto;margin:auto}
#ramz p{margin:0 0 12px;font-size:18px;line-height:1.6;color:#364552}
#ramz div{display:flex;flex-wrap:wrap;gap:8px}
#ramz button{flex:1 1 auto;min-height:46px;padding:4px 18px;border:0;border-radius:99px;background:#E9F0F7;color:#1F4E79;font:inherit;font-size:18px;font-weight:700;cursor:pointer}
#ramz button.go{background:#1F4E79;color:#fff}#ramz [hidden]{display:none}
#ramz button:focus-visible{outline:3px solid #C9A34E;outline-offset:2px}` }));
  box = Object.assign(document.createElement('dialog'), { id: 'ramz', dir: 'rtl' });
  box.innerHTML = '<canvas role="img"></canvas><p>يفتح الطالب كاميرا الجوال ويوجهها إلى الرمز.</p><div><button type="button" class="go">مشاركة الصورة</button><button type="button">تنزيل الصورة</button><button type="button">إغلاق</button></div>';
  document.body.append(box);
  const [s, d, x] = box.querySelectorAll('button');
  s.onclick = async () => {
    let said; try { said = await Malaf.share(shown); } catch (e) { said = 'أعد الضغط'; }
    if (said) { s.textContent = said; setTimeout(() => s.textContent = 'مشاركة الصورة', 2500); }
  };
  d.onclick = () => Malaf.save(shown);
  x.onclick = () => box.close();
  box.onclick = e => { if (e.target === box) box.close(); };
}

export default async function (url, sura, about) {
  await lib();
  if (!box) dialog();
  const q = qrcode(0, 'M'); q.addData(url); q.make();
  const n = q.getModuleCount(), W = 1200, m = Math.floor(960 / n), side = n * m, x0 = (W - side) / 2, top = 250;
  const c = box.querySelector('canvas'), g = c.getContext('2d'), font = getComputedStyle(document.body).fontFamily;
  await Promise.all([document.fonts.load('700 76px ' + font, sura), document.fonts.load('46px ' + font, about)]).catch(() => {});
  c.width = W; c.height = top + side + 110;
  g.fillStyle = '#fff'; g.fillRect(0, 0, W, c.height);
  g.direction = 'rtl'; g.textAlign = 'center';
  g.fillStyle = '#1F4E79'; g.font = '700 76px ' + font; g.fillText(sura, W / 2, 110);
  g.fillStyle = '#364552'; g.font = '46px ' + font; g.fillText(about, W / 2, 190);
  g.fillStyle = '#000';
  for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (q.isDark(r, k)) g.fillRect(x0 + k * m, top + r * m, m, m);
  c.setAttribute('aria-label', 'رمز QR يفتح الكراسة الإلكترونية: ' + sura + '، ' + about);
  const png = await new Promise(ok => c.toBlob(ok, 'image/png'));
  shown = new File([png], ('مفاتيح-السور_رمز-كراسة-' + sura + '_' + about).replace(/، /g, '_').replace(/ /g, '-') + '.png', { type: 'image/png' });
  box.querySelector('p').textContent = /للطالبات/.test(about) ? 'تفتح الطالبة كاميرا الجوال وتوجهها إلى الرمز.' : 'يفتح الطالب كاميرا الجوال ويوجهها إلى الرمز.';
  box.querySelector('button').hidden = !Malaf.can(shown);
  box.showModal();
}
