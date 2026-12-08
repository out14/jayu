/* 메인 가로 슬라이드: 메인 → What We Do 01~04 → How we work 05 → Portfolio 06
   - 화면을 고정한 채 세로 스크롤(휠·터치·키보드) 한 번에 한 장씩 오른쪽→왼쪽으로 넘긴다(스냅).
   - 배경 라인(a1)은 끊기지 않고 이어지며(a2), 장마다 해당 서비스 그림 모양으로 바뀐다.
   - 05(How we work)에서는 모든 라인이 Step 선 한 줄로 모인다.
   - 06(Portfolio)은 흰 배경이 위에서 덮고, 스크롤 한 번마다 카드 묶음 → 펼침 → 목록 순으로 한 단계씩 진행한다.
   - 07(Our Solution)은 목록 카드가 다시 합쳐지고 맨 앞 카드가 O-View 창 크기로 늘어나 창이 되며, 왼쪽 글이 오른쪽에서 들어온다.
   - 08(Clients)은 O-View 창이 로고 카드 한 장으로 줄고, 옆으로 로고 카드가 붙어 흐르는 띠가 된다.
   - 09(Contact)는 흐르던 로고 띠가 멈추고 가운데 로고 카드가 화면 전체로 커져 하늘색 Contact 화면이 된다.
     점무늬가 가운데부터 퍼지고 글·버튼이 오른쪽에서 들어온다.
   - 마지막 장에서 더 내리면 고정을 풀고 다음 섹션으로 세로 스크롤한다. */
