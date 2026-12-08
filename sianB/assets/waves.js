(function(){
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var COLORS = [['#3EB1CE','#4F7CFF'],['#4F7CFF','#8B5CF6'],['#3EB1CE','#4F7CFF','#8B5CF6']];
  document.querySelectorAll('canvas.wave-canvas').forEach(function(cv){
    var c = JSON.parse(cv.getAttribute('data-cfg'));
    var ctx = cv.getContext('2d'), W = 0, H = 0, dpr = 1, grads = [], visible = true, raf = 0;
    var lines = [];
    for (var i = 0; i < c.n; i++) {
      var r = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1;
      lines.push({
        g: (i * 7) % 3,
        w: 0.7 + ((r * 3.1) % 1) * 0.8,
        o: Math.min(0.85, (0.06 + 0.5 * Math.pow(i / (c.n - 1), 1.5)) * (0.35 + r * 1.1)),
        dur: 9 + (i % 6) * 1.4,
        ph: r * 6.283,
        dl: i * 0.035
      });
    }
    function size(){
      var b = cv.getBoundingClientRect();
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W = b.width; H = b.height;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      var s = Math.max(W / 1440, H / c.vh);
      c._s = s; c._ox = (W - 1440 * s) / 2; c._oy = (H - c.vh * s) / 2;
      grads = COLORS.map(function(stops){
        var g = ctx.createLinearGradient(0, 0, 1440, 0);
        stops.forEach(function(col, k){ g.addColorStop(k / (stops.length - 1), col); });
        return g;
      });
    }
    function yAt(x, i, p){
      var xx = c.flip ? 1440 - x : x;
      return c.base + Math.sin(xx * c.f1 + i * c.ip + p + c.seed) * (c.a1 + i * c.ai) + Math.sin(xx * c.f2 - i * c.ip2 - p * 0.6 + c.seed * 0.5) * c.a2 - i * 5;
    }
    var start = null;
    function frame(ts){
      raf = 0;
      if (start === null) start = ts;
      var t = (ts - start) / 1000;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.setTransform(dpr * c._s, 0, 0, dpr * c._s, dpr * c._ox, dpr * c._oy);
      ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      for (var i = 0; i < lines.length; i++) {
        var L = lines[i];
        var pr = reduce ? 1 : Math.min(1, Math.max(0, (t - L.dl) / 2.4));
        if (pr <= 0) continue;
        pr = pr < 0.5 ? 4 * pr * pr * pr : 1 - Math.pow(-2 * pr + 2, 3) / 2;
        var p = reduce ? 0 : 0.7 * Math.sin(6.283 * t / L.dur + L.ph) - 0.7 * Math.sin(L.ph);
        var xmax = -40 + pr * 1520;
        ctx.beginPath();
        for (var x = -40; x <= 1480; x += 16) {
          var xc = Math.min(x, xmax), y = yAt(xc, i, p);
          if (x === -40) ctx.moveTo(xc, y); else ctx.lineTo(xc, y);
          if (x >= xmax) break;
        }
        ctx.strokeStyle = grads[L.g]; ctx.globalAlpha = L.o; ctx.lineWidth = L.w;
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      if (c.ov) { ctx.fillStyle = 'rgba(4,6,11,' + c.ov + ')'; ctx.fillRect(-2000, -2000, 6000, 6000); }
      if (!reduce && visible) raf = requestAnimationFrame(frame);
    }
    function go(){ if (!raf) raf = requestAnimationFrame(frame); }
    size();
    addEventListener('resize', function(){ size(); go(); });
    if ('IntersectionObserver' in window) new IntersectionObserver(function(e){ visible = e[0].isIntersecting; if (visible) go(); }).observe(cv);
    var delay = c.delay || 0;
    if (document.documentElement.classList.contains('no-intro')) delay = 0;
    setTimeout(go, delay * 1000);
  });
})();
