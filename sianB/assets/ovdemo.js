/* O-View Medical 기능 데모 — Our Solution 화면에서 스크롤 한 번에 한 기능씩 실행되는 것처럼 보여 준다.
   하위 단계: 0 환자 조회 → 1 영상 판독 → 2 AI 분석 → 3 전체 보기
   - 앞으로: 창이 잠깐 전체로 빠진 뒤 커서가 버튼을 누르고, 다음 화면이 열리며 그 기능 쪽으로 줌인
   - 뒤로: 커서 없이 이전 화면·줌으로 바로 돌아감
   hslide.js가 window.ovStep(dir)을 먼저 부르고, true를 받으면 슬라이드는 넘기지 않는다. */
(function () {
  var demo = document.querySelector('.ov-demo');
  var pf = document.querySelector('.hs-pf');
  if (!demo || !pf) return;

  var cam = demo.querySelector('.ov-cam');
  var f = demo.querySelectorAll('.ov-f');
  var cur = demo.querySelector('.ov-cur');
  var scan = demo.querySelector('.ov-scan');
  var ring = demo.querySelector('.ov-ring');
  var list = document.querySelector('.ov-steps');
  var items = list ? list.querySelectorAll('li') : [];
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var LAST = 3, sub = 0, active = false, timers = [];

  // 줌 대상: 이미지 기준 중심점(%)과 배율
  var VIEW = [
    { x: 55, y: 33, s: 1.45 },   // 0 환자 목록 + 미리보기
    { x: 47, y: 50, s: 1.3 },    // 1 X-ray 영상
    { x: 72, y: 58, s: 1.6 },    // 2 히트맵 + 결과 패널
    { x: 50, y: 50, s: 1 }       // 3 전체
  ];
  var FRAME = [0, 1, 2, 2];
  // 커서가 누르는 곳 (이미지 기준 %)
  var CLICK = [[34, 18.1], [85, 17.8], [93.1, 23.8]];   // 0 임시환자 행, 1 판독, 2 AI 분석

  function at(ms, fn) { timers.push(setTimeout(fn, ms)); }
  function clear() { timers.forEach(clearTimeout); timers = []; }
  function zoom(v) {
    var tx = -v.s * (v.x - 50), ty = -v.s * (v.y - 50), lim = (v.s - 1) * 50;
    tx = Math.max(-lim, Math.min(lim, tx)); ty = Math.max(-lim, Math.min(lim, ty));
    cam.style.transform = 'translate(' + tx + '%,' + ty + '%) scale(' + v.s + ')';
  }
  function frame(k) { f.forEach(function (im, i) { im.classList.toggle('on', i === k); }); }
  function mark(n) {
    items.forEach(function (li, i) { li.classList.toggle('on', i === Math.min(n, 2)); });
    if (list) list.classList.toggle('all', n === LAST);
  }
  function cursor(p, show) {
    if (p) { cur.style.left = p[0] + '%'; cur.style.top = p[1] + '%'; }
    cur.classList.toggle('show', !!show);
  }
  function tap() { cur.classList.remove('tap'); void cur.offsetWidth; cur.classList.add('tap'); }
  function calm() { scan.classList.remove('go'); ring.classList.remove('go'); f[2].classList.remove('scan', 'go'); }

  // n 단계 모습으로 바로 (전환 없이 · 뒤로 갈 때 · 들어올 때)
  function still(n) {
    clear(); calm(); cursor(null, false);
    frame(FRAME[n]); zoom(VIEW[n]); mark(n);
    if (n === LAST && !reduce) ring.classList.add('go');
  }

  // 앞으로 한 단계: 줌아웃 → 커서 클릭 → 다음 화면 → 줌인
  function forward(n) {
    clear(); calm();
    mark(n);
    if (reduce) { still(n); return; }
    if (n === LAST) {                       // AI 결과에서 전체로 빠지며 결과 강조
      zoom(VIEW[LAST]);
      at(900, function () { ring.classList.add('go'); });
      return;
    }
    var from = n - 1;
    zoom(VIEW[3]);                          // 전체로 빠짐
    if (from >= 0) frame(FRAME[from]);
    cursor(from >= 0 ? CLICK[from].map(function (v, i) { return v + (i ? 14 : -10); }) : [62, 60], true);
    at(650, function () { cursor(CLICK[n], true); });             // 누를 곳으로
    at(1300, tap);
    if (n === 0) {                                                // 환자 목록: 행 클릭 후 목록 쪽으로 줌인
      at(1500, function () { cursor(null, false); zoom(VIEW[0]); });
      return;
    }
    if (n === 1) {                                                // 판독 → Review 화면
      at(1450, function () { frame(1); cursor(null, false); });
      at(1750, function () { zoom(VIEW[1]); });
      return;
    }
    // n === 2: AI 분석 → 스캔 라인과 함께 히트맵 화면이 드러남
    at(1450, function () {
      cursor(null, false);
      f[2].classList.add('scan'); void f[2].offsetWidth;
      f[2].classList.add('on', 'go'); scan.classList.add('go');
    });
    at(2950, function () { frame(2); f[2].classList.remove('scan', 'go'); zoom(VIEW[2]); });
  }

  // 슬라이드가 부르는 입구. 처리했으면 true
  window.ovStep = function (dir) {
    if (!active) return false;
    if (dir > 0 && sub < LAST) { sub++; forward(sub); return true; }
    if (dir < 0 && sub > 0) { sub--; still(sub); return true; }
    return false;
  };
  // Clients에서 돌아올 때는 마지막(전체 보기)으로
  var preset = null;
  window.ovPreset = function (n) { preset = n; };

  function sync() {
    var on = pf.classList.contains('win-on');
    if (on && !active) {
      active = true;
      if (preset != null) { sub = preset; preset = null; still(sub); return; }
      sub = 0;
      clear(); calm(); frame(0); zoom(VIEW[3]); mark(0);   // 카드에서 커진 창은 목록 전체 화면으로 시작
      if (!reduce) at(500, function () { forward(0); }); else still(0);
    } else if (!on && active) {
      active = false; clear(); calm(); cursor(null, false);
    }
  }
  new MutationObserver(sync).observe(pf, { attributes: true, attributeFilter: ['class'] });
  frame(0); zoom(VIEW[3]); mark(0);
  sync();
})();