(function () {
  var hs = document.querySelector('.hs');
  if (!hs) return;
  // 새로고침해도 항상 00 메인(맨 위)에서 시작한다. 중간 위치가 복원되면 슬라이드가 동작하지 않는다.
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  if (!location.hash || location.hash === '#biz') window.scrollTo(0, 0);
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var track = hs.querySelector('.hs-track');
  var panels = [].slice.call(hs.querySelectorAll('.hs-panel'));
  var dots = [].slice.call(hs.querySelectorAll('.hs-prog button'));
  var pf = hs.querySelector('.hs-pf');        // 06 Portfolio: 트랙 위에 덮이는 흰 화면
  var TRACK_LAST = panels.length - 1;
  var PF0 = panels.length;                    // 06 Portfolio 첫 단계 번호
  var PF_STEPS = 6;                           // 0 묶음 → 1 펼침 → 2 목록 → 3 Our Solution → 4 Clients → 5 Contact (스크롤 한 번에 한 단계)
  var LAST = pf ? PF0 + PF_STEPS - 1 : TRACK_LAST;
  var MOVE_MS = reduce ? 0 : 1000;   // 한 장 넘어가는 시간
  var LOCK_MS = reduce ? 200 : 450;  // 넘어간 직후 잠깐만 추가 입력 무시 (그 뒤로는 넘어가는 중에도 다음 장으로)
  var idx = 0, lockUntil = 0;

  /* ---------- 배경 라인 ---------- */
  var cv = hs.querySelector('.hs-bg'), ctx = cv.getContext('2d');
  var W = 0, H = 0, dpr = 1, S = 1, OX = 0, OY = 0;
  var N = 30, P = 150;           // 라인 수, 라인당 점 수
  var VW = 1440, VH = 900;       // 설계 좌표
  var AX = 1010;                 // 그림 중심 x (오른쪽, 문구와 겹치지 않게)
  var STEP_Y = 700;              // 05의 Step 선 높이 (설계 좌표, size()에서 실제 위치로 맞춤)
  var lines = [];
  for (var i = 0; i < N; i++) {
    var r = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1;
    lines.push({
      g: (i * 7) % 3,
      w: 0.7 + ((r * 3.1) % 1) * 0.8,
      o: Math.min(0.85, (0.08 + 0.5 * Math.pow(i / (N - 1), 1.5)) * (0.4 + r * 1.1)),
      dur: 9 + (i % 6) * 1.4,
      ph: r * 6.283
    });
  }
  var COLORS = [['#3EB1CE', '#4F7CFF'], ['#4F7CFF', '#8B5CF6'], ['#3EB1CE', '#4F7CFF', '#8B5CF6']];
  var grads = [];

  function sm(a, b, x) { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }
  function rrect(cx, cy, w, h, rad, t) {
    // 왼쪽 가운데에서 시작해 시계 방향으로 한 바퀴
    var sx = w - 2 * rad, sy = h - 2 * rad, arc = Math.PI * rad / 2;
    var L = 2 * sx + 2 * sy + 4 * arc, d = t * L;
    var segs = [
      ['l', sy / 2, cx - w / 2, cy, 0, -1],
      ['a', arc, cx - w / 2 + rad, cy - h / 2 + rad, Math.PI],
      ['l', sx, cx - w / 2 + rad, cy - h / 2, 1, 0],
      ['a', arc, cx + w / 2 - rad, cy - h / 2 + rad, -Math.PI / 2],
      ['l', sy, cx + w / 2, cy - h / 2 + rad, 0, 1],
      ['a', arc, cx + w / 2 - rad, cy + h / 2 - rad, 0],
      ['l', sx, cx + w / 2 - rad, cy + h / 2, -1, 0],
      ['a', arc, cx - w / 2 + rad, cy + h / 2 - rad, Math.PI / 2],
      ['l', sy / 2, cx - w / 2, cy + h / 2 - rad, 0, -1]
    ];
    for (var k = 0; k < segs.length; k++) {
      var s = segs[k];
      if (d <= s[1] || k === segs.length - 1) {
        if (s[0] === 'l') return [s[2] + s[4] * d, s[3] + s[5] * d];
        var a = s[4] + d / rad;
        return [s[2] + Math.cos(a) * rad, s[3] + Math.sin(a) * rad];
      }
      d -= s[1];
    }
  }
  function ell(cx, cy, rx, ry, rot, t) {
    var a = Math.PI + t * 2 * Math.PI, c = Math.cos(rot), s = Math.sin(rot);
    var x = Math.cos(a) * rx, y = Math.sin(a) * ry;
    return [cx + x * c - y * s, cy + x * s + y * c];
  }

  // 장마다 라인 i의 모양: (i, t, p) → [x, y]   t: 0~1, p: 시간에 따른 흔들림
  var SHAPES = [
    // 00 메인: 히어로 물결 (waves.js와 같은 식)
    function (i, t, p) {
      var x = -40 + 1520 * t;
      var y = 500 + Math.sin(x * 0.0036 + i * 0.17 + p) * (60 + i * 2.4) + Math.sin(x * 0.0012 - i * 0.06 - p * 0.6) * 90 - i * 5 + 70;
      return [x, y];
    },
    // 01 공공 SI: 넓게 퍼진 라인이 모여 상자 안으로 들어간다
    function (i, t, p) {
      var x = -40 + 1520 * t, c = (i - (N - 1) / 2);
      var k = 1 - sm(120, AX - 40, x) * 0.94 + sm(AX + 160, 1480, x) * 0.1;
      var y = 450 + (c * 24 + Math.sin(x * 0.004 + i * 0.3 + p) * 40) * k;
      return [x, y];
    },
    // 02 기업 업무: 크게 출렁이는 물결이 오른쪽 막대 차트로 모인다
    function (i, t, p) {
      var x = -40 + 1520 * t, c = (i - (N - 1) / 2);
      var conv = 1 - sm(200, AX + 230, x) * 0.95;
      var y = 470 + conv * (c * 15 - 230 * Math.sin((x + 120) * 0.0044 + p * 0.5) * (0.55 + 0.45 * (1 - i / N)));
      return [x, y];
    },
    // 03 웹·앱: 안쪽 라인은 겹친 둥근 사각형, 나머지는 바닥의 잔잔한 물결
    function (i, t, p) {
      var R = 7, q = N - 1 - i;   // 밝은 라인부터 사각형을 맡는다
      if (q < R) {
        var k = q, sc = 0.82;
        return rrect(AX, 430, (343 + 96 * k) * sc, (536 + 52 * k) * sc, (70 + 10 * k) * sc, t);
      }
      var x = -40 + 1520 * t, j = i;
      return [x, 700 + j * 6 + Math.sin(x * 0.003 + j * 0.25 + p) * 34 - Math.sin(x * 0.0011 + p * 0.4) * 30];
    },
    // 04 AI·데이터: 궤도(타원)와 하나로 흐르는 점선 물결
    function (i, t, p) {
      var O = [[420, 175, 0.24], [305, 124, -0.12], [178, 80, -0.36], [96, 96, 0]];
      var q = N - 1 - i;
      if (q < 4) return ell(AX, 450, O[q][0], O[q][1], O[q][2] + p * 0.05, t);
      var x = -40 + 1520 * t, j = i - 13;
      return [x, 470 + j * 3.2 + Math.sin((x - 120) * 0.0052 + 1.3 + p * 0.4) * 170];
    },
    // 05 How we work: 모든 라인이 왼쪽에서 모여 Step 01~07을 잇는 한 줄이 된다
    function (i, t, p) {
      var x = -40 + 1520 * t, c = (i - (N - 1) / 2);
      var k = 1 - sm(-40, 560, x) * 0.99;
      return [x, STEP_Y + (c * 22 + Math.sin(x * 0.004 + i * 0.3 + p) * 60) * k];
    }
  ];

  while (SHAPES.length <= LAST) SHAPES.push(SHAPES[5]);   // 06 Portfolio: 라인은 Step 선 상태 그대로 (흰 배경 아래)

  // 장마다 덧그림 (상자·막대·휴대폰·궤도 점)
  // d: 그려지는 진행도 0~1. 장이 바뀐 뒤 선이 따라 그려지듯 나타난다 (SVG 선 그리기와 같은 효과)
  function rrLen(w, h, r) { return 2 * (w + h) - (8 - 2 * Math.PI) * r; }
  function dash(len, q) { q = Math.max(0, Math.min(1, q)); ctx.setLineDash([len * q, len + 10]); ctx.lineDashOffset = 0; }
  function overlay(s, a, p, d) {
    if (a <= 0.01 || d <= 0) return;
    ctx.save(); ctx.globalAlpha = a;
    if (s === 1) {             // 공공 SI: 상자 테두리 → 원 → 가운데 점
      var bw = 290, bh = 214, br = 36;
      ctx.strokeStyle = '#4F7CFF'; ctx.lineWidth = 1.4; dash(rrLen(bw, bh, br), sm(0, 0.6, d));
      rr(AX - 145, 343, bw, bh, br); ctx.stroke();
      ctx.strokeStyle = 'rgba(62,177,206,.35)'; dash(2 * Math.PI * 64, sm(0.35, 0.8, d));
      ctx.beginPath(); ctx.arc(AX - 33, 450, 64, -Math.PI / 2, Math.PI * 1.5); ctx.stroke();
      ctx.setLineDash([]);
      var k1 = sm(0.7, 1, d);
      if (k1 > 0) { ctx.fillStyle = '#3EB1CE'; ctx.beginPath(); ctx.arc(AX - 33, 450, (21 + Math.sin(p * 2) * 1.5) * k1, 0, 7); ctx.fill(); }
    } else if (s === 2) {      // 기업 업무: 바닥선이 그어지고 막대가 차례로 자라 오른다
      var hs2 = [160, 235, 310, 396], cols = ['#1E2246', '#302C6B', '#463A95', '#5C46B4'];
      ctx.strokeStyle = 'rgba(140,130,230,.35)'; ctx.lineWidth = 1.2;
      var bl = sm(0, 0.35, d);
      ctx.beginPath(); ctx.moveTo(AX + 45, 803); ctx.lineTo(AX + 45 + 350 * bl, 803); ctx.stroke();
      for (var b = 0; b < 4; b++) {
        var g = sm(0.2 + b * 0.12, 0.62 + b * 0.12, d), hh = hs2[b] * g;
        if (hh < 1) continue;
        ctx.fillStyle = cols[b]; rr(AX + 63 + b * 86, 803 - hh, 48, hh, Math.min(10, hh / 2)); ctx.fill();
      }
    } else if (s === 3) {      // 웹·앱: 휴대폰 테두리가 그려진 뒤 화면이 채워지고 홈 바가 그어진다
      var pw = 236 * 0.82, ph = 386 * 0.82, pr = 46 * 0.82;
      var fl = sm(0.45, 0.85, d);
      if (fl > 0) { ctx.save(); ctx.globalAlpha = a * fl; ctx.fillStyle = '#0D1E25'; rr(AX - pw / 2, 430 - ph / 2, pw, ph, pr); ctx.fill(); ctx.restore(); }
      ctx.strokeStyle = '#3EB1CE'; ctx.lineWidth = 1.4; dash(rrLen(pw, ph, pr), sm(0, 0.65, d));
      rr(AX - pw / 2, 430 - ph / 2, pw, ph, pr); ctx.stroke();
      ctx.setLineDash([]);
      var hb = sm(0.75, 1, d);
      if (hb > 0) { ctx.beginPath(); ctx.moveTo(AX - 36 * hb, 430 + 128); ctx.lineTo(AX + 36 * hb, 430 + 128); ctx.stroke(); }
    } else if (s === 4) {      // AI·데이터: 가운데 별이 생기고, 점이 가운데부터 퍼지며, 연결선이 뻗어 노드가 그려진다
      var cg = sm(0, 0.3, d);
      for (var gx = 0; gx < 15; gx++) for (var gy = 0; gy < 9; gy++) {
        var x = 44 + gx * 102, y = 75 + gy * 107, dd = Math.hypot((x - AX) / 640, (y - 450) / 420);
        var pd = sm(0.1 + dd * 0.35, 0.3 + dd * 0.35, d);
        if (pd <= 0) continue;
        ctx.fillStyle = 'rgba(62,177,206,' + Math.max(0.06, 0.5 - dd * 0.45) + ')';
        ctx.beginPath(); ctx.arc(x, y, 6 * pd, 0, 7); ctx.fill();
      }
      var nodes = [[-322, -194], [279, -216], [-258, 181], [354, 171]];
      ctx.strokeStyle = 'rgba(111,107,240,.7)'; ctx.lineWidth = 1;
      var ln = sm(0.25, 0.7, d);
      nodes.forEach(function (n) {
        var sx = AX - n[0] * 0.12, sy = 450 - n[1] * 0.12;
        ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + (AX + n[0] - sx) * ln, sy + (450 + n[1] - sy) * ln); ctx.stroke();
      });
      ctx.strokeStyle = '#7FD3E6'; ctx.lineWidth = 1.4; ctx.fillStyle = '#04060B';
      var nc = sm(0.6, 1, d);
      if (nc > 0) nodes.forEach(function (n) {
        ctx.beginPath(); ctx.arc(AX + n[0], 450 + n[1], 18 * (0.6 + 0.4 * nc), 0, 7); ctx.globalAlpha = a * nc; ctx.fill();
        ctx.globalAlpha = a; dash(2 * Math.PI * 18, nc);
        ctx.beginPath(); ctx.arc(AX + n[0], 450 + n[1], 18, -Math.PI / 2, Math.PI * 1.5); ctx.stroke();
      });
      ctx.setLineDash([]);
      if (cg > 0) { ctx.fillStyle = '#3EB1CE'; ctx.beginPath(); ctx.arc(AX, 450, 48 * cg, 0, 7); ctx.fill(); }
    }
    ctx.restore();
  }
  function rr(x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  // 장이 바뀔 때 from → to 로 모양을 섞는다
  var DRAW_MS = 1600;   // 오른쪽 그림이 그려지는 시간
  var fromShape = null, from = 0, to = 0, mStart = 0, MORPH_MS = reduce ? 0 : 1300, t0 = null, drawIn = reduce ? 1 : 0;
  var intro = document.documentElement.classList.contains('no-intro') ? 0.2 : 3.0;
  function ease(x) { return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }

  function size() {
    var b = cv.getBoundingClientRect();
    dpr = Math.min(2, window.devicePixelRatio || 1); W = b.width; H = b.height;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    S = Math.max(W / VW, H / VH);
    // 넓은 화면은 가운데 기준, 좁은 화면은 그림이 오른쪽 끝에 걸리도록
    OX = W / VW >= H / VH ? 0 : Math.min(0, W - (AX + 450) * S);
    OY = (H - VH * S) / 2;
    var ol = hs.querySelector('.hs-steps');
    if (ol) STEP_Y = (ol.getBoundingClientRect().top - hs.getBoundingClientRect().top - OY) / S;
    grads = COLORS.map(function (st) {
      var g = ctx.createLinearGradient(0, 0, VW, 0);
      st.forEach(function (c, k) { g.addColorStop(k / (st.length - 1), c); });
      return g;
    });
  }

  var raf = 0, visible = true;
  function frame(ts) {
    raf = 0;
    if (t0 === null) t0 = ts;
    var t = (ts - t0) / 1000;
    var m = MORPH_MS ? Math.min(1, (ts - mStart) / MORPH_MS) : 1;
    if (mStart === 0) m = 1;
    var e = ease(m);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    ctx.setTransform(dpr * S, 0, 0, dpr * S, dpr * OX, dpr * OY);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    var A = fromShape || SHAPES[from], B = SHAPES[to];
    for (var i = 0; i < N; i++) {
      var L = lines[i];
      var pr = reduce ? 1 : Math.min(1, Math.max(0, (t - intro - i * 0.035) / 2.4));
      if (pr <= 0) continue;
      pr = ease(pr);
      var p = reduce ? 0 : 0.7 * Math.sin(6.283 * t / L.dur + L.ph) - 0.7 * Math.sin(L.ph);
      var n = Math.max(2, Math.round(P * pr));
      ctx.beginPath();
      for (var k = 0; k < n; k++) {
        var u = k / (P - 1), b = B(i, u, p), x = b[0], y = b[1];
        if (e < 1) { var a = A(i, u, p); x = a[0] + (b[0] - a[0]) * e; y = a[1] + (b[1] - a[1]) * e; }
        if (k === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = grads[L.g]; ctx.globalAlpha = L.o; ctx.lineWidth = L.w / Math.max(1, S * 0.9);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    // 덧그림은 이전 장 것이 먼저 사라지고 새 장 것이 나중에 나타난다
    if (from !== to && e < 1) overlay(from, 1 - sm(0, 0.45, e), t, 1);
    // 새 장 그림: 라인이 거의 모인 뒤(전환 55% 지점)부터 DRAW_MS 동안 선이 그려진다
    var dIn = from === to || reduce || !MORPH_MS ? 1 : Math.min(1, Math.max(0, (ts - mStart - MORPH_MS * 0.55) / DRAW_MS));
    overlay(to, from === to ? sm(0.6, 1, Math.min(1, (t - intro) / 2.4)) : sm(0.5, 0.7, e), t, dIn);
    if (to === 0) { ctx.fillStyle = 'rgba(4,6,11,.35)'; ctx.fillRect(-2000, -2000, 6000, 6000); }
    else if (from === 0 && e < 1) { ctx.fillStyle = 'rgba(4,6,11,' + (0.35 * (1 - e)) + ')'; ctx.fillRect(-2000, -2000, 6000, 6000); }
    if (!reduce && visible) raf = requestAnimationFrame(frame);
    else if (reduce && m < 1) raf = requestAnimationFrame(frame);
  }
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }
  size(); kick();
  addEventListener('resize', function () { size(); kick(); });
  addEventListener('load', size);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(size);
  if ('IntersectionObserver' in window) new IntersectionObserver(function (en) { visible = en[0].isIntersecting; if (visible) kick(); }).observe(hs);

  /* ---------- 넘기기 ----------
     슬라이드 구간에서는 페이지 세로 스크롤을 잠그고(html overflow:hidden),
     입력 한 번(트랙패드 한 번 쓸기 = 관성 포함 연속 신호)에 딱 한 장만 넘긴다.
     마지막 장에서 새로 한 번 더 내리면 잠금을 풀고 다음 섹션으로 내려간다. */
  var root = document.documentElement;
  var locked = false;
  function lock() { locked = true; root.style.overflow = 'hidden'; }
  function unlock() { locked = false; root.style.overflow = ''; }

  function paintNav() {
    dots.forEach(function (d) {
      var r = (d.getAttribute('data-range') || '').split('-');
      var cur = r.length === 2 && idx >= +r[0] && idx <= +r[1];
      d.setAttribute('aria-current', cur ? 'true' : 'false');
      d.querySelectorAll('b[data-s]').forEach(function (b) { b.classList.toggle('on', idx >= +b.getAttribute('data-s')); });
    });
  }
  function go(n) {
    n = Math.max(0, Math.min(LAST, n));
    if (n === idx) return;
    // 넘어가는 도중이면 지금 보이는 모양에서 이어서 바뀌게 한다
    var nowT = performance.now();
    var e0 = mStart && MORPH_MS ? ease(Math.min(1, (nowT - mStart) / MORPH_MS)) : 1;
    if (e0 < 1) {
      var a0 = fromShape || SHAPES[from], b0 = SHAPES[to];
      fromShape = function (i, u, p) { var a = a0(i, u, p), b = b0(i, u, p); return [a[0] + (b[0] - a[0]) * e0, a[1] + (b[1] - a[1]) * e0]; };
    } else fromShape = null;
    from = to; to = n; mStart = nowT;
    idx = n; lockUntil = Date.now() + (pf && n >= PF0 ? Math.max(LOCK_MS, reduce ? 0 : 750) : LOCK_MS);   // 흰 화면 단계는 장면 변화가 커서 조금 길게
    var tn = Math.min(n, TRACK_LAST);
    track.style.transform = 'translate3d(' + (-100 * tn) + '%,0,0)';
    hs.setAttribute('data-i', n);
    panels.forEach(function (pn, k) {
      pn.classList.toggle('on', k === tn);
      pn.setAttribute('aria-hidden', k === n ? 'false' : 'true');
      if ('inert' in pn) pn.inert = k !== n;
    });
    if (pf) {
      var onPf = n >= PF0, wasPf = pf.classList.contains('on');
      pf.classList.toggle('on', onPf);
      hs.classList.toggle('pf-on', onPf);
      pf.setAttribute('aria-hidden', onPf ? 'false' : 'true');
      if ('inert' in pf) pf.inert = !onPf;
      lightHeader();
      if (onPf) pfTo(n - PF0, !wasPf); else if (wasPf) pfReset();
    }
    paintNav();
    kick();
  }
  panels.forEach(function (pn, k) { if (k) { pn.setAttribute('aria-hidden', 'true'); if ('inert' in pn) pn.inert = true; } });
  paintNav();

  /* ---------- 흰 화면 단계 (06 Portfolio · 07 Our Solution · 08 Clients) ----------
     st 0 카드 묶음 → 1 비스듬히 펼침 → 2 목록 → 3 O-View 화면 → 4 고객사 로고 띠
     2↔3, 3↔4 는 대역 상자(.pf-ghost)가 카드 ↔ O-View 창 ↔ 로고 카드로 크기·모양을 이어서 바꾼다. */
  var cards = pf ? [].slice.call(pf.querySelectorAll('.pf-card')) : [];
  var soWin = pf ? pf.querySelector('.pf-so .win') : null;
  var ghost = pf ? pf.querySelector('.pf-ghost') : null;
  // 고객사 로고 띠: 원본은 같은 묶음이 2번 들어 있다(묶음 = 절반). 한 묶음을 더 붙여 3묶음으로 만들고,
  // 가운데 묶음의 첫 카드를 콘텐츠 왼쪽 선(1240px 기준)에 맞춘다. 그 왼쪽은 첫 묶음 끝부분이 채운다.
  var clTrack = pf ? pf.querySelector('.pf-cl-track') : null, logo0 = null, SET = 0;
  if (clTrack) {
    var kids = [].slice.call(clTrack.children); SET = kids.length / 2;
    kids.slice(0, SET).forEach(function (k) { var c = k.cloneNode(true); c.setAttribute('aria-hidden', 'true'); clTrack.appendChild(c); });
    kids = [].slice.call(clTrack.children);
    logo0 = kids[SET]; logo0.classList.add('first');
    kids.forEach(function (k, i) { k.style.setProperty('--d', (i > SET ? (i - SET) * 0.06 : 0.2) + 's'); });
  }
  function clLayout() {
    if (!clTrack) return;
    var kids = clTrack.children, setW = kids[SET].offsetLeft - kids[0].offsetLeft;
    var x0 = Math.max(32, (innerWidth - 1240) / 2 + 32);
    clTrack.style.setProperty('--a', (x0 - setW) + 'px');
    clTrack.style.setProperty('--b', (x0 - 2 * setW) + 'px');
  }
  clLayout(); addEventListener('resize', clLayout);
  if (ghost && logo0) ghost.querySelector('.g-logo').innerHTML = logo0.innerHTML;
  var pfStage = -1;
  var pfTimers = [];
  function pfClear() { pfTimers.forEach(clearTimeout); pfTimers = []; }
  function at(ms, fn) { pfTimers.push(setTimeout(fn, ms)); }
  var EASE = 'cubic-bezier(.65,0,.25,1)';
  function setCards(fn, dur, stagger) {
    cards.forEach(function (c, k) {
      var d = k * (stagger || 0);
      c.style.transition = dur ? 'transform ' + dur + 'ms ' + EASE + ' ' + d + 'ms, opacity .5s ease ' + d + 'ms' : 'none';
      fn(c, k);
    });
  }
  // 목록 자리(변형 없음) 기준으로, 화면 가운데까지의 거리와 카드 크기
  function offsets() {
    var vw = innerWidth, vh = innerHeight;
    return cards.map(function (c) {
      var t = c.style.transform; c.style.transition = 'none'; c.style.transform = 'none';
      var r = c.querySelector('.glass').getBoundingClientRect();
      c.style.transform = t;
      return { x: vw / 2 - (r.left + r.width / 2), y: vh * 0.56 - (r.top + r.height / 2), w: r.width, h: r.height };
    });
  }
  var PO = [];
  function measure() { PO = offsets(); }
  function stackT(o, k) {     // 가운데 한 장처럼 겹친 묶음
    return 'translate3d(' + o.x + 'px,' + (o.y + 40) + 'px,' + (-k * 26) + 'px) rotateY(-24deg) rotateX(6deg) scale(1.25)';
  }
  function fanT(o, k, n) {     // 비스듬히 줄지어 펼친 상태 (레퍼런스 첫 화면)
    var c = k - (n - 1) / 2, gap = Math.min(190, o.w * 0.48);
    return 'translate3d(' + (o.x + c * gap) + 'px,' + (o.y - c * 22) + 'px,' + (-Math.abs(c) * 30) + 'px) rotateY(-46deg) rotateX(4deg) scale(1.08)';
  }
  // 화면 좌표 → .hs-pf 안 좌표
  function rel(r) { var p = pf.getBoundingClientRect(); return { l: r.left - p.left, t: r.top - p.top, w: r.width, h: r.height }; }
  function winRect() { return rel(soWin.getBoundingClientRect()); }
  function logoRect() { return rel(logo0.getBoundingClientRect()); }
  // O-View 창 가운데에 모인 카드 한 장의 크기 (창 너비의 62%, 카드 비율 그대로)
  function mergedRect() {
    var w = winRect(), o = PO[0], mw = w.w * 0.62, mh = mw * o.h / o.w;
    return { l: w.l + (w.w - mw) / 2, t: w.t + (w.h - mh) / 2, w: mw, h: mh };
  }
  function mergeT(o, k) {
    var w = winRect(), p = pf.getBoundingClientRect();
    var cx = innerWidth / 2 - o.x - p.left, cy = innerHeight * 0.56 - o.y - p.top;
    return 'translate3d(' + (w.l + w.w / 2 - cx) + 'px,' + (w.t + w.h / 2 - cy) + 'px,' + (-k * 4) + 'px) scale(' + (w.w * 0.62 / o.w) + ')';
  }
  function ghostSet(r, mode, dur) {
    ghost.style.transition = dur ? ['left', 'top', 'width', 'height', 'border-radius'].map(function (q) { return q + ' ' + dur + 'ms ' + EASE; }).join(',') : 'none';
    ghost.style.display = 'block';
    ghost.style.left = r.l + 'px'; ghost.style.top = r.t + 'px'; ghost.style.width = r.w + 'px'; ghost.style.height = r.h + 'px';
    ghost.style.borderRadius = mode === 'logo' ? '14px' : mode === 'ct' ? '0px' : '18px';
    ghost.setAttribute('data-m', mode);
  }
  function ghostMove(from, fm, to, tm, dur) { ghostSet(from, fm, 0); void ghost.offsetWidth; ghostSet(to, tm, dur); }
  function ghostHide() { ghost.style.display = 'none'; }
  function ghostShown() { return ghost.style.display === 'block'; }
  // 앞 전환이 끝나기 전에 다음 전환이 오면, 대역 상자가 지금 보이는 자리·모양에서 출발한다
  function ghostFrom(r, m) {
    if (ghostShown()) {
      var cur = rel(ghost.getBoundingClientRect()), mode = ghost.getAttribute('data-m');
      ghostSet(cur, mode, 0); return { r: cur, m: mode };
    }
    return { r: r, m: m };
  }
  function cardsShown() { return cards.some(function (c) { return parseFloat(getComputedStyle(c).opacity) > 0.05; }); }
  function hideCards(ms) { setCards(function (c) { c.style.opacity = 0; }, ms ? 1 : 0, 0); if (ms) cards.forEach(function (c) { c.style.transition = 'opacity ' + ms + 'ms ease'; }); }
  function flags(st) {
    var wasCl = pf.classList.contains('cl-on');
    pf.classList.toggle('so-on', st >= 3);          // Portfolio 타이틀 퇴장 + O-View 글
    pf.classList.toggle('cl-on', st >= 4);          // O-View 글 퇴장 + Clients 타이틀·후기
    pf.classList.toggle('cl-out', st === 5);        // Contact로 덮일 때 Clients 타이틀·후기 퇴장
    if (st >= 4 && !wasCl) setQ(0);                 // 들어올 때마다 후기 01부터
  }
  // 08 Clients 고객 후기: 막대가 다 차면(6초) 다음 후기로. 번호를 누르면 그 후기로
  var qItems = pf ? [].slice.call(pf.querySelectorAll('.cl-voice .q')) : [];
  var qBtns = pf ? [].slice.call(pf.querySelectorAll('.cl-voice .qnav button')) : [];
  var qCur = 0;
  function setQ(i) {
    qCur = i;
    qItems.forEach(function (q, k) { q.classList.toggle('on', k === i); q.setAttribute('aria-hidden', k === i ? 'false' : 'true'); });
    qBtns.forEach(function (b, k) {
      b.classList.toggle('done', k < i);
      b.setAttribute('aria-current', k === i ? 'true' : 'false');
      var bar = b.querySelector('.qb i'); bar.style.animation = 'none'; void bar.offsetWidth; bar.style.animation = '';
    });
  }
  qBtns.forEach(function (b, k) { b.addEventListener('click', function () { setQ(k); }); });
  if (qItems.length) pf.querySelector('.cl-voice').addEventListener('animationend', function (e) {
    if (e.animationName === 'qfill') setQ((qCur + 1) % qItems.length);
  });
  function winOn(v) { pf.classList.toggle('win-on', v); }
  function ctOn(v) { pf.classList.toggle('ct-on', v); hs.classList.toggle('ct-on', v); lightHeader(); }
  function fullRect() { return { l: 0, t: 0, w: pf.clientWidth, h: pf.clientHeight }; }
  function logoKids() { return clTrack ? [].slice.call(clTrack.children) : []; }
  function unhold() { pf.classList.remove('hold'); logoKids().forEach(function (k) { k.style.visibility = ''; k.style.transition = ''; k.style.transform = ''; k.style.opacity = ''; }); }
  function midLogo() {        // 지금 화면 가운데에 가장 가까운 로고 카드
    var cx = innerWidth / 2, best = logo0, bd = Infinity;
    logoKids().forEach(function (k) { var r = k.getBoundingClientRect(), d = Math.abs(r.left + r.width / 2 - cx); if (d < bd) { bd = d; best = k; } });
    return best;
  }
  function stripOn(v) { pf.classList.toggle('cl-strip', v); if (!v) pf.classList.remove('roll'); }

  function pfReset() {
    pfClear(); ghostHide(); flags(-1); winOn(false); stripOn(false); unhold(); ctOn(false); pfStage = -1;
    measure();
    setCards(function (c, k) { c.classList.remove('listed'); c.style.opacity = 0; c.style.transform = stackT(PO[k], k); });
  }
  function stageNow(st) {     // st 단계 모양으로 바로 (전환 없이)
    var n = cards.length;
    ghostHide(); unhold(); flags(st); winOn(st === 3); stripOn(st === 4); ctOn(st === 5); if (st === 4) pf.classList.add('roll');
    setCards(function (c, k) {
      c.style.opacity = st >= 3 ? 0 : 1;
      c.style.transform = st === 0 ? stackT(PO[k], k) : st === 1 ? fanT(PO[k], k, n) : st >= 3 ? mergeT(PO[k], k) : 'none';
      c.classList.toggle('listed', st === 2);
    });
  }
  function listIn(delay) { at(delay, function () { cards.forEach(function (c, k) { at(k * 70, function () { c.classList.add('listed'); }); }); }); }

  // 목록 → O-View: 카드가 창 가운데로 모여 겹치고, 맨 앞 카드가 창 크기까지 늘어나며 창 화면으로 바뀐다
  function toSolution() {
    if (ghostShown()) {                                         // 목록으로 돌아가던 중에 다시 내려온 경우
      var g = ghostFrom(); hideCards(150); flags(3);
      ghostSet(winRect(), 'win', 700);
      at(720, function () { winOn(true); }); at(1000, ghostHide);
      return;
    }
    cards.forEach(function (c) { c.classList.remove('listed'); });
    setCards(function (c, k) { c.style.opacity = 1; c.style.transform = mergeT(PO[k], k); }, 1000, 40);
    at(250, function () { flags(3); });                         // 타이틀 퇴장, 왼쪽 글은 0.7초부터 등장
    at(1220, function () {
      ghostMove(mergedRect(), 'card', winRect(), 'win', 800);    // 크기·비율이 창으로 늘어남
      setCards(function (c) { c.style.opacity = 0; }, 1, 0);
    });
    at(2050, function () { winOn(true); });
    at(2400, ghostHide);
  }
  // O-View → 목록: 창이 카드 크기로 줄어든 뒤 카드들이 목록 자리로 흩어진다
  function fromSolution() {
    var wasWin = pf.classList.contains('win-on');
    flags(2); winOn(false);
    if (!wasWin && !ghostShown()) {                             // 카드가 모이던 중에 되돌린 경우
      setCards(function (c) { c.style.opacity = 1; c.style.transform = 'none'; }, 1000, 50);
      listIn(900);
      return;
    }
    var g = ghostFrom(winRect(), 'win');
    if (!ghostShown()) ghostSet(g.r, g.m, 0);
    void ghost.offsetWidth;
    ghostSet(mergedRect(), 'card', 700);
    setCards(function (c, k) { c.style.opacity = 0; c.style.transform = mergeT(PO[k], k); });
    at(720, function () {
      setCards(function (c) { c.style.opacity = 1; }, 1, 0);
      ghostHide();
      void pf.offsetWidth;
      setCards(function (c) { c.style.transform = 'none'; }, 1100, 70);
    });
    listIn(1700);
  }
  // O-View → 로고 띠: 창이 로고 카드 한 장으로 줄고, 옆으로 로고 카드가 붙은 뒤 흐른다
  function toClients() {
    if (logo0) ghost.querySelector('.g-logo').innerHTML = logo0.innerHTML;
    var wasWin = pf.classList.contains('win-on');
    flags(4); winOn(false); stripOn(false);
    var g = ghostFrom(wasWin ? winRect() : mergedRect(), wasWin ? 'win' : 'card');
    if (!ghostShown()) ghostSet(g.r, g.m, 0);
    hideCards(200);                                             // 모이던 카드가 남지 않게
    void ghost.offsetWidth;
    ghostSet(logoRect(), 'logo', 900);
    at(920, function () { stripOn(true); ghostHide(); });
    at(2200, function () { pf.classList.add('roll'); });
  }
  // 로고 띠 → O-View: 띠가 사라지고 첫 로고 카드가 창 크기로 커진다
  function fromClients() {
    if (window.ovPreset) window.ovPreset(3);                   // O-View 데모는 마지막(전체 보기)으로
    var g = ghostFrom(logoRect(), 'logo');
    stripOn(false); flags(3); hideCards(0);
    if (!ghostShown()) ghostSet(g.r, g.m, 0);
    void ghost.offsetWidth;
    ghostSet(winRect(), 'win', 900);
    at(920, function () { winOn(true); });
    at(1250, ghostHide);
  }

  // entering: 05 이전에서 막 들어온 경우
  // Clients → Contact: 로고 띠를 멈추고, 보이는 로고 카드들이 가운데 카드 한 장으로 모여 합쳐진다.
  // 합쳐진 카드가 하늘색으로 바뀐 뒤, 화면 전체로 커져 Contact 배경이 된다.
  function toContact() {
    var MERGE = 650, TINT = 500;
    if (ghostShown()) { ghostFrom(); unhold(); MERGE = 0; TINT = 0; }   // Clients로 돌아가던 중에 다시 내려온 경우
    else {
      var c = midLogo(), cr = c.getBoundingClientRect(), cx = cr.left + cr.width / 2;
      pf.classList.add('hold');
      ghost.querySelector('.g-logo').innerHTML = c.innerHTML;
      ghostSet(rel(cr), 'logo', 0);
      c.style.visibility = 'hidden';
      logoKids().forEach(function (k) {
        if (k === c) return;
        var r = k.getBoundingClientRect();
        if (r.right < -50 || r.left > innerWidth + 50) return;
        k.style.transition = 'transform ' + MERGE + 'ms ' + EASE + ', opacity 200ms ease ' + (MERGE - 200) + 'ms';
        k.style.transform = 'translateX(' + (cx - (r.left + r.width / 2)) + 'px)';
        k.style.opacity = '0';
      });
      at(MERGE, function () { ghostSet(rel(cr), 'ct', 0); ghost.style.borderRadius = '14px'; });          // 합쳐진 카드가 하늘색으로
    }
    at(MERGE + TINT, function () { void ghost.offsetWidth; ghostSet(fullRect(), 'ct', 900); });   // 화면 전체로 커짐
    at(MERGE + TINT + 150, function () { flags(5); });                  // Clients 타이틀·후기 퇴장
    at(MERGE + TINT + 920, function () { ctOn(true); ghostHide(); stripOn(false); unhold(); });
  }
  // Contact → Clients: 하늘색 화면이 로고 카드 한 장으로 줄고, 다시 로고 띠가 붙어 흐른다
  function fromContact() {
    var g = ghostFrom(fullRect(), 'ct');
    if (!ghostShown()) ghostSet(g.r, g.m, 0);
    ctOn(false); unhold(); stripOn(false); flags(4);
    if (logo0) ghost.querySelector('.g-logo').innerHTML = logo0.innerHTML;
    void ghost.offsetWidth;
    ghostSet(logoRect(), 'logo', 900);
    at(920, function () { stripOn(true); ghostHide(); });
    at(2200, function () { pf.classList.add('roll'); });
  }
  function pfTo(st, entering) {
    pfClear();
    var prev = pfStage, n = cards.length;
    pfStage = st;
    if (reduce) { measure(); stageNow(st); return; }
    if (entering) {
      measure();
      if (st >= 3) { setCards(function (c, k) { c.style.opacity = 0; c.style.transform = mergeT(PO[k], k); }); at(500, function () { stageNow(st); }); return; }
      setCards(function (c, k) { c.classList.remove('listed'); c.style.opacity = 0; c.style.transform = stackT(PO[k], k) + ' translateY(80px)'; });
      void pf.offsetWidth;
      // 흰 배경 → 타이틀 다음에 카드 묶음이 올라온다. 타임라인으로 바로 뒤 단계를 누른 경우 이어서 진행
      at(950, function () { setCards(function (c, k) { c.style.opacity = 1; c.style.transform = stackT(PO[k], k); }, 900, 40); });
      if (st >= 1) at(1900, function () { setCards(function (c, k) { c.style.transform = fanT(PO[k], k, n); }, 1100, 50); });
      if (st >= 2) { at(3100, function () { setCards(function (c) { c.style.transform = 'none'; }, 1100, 70); }); listIn(4100); }
      return;
    }
    if (prev === 2 && st === 3) return toSolution();
    if (prev === 3 && st === 2) return fromSolution();
    if (prev === 3 && st === 4) return toClients();
    if (prev === 4 && st === 3) return fromClients();
    if (prev === 4 && st === 5) return toContact();
    if (prev === 5 && st === 4) return fromContact();
    if (st >= 3 || prev >= 3) { stageNow(st); return; }   // 타임라인으로 여러 단계를 건너뛴 경우
    if (st === 0) {
      setCards(function (c, k) { c.classList.remove('listed'); c.style.opacity = 1; c.style.transform = stackT(PO[k], k); }, 1000, 30);
    } else if (st === 1) {
      setCards(function (c, k) { c.classList.remove('listed'); c.style.opacity = 1; c.style.transform = fanT(PO[k], k, n); }, 1100, 50);
    } else {
      setCards(function (c) { c.style.opacity = 1; c.style.transform = 'none'; }, 1100, 70);
      listIn(900);
    }
  }
  if (pf) {
    pfReset();
    addEventListener('resize', function () {
      if (idx < PF0) pfReset(); else { pfClear(); setCards(function (c) { c.style.transform = 'none'; }); measure(); stageNow(idx - PF0); }
    });
  }

  // 흰 화면(06)이 헤더 뒤에 보일 때만 헤더를 어두운 글자로
  function lightHeader() { root.classList.toggle('hs-light', !!pf && idx >= PF0 && !pf.classList.contains('ct-on') && window.scrollY < hs.offsetTop + hs.offsetHeight - 84); }
  addEventListener('scroll', lightHeader, { passive: true });

  function atTop() { return window.scrollY <= hs.offsetTop + 1; }
  function leave() {                       // 마지막 장 → 다음 섹션
    unlock();
    window.scrollTo({ top: hs.offsetTop + hs.offsetHeight, behavior: reduce ? 'auto' : 'smooth' });
  }
  // 입력 한 번 처리. dir: 1 아래, -1 위
  function step(dir) {
    if (Date.now() < lockUntil) return;
    // 07 Our Solution: O-View 기능 데모(ovdemo.js)가 하위 단계를 먼저 넘긴다
    if (locked && pf && idx === PF0 + 3 && window.ovStep && window.ovStep(dir)) { lockUntil = Date.now() + (dir > 0 ? 1200 : 600); return; }
    if (locked) {
      if (dir > 0) { if (idx < LAST) go(idx + 1); else leave(); }
      else if (idx > 0) go(idx - 1);
    } else if (dir < 0 && atTop()) {      // 아래에서 맨 위까지 올라온 뒤 다시 위로 → 슬라이드로 복귀
      lock(); if (idx > 0) go(idx - 1);
    }
  }

  // 휠: 새로 쓴 입력과 관성 꼬리를 구분한다.
  //  - 신호 사이가 180ms 넘게 비면 새 입력
  //  - 관성은 점점 약해지기만 하므로, 약해지던 신호가 다시 확 강해지면 새 입력
  var lastWheel = 0, used = false, startTop = true, trigAt = 0, minA = Infinity;
  addEventListener('wheel', function (e) {
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    var now = Date.now(), a = Math.abs(e.deltaY);
    if (e.deltaMode === 1) a *= 16;
    if (now - lastWheel > 180) { used = false; startTop = atTop(); minA = Infinity; }
    else if (used && now - trigAt > 220) {
      if (a >= 6 && a > Math.max(minA * 2, minA + 6)) { used = false; minA = Infinity; }
      else minA = Math.min(minA, a);
    }
    lastWheel = now;
    if (locked) e.preventDefault();
    if (used || a < 3) return;
    var dir = e.deltaY > 0 ? 1 : -1;
    if (!locked && !(dir < 0 && startTop)) return;   // 위로 올라오던 관성으로는 복귀하지 않음
    if (now < lockUntil) return;
    if (!locked && dir < 0) e.preventDefault();
    used = true; trigAt = now; minA = Infinity;
    step(dir);
  }, { passive: false });

  var ty = null;
  addEventListener('touchstart', function (e) { ty = e.touches[0].clientY; startTop = atTop(); }, { passive: true });
  addEventListener('touchmove', function (e) {
    if (ty === null) return;
    var dy = ty - e.touches[0].clientY, dir = dy > 0 ? 1 : -1;
    if (locked || (dir < 0 && startTop && atTop())) {
      e.preventDefault();
      if (Math.abs(dy) > 40) { step(dir); ty = null; }
    }
  }, { passive: false });
  addEventListener('touchend', function () { ty = null; }, { passive: true });

  addEventListener('keydown', function (e) {
    var tag = (e.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
    var k = e.key, dir = 0;
    if (k === 'ArrowDown' || k === 'PageDown' || k === 'ArrowRight' || (k === ' ' && !e.shiftKey)) dir = 1;
    if (k === 'ArrowUp' || k === 'PageUp' || k === 'ArrowLeft' || (k === ' ' && e.shiftKey)) dir = -1;
    if (!dir) return;
    if (locked || (dir < 0 && atTop())) { e.preventDefault(); if (!e.repeat) step(dir); }
  });

  // 하단 타임라인: 슬라이드 칸은 해당 장으로, 아직 슬라이드가 아닌 칸은 그 섹션으로 내려간다
  hs.querySelectorAll('[data-hs-go]').forEach(function (b) {
    b.addEventListener('click', function (e) {
      e.preventDefault();
      if (!locked) { window.scrollTo(0, hs.offsetTop); lock(); }
      go(+b.getAttribute('data-hs-go'));
    });
  });
  hs.querySelectorAll('[data-hs-to]').forEach(function (b) {
    b.addEventListener('click', function () {
      var t = document.querySelector(b.getAttribute('data-hs-to'));
      if (!t) return;
      unlock();
      window.scrollTo({ top: t.getBoundingClientRect().top + window.scrollY - 84, behavior: reduce ? 'auto' : 'smooth' });
    });
  });

  if (atTop()) lock();
})();
