/* O-View Medical 사용 흐름 데모
   환자 조회(목록) → 판독 클릭 → 영상 판독 → AI 분석 클릭 → 스캔 라인과 함께 AI 결과 → 결과 강조 → 처음부터 반복
   Our Solution 창이 보일 때(.hs-pf.win-on)만 돌고, 벗어나면 첫 화면으로 되돌려 둔다. */
(function () {
  var demo = document.querySelector('.ov-demo');
  var pf = document.querySelector('.hs-pf');
  if (!demo || !pf) return;

  var f = demo.querySelectorAll('.ov-f');
  var cur = demo.querySelector('.ov-cur');
  var scan = demo.querySelector('.ov-scan');
  var ring = demo.querySelector('.ov-ring');
  var step = demo.querySelector('.ov-step');
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var timers = [], running = false;

  // 클릭 위치 (이미지 기준 %)
  var P = {
    rest: [60, 70],
    row: [34, 18.1],      // 환자 목록 1행 '임시환자'
    read: [85, 17.8],     // 오른쪽 미리보기 '판독'
    ai: [93.1, 23.8],     // 'AI 분석' 버튼
    out: [72, 92]
  };

  function at(ms, fn) { timers.push(setTimeout(fn, ms)); }
  function move(p) { cur.style.left = p[0] + '%'; cur.style.top = p[1] + '%'; }
  function tap() { cur.classList.remove('tap'); void cur.offsetWidth; cur.classList.add('tap'); }
  function label(n, txt) {
    step.classList.add('swap');
    at(250, function () { step.querySelector('b').textContent = n; step.querySelector('em').textContent = txt; step.classList.remove('swap'); });
  }
  function reset() {
    timers.forEach(clearTimeout); timers = [];
    f[0].classList.add('on'); f[1].classList.remove('on'); f[2].classList.remove('on', 'off');
    scan.classList.remove('go'); ring.classList.remove('go'); cur.classList.remove('tap');
    cur.style.transition = 'none'; move(P.rest); cur.style.opacity = '1'; void cur.offsetWidth; cur.style.transition = '';
    step.querySelector('b').textContent = '01'; step.querySelector('em').textContent = '환자 조회';
  }

  function cycle() {
    reset();
    at(700, function () { move(P.row); });
    at(1650, tap);
    at(2100, function () { move(P.read); });
    at(3050, tap);
    at(3250, function () { f[1].classList.add('on'); label('02', '영상 판독'); });
    at(3700, function () { f[0].classList.remove('on'); });
    at(4100, function () { move(P.ai); });
    at(5100, tap);
    at(5300, function () { f[2].classList.add('on'); scan.classList.add('go'); label('03', 'AI 분석'); });
    at(6000, function () { move(P.out); });
    at(7000, function () { ring.classList.add('go'); });
    at(10600, function () { cur.style.opacity = '0'; f[0].classList.add('on'); f[2].classList.add('off'); f[1].classList.remove('on'); });
    at(11300, cycle);
  }

  function sync() {
    var on = pf.classList.contains('win-on');
    if (on && !running) {
      running = true;
      if (reduce) { reset(); f[2].classList.add('on'); f[0].classList.remove('on'); label('03', 'AI 분석'); return; }
      timers.push(setTimeout(cycle, 900));   // 카드가 창으로 커지는 전환이 끝난 뒤 시작
    } else if (!on && running) {
      running = false; reset();
    }
  }

  new MutationObserver(sync).observe(pf, { attributes: true, attributeFilter: ['class'] });
  sync();
})();
