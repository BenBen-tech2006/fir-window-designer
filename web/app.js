/**
 * app.js — Logic giao diện FIR Window Designer (KTV2).
 *
 * QUY ƯỚC: file này KHÔNG tự tính thuật toán FIR.
 *   - Hệ số h[n]               -> FIRDesign.design()        (fir.js, KTV1; dùng windows.js)
 *   - Kiểm tra tham số thiết kế -> FIRDesign.validate()      (fir.js, KTV1)
 *   - Đáp ứng tần số + chỉ số   -> FIRResponse.analyze()     (response.js, KTV3)
 *   - Xuất file                 -> FIRExport.toJSON/toCHeader (export.js, KTV4)
 *   - Vẽ                        -> FIRCharts                  (charts.js, KTV2)
 * Ở đây chỉ đọc ô nhập, kiểm tra ô trống/không phải số, gọi module, và hiển thị kết quả.
 */
(function () {
  'use strict';

  const W = FIRWindows, D = FIRDesign, R = FIRResponse, E = FIRExport, C = FIRCharts;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const PRESET = {
    type: 'LPF', mode: 'single', window: 'hamming', beta: '8.6', fs: '10000', N: '51',
    fc: '2000', f1: '1000', f2: '3000', rp: '1', as: '40', tw: '3000', yscale: 'db', floor: '-100',
  };
  const FIELD_LABEL = {
    fs: 'Tần số lấy mẫu fs', N: 'Số hệ số N', fc: 'Tần số cắt fc', f1: 'Tần số cắt dưới f1', f2: 'Tần số cắt trên f2',
    beta: 'Tham số β', window: 'Cửa sổ', rp: 'Chỉ tiêu độ gợn Rp', as: 'Chỉ tiêu suy giảm As', tw: 'Chỉ tiêu dải quá độ Δf', type: 'Loại bộ lọc',
  };
  const WIN_LABEL = W.WINDOW_LABELS;
  const form = $('paramForm');
  const chartH = C.create($('chartH'));
  const chartMag = C.create($('chartMag'));
  let current = null; // thiết kế đang hiển thị (cho nút xuất file)

  // ---------- đọc / ghi ô nhập ----------
  const radio = (name) => document.querySelector('input[name="' + name + '"]:checked').value;
  function setRadio(name, value) {
    const el = document.querySelector('input[name="' + name + '"][value="' + value + '"]');
    if (el) el.checked = true;
  }
  const setVal = (id, v) => { $(id).value = v; };
  function parseNum(str) {
    const t = String(str).trim().replace(',', '.');
    if (t === '') return NaN;
    return Number(t); // "abc" -> NaN, "1e3" -> 1000
  }
  function applyValues(v) {
    setRadio('type', v.type); setRadio('mode', v.mode); setRadio('yscale', v.yscale);
    ['window', 'beta', 'fs', 'N', 'fc', 'f1', 'f2', 'rp', 'as', 'tw', 'floor'].forEach((k) => setVal(k, v[k]));
  }
  function readInputs() {
    return {
      type: radio('type'), mode: radio('mode'), yscale: radio('yscale'),
      window: $('window').value, beta: parseNum($('beta').value), fs: parseNum($('fs').value), N: parseNum($('N').value),
      fc: parseNum($('fc').value), f1: parseNum($('f1').value), f2: parseNum($('f2').value),
      rp: parseNum($('rp').value), as: parseNum($('as').value), tw: parseNum($('tw').value),
      floor: Number($('floor').value),
    };
  }

  // ---------- kiểm tra nhập liệu ----------
  function collectErrors(p) {
    const errs = [];
    const seen = new Set();
    const add = (e) => { const k = e.field + '|' + e.message; if (!seen.has(k)) { seen.add(k); errs.push(e); } };
    const base = { type: p.type, N: p.N, fs: p.fs, fc: p.fc, f1: p.f1, f2: p.f2, beta: p.beta };
    // Kiểm tra bằng đúng quy tắc của module KTV1; chế độ so sánh luôn dùng cả Kaiser nên cũng kiểm tra β.
    D.validate({ ...base, window: p.window }).forEach(add);
    if (p.mode === 'compare') D.validate({ ...base, window: 'kaiser' }).forEach(add);
    // Chỉ tiêu đánh giá (thuộc giao diện): phải là số dương hữu hạn
    [['rp', 'Độ gợn dải thông cho phép Rp phải là số hữu hạn và > 0'],
     ['as', 'Suy giảm dải chắn tối thiểu As phải là số hữu hạn và > 0'],
     ['tw', 'Độ rộng dải quá độ tối đa Δf phải là số hữu hạn và > 0']].forEach(([k, msg]) => {
      if (!Number.isFinite(p[k]) || !(p[k] > 0)) add({ field: k, message: msg });
    });
    return errs;
  }

  function showErrors(errs) {
    form.querySelectorAll('.field').forEach((f) => {
      const key = f.dataset.field;
      const mine = errs.filter((e) => e.field === key);
      const input = f.querySelector('input,select');
      if (input) input.setAttribute('aria-invalid', mine.length ? 'true' : 'false');
      f.querySelector('.field-err').textContent = mine.map((e) => e.message).join('. ');
    });
    const box = $('errorBox');
    if (!errs.length) { box.hidden = true; box.innerHTML = ''; return; }
    box.hidden = false;
    box.innerHTML = '<b>Thông số nhập chưa hợp lệ</b> — kết quả được ẩn cho đến khi sửa xong:<ul>' +
      errs.map((e) => '<li>' + esc(FIELD_LABEL[e.field] || e.field) + ': ' + esc(e.message) + '</li>').join('') + '</ul>';
  }

  // ---------- định dạng ----------
  const fmt = (v, d) => (Number.isFinite(v) ? v.toFixed(d) : '—');
  const fmtHz = (v) => (Number.isInteger(v) ? String(v) : v.toFixed(1));
  const bandText = (bands) => bands.map(([a, b]) => fmtHz(a) + ' – ' + fmtHz(b) + ' Hz').join(' và ');
  const winName = (w, p) => WIN_LABEL[w] + (w === 'kaiser' ? ' (β = ' + p.beta + ')' : '');
  const badge = (ok) => ok ? '<span class="badge pass">✓ Đạt</span>' : '<span class="badge fail">✗ Chưa đạt</span>';
  const NA = '<span class="badge na">Không đo được</span>';

  // ---------- thiết kế + phân tích (chỉ gọi module) ----------
  function compute(p) {
    const wins = p.mode === 'compare' ? W.WINDOW_NAMES.slice() : [p.window];
    const crit = { rippleLimitDb: p.rp, attenuationMinDb: p.as, transitionMaxHz: p.tw };
    return wins.map((win) => {
      const item = { win, h: null, an: null, resp: null, error: null };
      try {
        item.h = D.design({ type: p.type, N: p.N, fs: p.fs, fc: p.fc, f1: p.f1, f2: p.f2, window: win, beta: p.beta });
        try {
          item.an = R.analyze(item.h, p.type, { fs: p.fs, fc: p.fc, f1: p.f1, f2: p.f2, N: p.N, ...crit });
          item.resp = item.an;
        } catch (e) {
          item.error = e.message; // vẫn vẽ được đáp ứng dù không đo được chỉ số
          item.resp = R.frequencyResponse(item.h, p.fs);
        }
      } catch (e) {
        item.error = e.message;
      }
      return item;
    });
  }

  // ---------- hiển thị ----------
  function critText(p) {
    return { rp: '≤ ' + p.rp + ' dB', as: '≥ ' + p.as + ' dB', tw: '≤ ' + p.tw + ' Hz' };
  }

  function renderVerdict(p, items) {
    const box = $('verdict');
    box.hidden = false;
    if (p.mode === 'compare') {
      const ok = items.filter((i) => i.an && i.an.status === 'PASS');
      box.className = 'verdict ' + (ok.length ? 'pass' : 'fail');
      box.innerHTML = '<span class="mark" aria-hidden="true">' + (ok.length ? '✓' : '✗') + '</span><span class="big">' + ok.length + '/' + items.length + ' cửa sổ đạt chỉ tiêu</span>' +
        '<span class="why">' + (ok.length ? 'Đạt: ' + ok.map((i) => esc(WIN_LABEL[i.win])).join(', ') : 'Không cửa sổ nào đạt đồng thời cả ba chỉ tiêu — hãy tăng N hoặc nới chỉ tiêu.') + '</span>';
      return;
    }
    const it = items[0];
    if (!it.an) {
      box.className = 'verdict fail';
      box.innerHTML = '<span class="mark" aria-hidden="true">✗</span><span class="big">Không đánh giá được</span><span class="why">' + esc(it.error || '') + '</span>';
      return;
    }
    const a = it.an;
    const why = [];
    if (!a.checks.ripple) why.push('Rp = ' + fmt(a.rippleDb, 3) + ' dB > ' + p.rp + ' dB');
    if (!a.checks.attenuation) why.push('As = ' + fmt(a.attenuationDb, 2) + ' dB < ' + p.as + ' dB');
    if (!a.checks.transition) why.push(Number.isFinite(a.transitionHz) ? 'Δf = ' + fmt(a.transitionHz, 1) + ' Hz > ' + p.tw + ' Hz' : 'không xác định được dải quá độ');
    const pass = a.status === 'PASS';
    box.className = 'verdict ' + (pass ? 'pass' : 'fail');
    box.innerHTML = '<span class="mark" aria-hidden="true">' + (pass ? '✓' : '✗') + '</span><span class="big">' + (pass ? 'ĐẠT chỉ tiêu' : 'CHƯA ĐẠT chỉ tiêu') + '</span>' +
      '<span class="why">' + esc(winName(it.win, p)) + ' — ' + (pass ? 'thỏa đồng thời Rp, As và Δf.' : 'Không đạt: ' + esc(why.join('; ')) + '.') + '</span>';
  }

  function renderMetrics(p, items) {
    const ct = critText(p);
    const host = $('metrics');
    if (p.mode === 'compare') {
      $('metricsTitle').textContent = 'So sánh 5 cửa sổ (cùng điều kiện đầu vào)';
      let rows = '';
      items.forEach((it) => {
        const a = it.an;
        const sel = it.win === p.window ? ' sel' : '';
        const dot = '<i class="dot" style="background:var(--w-' + it.win + ')"></i>';
        if (!a) {
          rows += '<tr class="clickable' + sel + '" data-win="' + it.win + '"><td>' + dot + esc(WIN_LABEL[it.win]) + '</td><td colspan="4">' + esc(it.error || 'Lỗi') + '</td></tr>';
          return;
        }
        rows += '<tr class="clickable' + sel + '" data-win="' + it.win + '"><td>' + dot + esc(WIN_LABEL[it.win]) + '</td>' +
          '<td class="num ' + (a.checks.ripple ? 'ok-cell' : 'bad-cell') + '">' + fmt(a.rippleDb, 3) + '</td>' +
          '<td class="num ' + (a.checks.attenuation ? 'ok-cell' : 'bad-cell') + '">' + fmt(a.attenuationDb, 2) + '</td>' +
          '<td class="num ' + (a.checks.transition ? 'ok-cell' : 'bad-cell') + '">' + fmt(a.transitionHz, 1) + '</td>' +
          '<td>' + badge(a.status === 'PASS') + '</td></tr>';
      });
      const reg = (items.find((i) => i.an) || {}).an;
      host.innerHTML =
        '<table><thead><tr><th>Cửa sổ</th><th class="num">Rp (dB)<span class="cell-sub">chỉ tiêu ' + ct.rp + '</span></th>' +
        '<th class="num">As (dB)<span class="cell-sub">chỉ tiêu ' + ct.as + '</span></th>' +
        '<th class="num">Δf (Hz)<span class="cell-sub">chỉ tiêu ' + ct.tw + '</span></th><th>Kết quả</th></tr></thead><tbody>' + rows + '</tbody></table>' +
        '<p class="table-note">Điều kiện chung: ' + conditionText(p) + (reg ? '. Dải thông đo: ' + bandText(reg.regions.passband) + '; dải chắn đo: ' + bandText(reg.regions.stopband) : '') +
        '. Bấm vào một hàng để chọn cửa sổ dùng cho xuất file.</p>';
      return;
    }
    const it = items[0];
    $('metricsTitle').textContent = 'Bảng thông số đo được';
    const a = it.an;
    if (!a) {
      host.innerHTML = '<p class="table-note">' + esc(it.error || 'Không có kết quả') + '</p>';
      return;
    }
    const r = a.regions;
    const edgeTxt = p.type === 'BPF' ? 'hai sườn quanh f₁ = ' + p.f1 + ' Hz và f₂ = ' + p.f2 + ' Hz' : 'quanh f_c = ' + p.fc + ' Hz';
    // Thanh chỉ thị: vạch đen là chỉ tiêu (ở 2/3 thang); màu thanh cho biết đạt hay chưa
    const tile = (label, valueHtml, crit, region, frac, ok, badgeHtml) =>
      '<div class="tile"><div class="t-lab"><span>' + label + '</span>' + badgeHtml + '</div>' +
      '<div class="t-val">' + valueHtml + '</div>' +
      '<div class="gauge' + (ok ? '' : ' bad') + '"><i style="width:' + (Math.max(0, Math.min(1, frac)) * 100).toFixed(1) + '%"></i><b></b></div>' +
      '<div class="t-crit">chỉ tiêu ' + crit + '</div><div class="t-reg">' + region + '</div></div>';
    const twOk = Number.isFinite(a.transitionHz) && a.checks.transition;
    host.innerHTML =
      '<div class="tiles">' +
      tile('Gợn dải thông R<sub>p</sub>', fmt(a.rippleDb, 3) + '<small>dB</small>', ct.rp, 'Đo trên dải thông ' + bandText(r.passband), a.rippleDb / (1.5 * p.rp), a.checks.ripple, badge(a.checks.ripple)) +
      tile('Suy giảm dải chắn A<sub>s</sub>', fmt(a.attenuationDb, 2) + '<small>dB</small>', ct.as, 'Đo trên dải chắn ' + bandText(r.stopband), a.attenuationDb / (1.5 * p.as), a.checks.attenuation, badge(a.checks.attenuation)) +
      tile('Dải quá độ Δf', fmt(a.transitionHz, 1) + '<small>Hz</small>', ct.tw, 'Từ −1 dB đến −40 dB, ' + edgeTxt, a.transitionHz / (1.5 * p.tw), twOk, Number.isFinite(a.transitionHz) ? badge(a.checks.transition) : NA) +
      '</div>' +
      '<p class="table-note">Thiết kế: ' + conditionText(p, it.win) + '; bậc lọc M = ' + (p.N - 1) + '. Lưới tần số ' + a.nfft + ' điểm.</p>';
  }

  // Đường đáp ứng thu nhỏ ở thanh tiêu đề (vẽ lại theo thiết kế đang chọn)
  function renderScope(p, items) {
    const it = items.find((i) => i.win === p.window && i.resp) || items.find((i) => i.resp);
    const svg = $('scope');
    if (!it) { return; }
    const W = 360, H = 72, top = 6, bot = 54, lo = -80, hi = 3;
    const f = it.resp.frequencyHz, db = it.resp.magnitudeDb;
    const step = Math.max(1, Math.floor(f.length / 240));
    let d = '';
    for (let i = 0; i < f.length; i += step) {
      const x = (f[i] / (p.fs / 2)) * W;
      const y = top + (1 - (Math.max(lo, Math.min(hi, db[i])) - lo) / (hi - lo)) * (bot - top);
      d += (d ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1);
    }
    let grid = '';
    for (let k = 1; k < 6; k++) grid += '<line class="s-grid" x1="' + (k * 60) + '" x2="' + (k * 60) + '" y1="0" y2="' + H + '"/>';
    for (let k = 1; k < 4; k++) grid += '<line class="s-grid" y1="' + (k * 18) + '" y2="' + (k * 18) + '" x1="0" x2="' + W + '"/>';
    svg.innerHTML = grid + '<path class="s-fill" d="' + d + 'L' + W + ' ' + bot + 'L0 ' + bot + 'Z"/><path class="s-line" vector-effect="non-scaling-stroke" d="' + d + '"/>' +
      '<text class="s-cap" x="4" y="68">0 Hz</text><text class="s-cap" x="' + (W - 4) + '" y="68" text-anchor="end">' + fmtHz(p.fs / 2) + ' Hz</text>';
  }

  function conditionText(p, win) {
    const cut = p.type === 'BPF' ? 'f₁ = ' + p.f1 + ' Hz, f₂ = ' + p.f2 + ' Hz' : 'f_c = ' + p.fc + ' Hz';
    return p.type + ', ' + (win ? winName(win, p) + ', ' : '') + 'f_s = ' + p.fs + ' Hz, N = ' + p.N + ', ' + cut + (!win && p.mode === 'compare' ? ', β Kaiser = ' + p.beta : '');
  }

  function renderCharts(p, items) {
    const ok = items.filter((i) => i.h && i.resp);
    // --- h[n]
    const series = ok.map((it) => ({
      id: it.win, name: winName(it.win, p), color: 'var(--w-' + it.win + ')',
      x: it.h.map((_, n) => n), y: it.h,
    }));
    let lo = 0, hi = 0;
    ok.forEach((it) => it.h.forEach((v) => { if (v < lo) lo = v; if (v > hi) hi = v; }));
    const pad = (hi - lo || 1) * 0.1;
    chartH.update({
      kind: 'stem', series, xLabel: 'Chỉ số mẫu n', yLabel: 'Hệ số h[n] (không thứ nguyên)',
      xDomain: [-0.5, p.N - 0.5], yDomain: [lo - (lo < 0 ? pad : 0), hi + pad],
      fmtX: (v) => String(Math.round(v)), fmtY: (v) => String(+v.toPrecision(3)),
      fmtTip: (v) => v.toPrecision(6), tipTitle: (x) => 'n = ' + x,
      ariaLabel: 'Đồ thị hệ số h[n] theo chỉ số mẫu n',
    });

    // --- |H(f)|
    const dbMode = p.yscale === 'db';
    const magSeries = ok.map((it) => ({
      id: it.win, name: winName(it.win, p), color: 'var(--w-' + it.win + ')',
      x: it.resp.frequencyHz, y: dbMode ? it.resp.magnitudeDb : it.resp.magnitude,
    }));
    let ymax = -Infinity;
    magSeries.forEach((s) => s.y.forEach((v) => { if (v > ymax) ymax = v; }));
    const yDomain = dbMode ? [p.floor, Math.max(5, Math.ceil((ymax + 1) / 5) * 5)] : [0, Math.max(1.1, Math.ceil(ymax * 1.08 * 10) / 10)];
    const reg = (ok.find((i) => i.an) || {}).an;
    chartMag.update({
      kind: 'line', series: magSeries, xLabel: 'Tần số f (Hz)', yLabel: dbMode ? 'Biên độ |H(f)| (dB)' : 'Biên độ |H(f)| (tuyến tính)',
      xDomain: [0, p.fs / 2], yDomain,
      bands: reg ? reg.regions.passband.map(([a, b]) => ({ x0: a, x1: b, cls: 'pass', label: 'DẢI THÔNG' })).concat(reg.regions.stopband.map(([a, b]) => ({ x0: a, x1: b, cls: 'stop', label: 'DẢI CHẮN' }))) : [],
      legendExtra: reg ? [{ cls: 'pass', label: 'Vùng đo dải thông' }, { cls: 'stop', label: 'Vùng đo dải chắn' }] : [],
      hlines: dbMode ? [{ y: -p.as, label: 'Chỉ tiêu As = ' + p.as + ' dB' }] : [],
      fmtX: (v) => String(+v.toPrecision(6)), fmtY: (v) => String(+v.toPrecision(4)),
      fmtTip: (v) => (dbMode ? v.toFixed(2) + ' dB' : v.toPrecision(4)),
      tipTitle: (x) => 'f = ' + x.toFixed(1) + ' Hz',
      ariaLabel: 'Đồ thị đáp ứng biên độ theo tần số',
    });
  }

  function clearResults(msg) {
    $('verdict').hidden = true;
    $('metrics').innerHTML = '';
    $('expH').disabled = true; $('expJson').disabled = true;
    const empty = (label, x) => ({ kind: 'line', series: [], xLabel: x, yLabel: label, emptyMessage: msg });
    chartH.update(empty('h[n]', 'n'));
    chartMag.update(empty('|H(f)|', 'f (Hz)'));
    current = null;
  }

  // ---------- vòng cập nhật chính ----------
  function run() {
    const p = readInputs();
    // hiển thị theo loại/chế độ
    $('singleCut').hidden = p.type === 'BPF';
    $('doubleCut').hidden = p.type !== 'BPF';
    $('betaField').hidden = !(p.window === 'kaiser' || p.mode === 'compare');
    $('windowHint').textContent = p.mode === 'compare' ? '(dùng cho xuất file; đồ thị hiển thị cả 5)' : '(dùng cho đồ thị đơn và xuất file)';
    $('floorWrap').hidden = p.yscale !== 'db';

    const errs = collectErrors(p);
    showErrors(errs);
    if (errs.length) { clearResults('Sửa các ô nhập bị lỗi để xem đồ thị'); return; }

    const items = compute(p);
    renderVerdict(p, items);
    renderMetrics(p, items);
    renderCharts(p, items);
    renderScope(p, items);

    const sel = items.find((i) => i.win === p.window && i.h);
    if (sel) {
      const a = sel.an;
      current = {
        type: p.type, window: p.window, beta: p.window === 'kaiser' ? p.beta : undefined, fs: p.fs, N: p.N,
        fc: p.type === 'BPF' ? undefined : p.fc, f1: p.type === 'BPF' ? p.f1 : undefined, f2: p.type === 'BPF' ? p.f2 : undefined,
        h: sel.h,
        criteria: { ripple_max_db: p.rp, attenuation_min_db: p.as, transition_max_hz: p.tw },
        metrics: a ? { ripple_db: a.rippleDb, attenuation_db: a.attenuationDb, transition_hz: Number.isFinite(a.transitionHz) ? a.transitionHz : null, status: a.status } : undefined,
      };
      $('expH').disabled = false; $('expJson').disabled = false;
    } else {
      current = null; $('expH').disabled = true; $('expJson').disabled = true;
    }
  }

  // ---------- sự kiện ----------
  let timer = null;
  form.addEventListener('input', (e) => {
    if (e.target.type === 'text') { clearTimeout(timer); timer = setTimeout(run, 120); }
  });
  form.addEventListener('change', run);
  form.addEventListener('submit', (e) => { e.preventDefault(); run(); });
  // nhóm điều khiển đồ thị (dB/tuyến tính, sàn dB) nằm ngoài <form>
  document.querySelector('.results .ctrl').addEventListener('change', run);
  $('presetBtn').addEventListener('click', () => {
    const keep = { type: radio('type'), mode: radio('mode'), yscale: radio('yscale'), floor: $('floor').value };
    applyValues({ ...PRESET, ...keep });
    run();
  });
  $('resetBtn').addEventListener('click', () => { applyValues(PRESET); run(); });
  $('metrics').addEventListener('click', (e) => {
    const tr = e.target.closest('tr[data-win]');
    if (!tr) return;
    $('window').value = tr.dataset.win;
    run();
  });
  const fname = (ext) => 'fir_' + current.type.toLowerCase() + '_' + current.window + '_N' + current.N + '.' + ext;
  function exportMsg(r) {
    const el = $('exportMsg');
    el.hidden = false;
    if (r.status === 'declined') el.textContent = 'Đã hủy, chưa lưu file nào.';
    else if (r.status === 'error') el.textContent = 'Không lưu được file' + (r.code ? ' (' + r.code + ')' : '') + '. Thử lại hoặc mở trang bằng file index.html trên máy.';
    else el.textContent = 'Đã lưu ' + r.filename + '.' + (/\.h\.txt$/.test(r.filename) ? ' Đổi đuôi .h.txt thành .h trước khi đưa vào chương trình C.' : '');
  }
  $('expJson').addEventListener('click', () => { if (current) E.download(fname('json'), E.toJSON(current), 'application/json;charset=utf-8').then(exportMsg); });
  $('expH').addEventListener('click', () => { if (current) E.download(fname('h'), E.toCHeader(current), 'text/x-chdr;charset=utf-8').then(exportMsg); });

  // giao diện sáng/tối
  function effectiveDark() {
    const t = document.documentElement.dataset.theme;
    return t ? t === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches;
  }
  try { const t = localStorage.getItem('fir-theme'); if (t) document.documentElement.dataset.theme = t; } catch (e) { /* bỏ qua */ }
  $('themeBtn').addEventListener('click', () => {
    const next = effectiveDark() ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem('fir-theme', next); } catch (e) { /* bỏ qua */ }
  });

  // tham số trên URL (vd. ?type=BPF&mode=compare) để chia sẻ/chụp hình minh họa
  const init = { ...PRESET };
  try {
    const q = new URLSearchParams(location.search);
    Object.keys(PRESET).forEach((k) => { if (q.has(k)) init[k] = q.get(k); });
    if (q.get('theme')) document.documentElement.dataset.theme = q.get('theme');
  } catch (e) { /* bỏ qua */ }
  applyValues(init);
  run();
})();
