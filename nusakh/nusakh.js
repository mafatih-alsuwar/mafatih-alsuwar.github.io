/*
 * النسخُ الإلكترونيّةُ الجاهزة، مرحلةً مرحلة. لا يُكتَبُ هنا إلّا ما نُشِرَ كتيّبُه.
 *
 * لزيادةِ سورة: يُزادُ سطرُها في مرحلتِها. وfile اسمُها في ملفّاتِ الكتيّبات (kitab-<file>-boys-1.html)،
 * وlevels المستوياتُ الجاهزةُ للطلّابِ والطالبات، وcover صورةُ الغلاف، وفيها {n} تصيرُ boys-1 ونحوَها.
 * لزيادةِ مرحلة: تُنسَخُ marhala-1.html باسمِ marhala-2.html، ويُغيَّرُ فيها data-marhala واسمُ المرحلة،
 * ثمّ يُزادُ سطرُها في NUSAKH في برنامجِ الاستمارة. ومثلُه المستوى الجديدُ في مرحلةٍ قائمة.
 *
 * الروابط: marhala-1.html#boys-1 يعرضُ نسخةً ومستوًى، وmarhala-1.html يعرضُ المرحلةَ كلَّها.
 */
var MARAHIL = {
  1: [
    { sura: 'سورةُ الفاتحة', file: 'fatiha', levels: [1, 2], cover: '../assets/namudhaj/{n}-1.jpg' }
  ]
};

(function () {
  var EDITIONS = { boys: 'الطلّاب', girls: 'الطالبات' };
  var LEVELS = { 1: 'المستوى الأوّل', 2: 'المستوى الثاني', 3: 'المستوى الثالث' };
  var books = MARAHIL[document.body.dataset.marhala] || [];
  var main = document.getElementById('nusakh');

  function section(ed, lv) {
    var ready = books.filter(function (b) { return b.levels.indexOf(lv) >= 0; });
    if (!ready.length) return '';
    var n = ed + '-' + lv;
    return '<section id="' + n + '"><h2>كرّاساتُ ' + EDITIONS[ed] + ': ' + LEVELS[lv] + '</h2><ul class="books">' +
      ready.map(function (b) {
        return '<li><a href="../kitab-' + b.file + '-' + n + '.html"><img src="' + b.cover.replace('{n}', n) +
          '" alt="" width="642" height="909"><b>' + b.sura + '</b><span>افتحْ</span></a></li>';
      }).join('') + '</ul></section>';
  }

  function render() {
    var m = /^#(boys|girls)-([123])$/.exec(location.hash);
    var html = m ? section(m[1], Number(m[2])) : '';
    // بلا رابطٍ خاصّ، أو برابطٍ ليس له جاهز: تُعرَضُ المرحلةُ كلُّها.
    if (!html) ['boys', 'girls'].forEach(function (ed) {
      [1, 2, 3].forEach(function (lv) { html += section(ed, lv); });
    });
    main.innerHTML = html;
  }

  addEventListener('hashchange', render);
  render();
})();
