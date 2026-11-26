/**
 * charts.js — Mã vẽ đồ thị (SVG thuần, không phụ thuộc thư viện ngoài, chạy offline).
 * KTV2. Chỉ VẼ dữ liệu do app.js đưa vào, không tính toán FIR.
 *
 * FIRCharts.create(container) -> chart
 *   chart.update(spec)  vẽ lại theo spec:
 *     {
 *       kind: 'line' | 'stem',
 *       xLabel, yLabel,                 // tên trục + đơn vị (bắt buộc để có nhãn)
 *       xDomain:[min,max], yDomain:[min,max],
 *       series:[{ id, name, color, x:[], y:[] }],   // color: chuỗi CSS, vd 'var(--w-hamming)'
 *       bands:[{ x0, x1, cls }],        // vùng tô nền: cls 'pass' | 'stop'
 *       hlines:[{ y, label }],          // đường ngang chuẩn (vd. chỉ tiêu −As)
 *       legendExtra:[{ cls, label }],   // chú thích cho vùng tô nền
 *       fmtX(x), fmtY(y), tipTitle(x),  // định dạng số/tooltip
 *       emptyMessage                    // hiển thị khi không có dữ liệu
 *     }
 *   chart.destroy()
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.FIRCharts = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  let uid = 0;
  const esc = (s) =>
    String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function niceStep(range, count) {
    const raw = range / Math.max(1, count);
    const mag = Math.pow(10, Math.floor(Math.log10(raw)));
    const r = raw / mag;
    return (r < 1.5 ? 1 : r < 3 ? 2 : r < 7 ? 5 : 10) * mag;
  }

  function niceTicks(min, max, count) {
    if (!(max > min)) return [min];
    const step = niceStep(max - min, count);
    const out = [];
    for (let v = Math.ceil(min / step - 1e-9) * step; v <= max + step * 1e-9; v += step) {
      out.push(Math.abs(v) < step * 1e-9 ? 0 : +v.toPrecision(12));
    }
    return out;
  }

  const defaultFmt = (v) => (Math.abs(v) >= 1000 || Number.isInteger(v) ? String(+v.toPrecision(6)) : String(+v.toPrecision(4)));

  function create(container) {
    const id = ++uid;
    const hidden = new Set();
    let spec = null;
    let width = 0;
    let lastKey = '';
    let ro = null;

    container.classList.add('chart');
    container.innerHTML =
      '<div class="chart-stage"><div class="chart-tip" hidden></div></div><div class="chart-legend"></div>';
    const stage = container.querySelector('.chart-stage');
    const tip = container.querySelector('.chart-tip');
    const legend = container.querySelector('.chart-legend');

    function layout() {
      const w = Math.max(280, stage.clientWidth || container.clientWidth || 600);
      const h = Math.round(Math.min(400, Math.max(260, w * 0.46)));
      const m = { l: w < 480 ? 54 : 66, r: 14, t: 26, b: 50 };
      return { w, h, m, pw: w - m.l - m.r, ph: h - m.t - m.b };
    }

    function pathFor(s, sx, sy, L, kind) {
      const xs = s.x;
      const ys = s.y;
      const n = xs.length;
      const maxPts = L.pw * 2;
      let d = '';
      if (n <= maxPts) {
        for (let i = 0; i < n; i++) d += (i ? 'L' : 'M') + sx(xs[i]).toFixed(1) + ' ' + sy(ys[i]).toFixed(1);
        return d;
      }
      // Giảm mẫu theo khối: giữ điểm nhỏ nhất/lớn nhất mỗi khối để không mất đỉnh búp phụ
      const bucket = Math.ceil(n / (L.pw * 1));
      for (let i = 0; i < n; i += bucket) {
        let lo = i, hi = i;
        const end = Math.min(n, i + bucket);
        for (let j = i; j < end; j++) {
          if (ys[j] < ys[lo]) lo = j;
          if (ys[j] > ys[hi]) hi = j;
        }
        const idx = lo < hi ? [lo, hi] : lo > hi ? [hi, lo] : [lo];
        idx.forEach((j) => { d += (d ? 'L' : 'M') + sx(xs[j]).toFixed(1) + ' ' + sy(ys[j]).toFixed(1); });
      }
      return d;
    }

    function render() {
      if (!spec) return;
      const visible = spec.series.filter((s) => !hidden.has(s.id));
      const hasData = spec.series.length > 0 && spec.series.some((s) => s.x && s.x.length);
      const L = layout();
      width = L.w;
      if (!hasData) {
        stage.querySelector('svg')?.remove();
        let msg = stage.querySelector('.chart-empty');
        if (!msg) { msg = document.createElement('div'); msg.className = 'chart-empty'; stage.appendChild(msg); }
        msg.textContent = spec.emptyMessage || 'Chưa có dữ liệu';
        msg.style.height = L.h + 'px';
        legend.innerHTML = '';
        return;
      }
      stage.querySelector('.chart-empty')?.remove();

      const [x0, x1] = spec.xDomain;
      const [y0, y1] = spec.yDomain;
      const sx = (v) => L.m.l + ((v - x0) / (x1 - x0)) * L.pw;
      const sy = (v) => L.m.t + (1 - (v - y0) / (y1 - y0)) * L.ph;
      const fmtX = spec.fmtX || defaultFmt;
      const fmtY = spec.fmtY || defaultFmt;
      const xt = niceTicks(x0, x1, L.pw < 420 ? 4 : 8);
      const yt = niceTicks(y0, y1, L.ph < 280 ? 5 : 7);
      const clip = 'clip' + id;

      let g = '<rect class="plot" x="' + L.m.l + '" y="' + L.m.t + '" width="' + L.pw + '" height="' + L.ph + '"/>';
      // vùng tô nền (+ nhãn vùng nếu đủ rộng)
      (spec.bands || []).forEach((b) => {
        const a = Math.max(x0, b.x0), c = Math.min(x1, b.x1);
        if (c > a) {
          g += '<rect class="band band-' + b.cls + '" x="' + sx(a).toFixed(1) + '" y="' + L.m.t + '" width="' + (sx(c) - sx(a)).toFixed(1) + '" height="' + L.ph + '"/>';
          if (b.label && sx(c) - sx(a) > 84) {
            g += '<text class="band-label" x="' + ((sx(a) + sx(c)) / 2).toFixed(1) + '" y="' + (L.m.t - 9) + '" text-anchor="middle">' + esc(b.label) + '</text>';
          }
        }
      });
      // lưới + nhãn tick
      yt.forEach((v) => {
        g += '<line class="grid" x1="' + L.m.l + '" x2="' + (L.m.l + L.pw) + '" y1="' + sy(v).toFixed(1) + '" y2="' + sy(v).toFixed(1) + '"/>';
        g += '<text class="tick" x="' + (L.m.l - 8) + '" y="' + (sy(v) + 4).toFixed(1) + '" text-anchor="end">' + esc(fmtY(v)).replace('-', '\u2212') + '</text>';
      });
      xt.forEach((v) => {
        g += '<line class="grid" y1="' + L.m.t + '" y2="' + (L.m.t + L.ph) + '" x1="' + sx(v).toFixed(1) + '" x2="' + sx(v).toFixed(1) + '"/>';
        g += '<text class="tick" y="' + (L.m.t + L.ph + 18) + '" x="' + sx(v).toFixed(1) + '" text-anchor="middle">' + esc(fmtX(v)).replace('-', '\u2212') + '</text>';
      });
      // trục 0 (cho h[n])
      if (y0 < 0 && y1 > 0) {
        g += '<line class="zero" x1="' + L.m.l + '" x2="' + (L.m.l + L.pw) + '" y1="' + sy(0).toFixed(1) + '" y2="' + sy(0).toFixed(1) + '"/>';
      }
      // đường ngang chuẩn
      (spec.hlines || []).forEach((hl) => {
        if (hl.y < y0 || hl.y > y1) return;
        g += '<line class="hline" x1="' + L.m.l + '" x2="' + (L.m.l + L.pw) + '" y1="' + sy(hl.y).toFixed(1) + '" y2="' + sy(hl.y).toFixed(1) + '"/>';
        g += '<text class="hline-label" x="' + (L.m.l + L.pw - 6) + '" y="' + (sy(hl.y) - 5).toFixed(1) + '" text-anchor="end">' + esc(hl.label) + '</text>';
      });

      // dữ liệu
      let data = '';
      const single = visible.length === 1;
      visible.forEach((s) => {
        const col = s.color;
        if (spec.kind === 'stem') {
          const n = s.x.length;
          const showDots = n <= 201;
          if (single) {
            let d = '';
            for (let i = 0; i < n; i++) d += 'M' + sx(s.x[i]).toFixed(1) + ' ' + sy(0).toFixed(1) + 'V' + sy(s.y[i]).toFixed(1);
            data += '<path d="' + d + '" fill="none" style="stroke:' + col + '" stroke-width="' + (n > 101 ? 1 : 1.5) + '"/>';
          } else {
            data += '<path d="' + pathFor(s, sx, sy, L) + '" fill="none" style="stroke:' + col + '" stroke-width="1.6" stroke-opacity=".85"/>';
          }
          if (showDots) {
            const r = single ? 3.4 : 2.4;
            for (let i = 0; i < n; i++) {
              data += '<circle cx="' + sx(s.x[i]).toFixed(1) + '" cy="' + sy(s.y[i]).toFixed(1) + '" r="' + r + '" style="fill:' + col + '"/>';
            }
          }
        } else {
          data += '<path d="' + pathFor(s, sx, sy, L) + '" fill="none" style="stroke:' + col + '" stroke-width="' + (single ? 2.4 : 1.9) + '" stroke-linejoin="round"/>';
        }
      });

      const axisLbls =
        '<text class="axis-label" x="' + (L.m.l + L.pw / 2) + '" y="' + (L.h - 8) + '" text-anchor="middle">' + esc(spec.xLabel) + '</text>' +
        '<text class="axis-label" transform="translate(14 ' + (L.m.t + L.ph / 2) + ') rotate(-90)" text-anchor="middle">' + esc(spec.yLabel) + '</text>';

      const svg =
        '<svg class="chart-svg" width="' + L.w + '" height="' + L.h + '" viewBox="0 0 ' + L.w + ' ' + L.h + '" role="img" aria-label="' + esc(spec.ariaLabel || spec.yLabel + ' theo ' + spec.xLabel) + '">' +
        '<defs><clipPath id="' + clip + '"><rect x="' + L.m.l + '" y="' + L.m.t + '" width="' + L.pw + '" height="' + L.ph + '"/></clipPath></defs>' +
        g + '<g clip-path="url(#' + clip + ')">' + data + '</g>' +
        '<rect class="frame" x="' + L.m.l + '" y="' + L.m.t + '" width="' + L.pw + '" height="' + L.ph + '"/>' +
        axisLbls +
        '<g class="cursor" hidden><line class="cursor-line" y1="' + L.m.t + '" y2="' + (L.m.t + L.ph) + '"/></g>' +
        '<rect class="hit" x="' + L.m.l + '" y="' + L.m.t + '" width="' + L.pw + '" height="' + L.ph + '" fill="transparent"/>' +
        '</svg>';
      const old = stage.querySelector('svg');
      if (old) old.remove();
      stage.insertAdjacentHTML('afterbegin', svg);

      // legend (bấm để ẩn/hiện đường)
      let lg = '';
      spec.series.forEach((s) => {
        lg += '<button type="button" class="lg-item' + (hidden.has(s.id) ? ' off' : '') + '" data-id="' + esc(s.id) + '" aria-pressed="' + (!hidden.has(s.id)) + '"><i style="background:' + s.color + '"></i>' + esc(s.name) + '</button>';
      });
      (spec.legendExtra || []).forEach((e) => {
        lg += '<span class="lg-extra"><i class="sw band-' + e.cls + '"></i>' + esc(e.label) + '</span>';
      });
      legend.innerHTML = lg;

      // tương tác di chuột
      const hit = stage.querySelector('.hit');
      const cursor = stage.querySelector('.cursor');
      const cline = cursor.querySelector('line');
      const move = (ev) => {
        const r = stage.querySelector('svg').getBoundingClientRect();
        const px = ev.clientX - r.left;
        let xv = x0 + ((px - L.m.l) / L.pw) * (x1 - x0);
        const ref = visible[0];
        if (!ref) return;
        // tìm điểm gần nhất trên series đầu (lưới x chung cho mọi series)
        let lo = 0, hi = ref.x.length - 1;
        while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (ref.x[mid] < xv) lo = mid; else hi = mid; }
        const idx = Math.abs(ref.x[lo] - xv) <= Math.abs(ref.x[hi] - xv) ? lo : hi;
        xv = ref.x[idx];
        const cx = sx(xv);
        cursor.removeAttribute('hidden');
        cline.setAttribute('x1', cx); cline.setAttribute('x2', cx);
        cursor.querySelectorAll('circle').forEach((c) => c.remove());
        let rows = '';
        visible.forEach((s) => {
          const v = s.y[idx];
          if (v === undefined) return;
          cursor.insertAdjacentHTML('beforeend', '<circle r="4" cx="' + cx + '" cy="' + Math.max(L.m.t, Math.min(L.m.t + L.ph, sy(v))) + '" style="fill:' + s.color + ';stroke:var(--surface)" stroke-width="1.5"/>');
          rows += '<div><i style="background:' + s.color + '"></i>' + esc(s.name) + ': <b>' + esc((spec.fmtTip || fmtY)(v)) + '</b></div>';
        });
        tip.innerHTML = '<div class="tip-h">' + esc((spec.tipTitle || ((v) => spec.xLabel + ' = ' + fmtX(v)))(xv)) + '</div>' + rows;
        tip.hidden = false;
        const tw = tip.offsetWidth;
        tip.style.left = Math.max(4, Math.min(L.w - tw - 4, cx + 14 + tw > L.w ? cx - tw - 14 : cx + 14)) + 'px';
        tip.style.top = L.m.t + 8 + 'px';
      };
      const leave = () => { cursor.setAttribute('hidden', ''); tip.hidden = true; };
      hit.addEventListener('pointermove', move);
      hit.addEventListener('pointerdown', move);
      hit.addEventListener('pointerleave', leave);
    }

    legend.addEventListener('click', (e) => {
      const b = e.target.closest('.lg-item');
      if (!b) return;
      const sid = b.dataset.id;
      if (hidden.has(sid)) hidden.delete(sid);
      else if (hidden.size < spec.series.length - 1) hidden.add(sid);
      render();
    });

    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => {
        const w = Math.max(280, stage.clientWidth);
        if (Math.abs(w - width) > 2) render();
      });
      ro.observe(stage);
    }

    return {
      update(s) {
        const key = s.series.map((x) => x.id).join('|');
        if (key !== lastKey) { hidden.clear(); lastKey = key; }
        spec = s;
        render();
      },
      destroy() { if (ro) ro.disconnect(); container.innerHTML = ''; },
    };
  }

  return { create, niceTicks };
});
