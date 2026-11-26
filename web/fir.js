/**
 * fir.js — Thiết kế hệ số FIR LPF / HPF / BPF bằng phương pháp cửa sổ.
 *
 * BẢN CHUYỂN ĐỔI JS từ fir.py của KTV1.
 * Quy ước chuẩn hóa (thống nhất với response.py của KTV3):
 *   - LPF: chuẩn hóa độ lợi tại DC (0 Hz) bằng 1.
 *   - HPF: đảo phổ từ LPF đã chuẩn hóa, rồi chuẩn hóa độ lợi tại Nyquist bằng 1.
 *   - BPF: chuẩn hóa độ lợi tại tần số trung tâm f0 = (f1+f2)/2 bằng 1.
 *   - N bắt buộc là số nguyên LẺ ≥ 3 (pha tuyến tính, tâm tại (N-1)/2).
 *
 * API:
 *   FIRDesign.validate(params) -> [{field, message}, ...]   (mảng rỗng = hợp lệ)
 *   FIRDesign.design(params)   -> number[] h[n]             (ném Error nếu sai tham số)
 *   FIRDesign.firLPF(N, fc, fs, windowName, beta)
 *   FIRDesign.firHPF(N, fc, fs, windowName, beta)
 *   FIRDesign.firBPF(N, f1, f2, fs, windowName, beta)
 * params = { type:'LPF'|'HPF'|'BPF', N, fs, fc, f1, f2, window, beta }
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./windows.js'));
  else root.FIRDesign = factory(root.FIRWindows);
})(typeof self !== 'undefined' ? self : this, function (FIRWindows) {
  'use strict';

  const FILTER_TYPES = ['LPF', 'HPF', 'BPF'];
  const N_MAX = 2001; // giới hạn thực tế của ứng dụng web (tránh treo trình duyệt)

  const isNum = (x) => typeof x === 'number' && Number.isFinite(x);

  function validate(p) {
    const errs = [];
    const add = (field, message) => errs.push({ field, message });
    const type = String(p.type || '').toUpperCase();
    if (!FILTER_TYPES.includes(type)) add('type', 'Loại bộ lọc phải là LPF, HPF hoặc BPF');

    if (!isNum(p.fs) || p.fs <= 0) add('fs', 'Tần số lấy mẫu fs phải là số hữu hạn và > 0');
    if (!isNum(p.N) || !Number.isInteger(p.N) || p.N < 3 || p.N % 2 === 0) {
      add('N', 'Số hệ số N phải là số nguyên lẻ và ≥ 3');
    } else if (p.N > N_MAX) {
      add('N', 'Số hệ số N tối đa ' + N_MAX + ' trong ứng dụng này');
    }

    const fsOk = isNum(p.fs) && p.fs > 0;
    const nyq = fsOk ? p.fs / 2 : NaN;
    if (type === 'LPF' || type === 'HPF') {
      if (!isNum(p.fc)) add('fc', 'Tần số cắt fc phải là số hữu hạn');
      else if (fsOk && !(p.fc > 0 && p.fc < nyq)) {
        add('fc', 'fc phải nằm trong khoảng (0, fs/2) = (0, ' + nyq + ') Hz');
      }
    } else if (type === 'BPF') {
      let f1ok = false;
      if (!isNum(p.f1)) add('f1', 'Tần số cắt dưới f1 phải là số hữu hạn');
      else if (fsOk && !(p.f1 > 0 && p.f1 < nyq)) {
        add('f1', 'f1 phải nằm trong khoảng (0, fs/2) = (0, ' + nyq + ') Hz');
      } else f1ok = true;
      if (!isNum(p.f2)) add('f2', 'Tần số cắt trên f2 phải là số hữu hạn');
      else if (fsOk && !(p.f2 < nyq)) add('f2', 'f2 phải nhỏ hơn fs/2 = ' + nyq + ' Hz');
      else if (f1ok && !(p.f2 > p.f1)) add('f2', 'f2 phải lớn hơn f1');
    }

    const win = String(p.window === undefined ? '' : p.window).trim().toLowerCase();
    if (!FIRWindows.WINDOW_NAMES.includes(win)) {
      add('window', 'Cửa sổ không được hỗ trợ: chọn rectangular, hamming, hann, blackman hoặc kaiser');
    } else if (win === 'kaiser') {
      if (!isNum(p.beta) || p.beta < 0) add('beta', 'β phải là số hữu hạn và ≥ 0');
      else if (p.beta > FIRWindows.BETA_MAX) add('beta', 'β phải ≤ ' + FIRWindows.BETA_MAX);
    }
    return errs;
  }

  function assertParams(p) {
    const errs = validate(p);
    if (errs.length) throw new Error(errs[0].message);
  }

  /** m = n - (N-1)/2, mẫu thứ n của đáp ứng xung lý tưởng đã dịch tâm */
  function idealLowpass(N, wc) {
    const half = (N - 1) / 2;
    const hd = new Array(N);
    for (let n = 0; n < N; n++) {
      const m = n - half;
      hd[n] = m === 0 ? wc / Math.PI : Math.sin(wc * m) / (Math.PI * m);
    }
    return hd;
  }

  function firLPF(N, fc, fs, windowName, beta) {
    assertParams({ type: 'LPF', N, fc, fs, window: windowName || 'hamming', beta });
    const w = FIRWindows.getWindow(windowName || 'hamming', N, beta);
    const hd = idealLowpass(N, (2 * Math.PI * fc) / fs);
    const h = hd.map((v, n) => v * w[n]);
    const sum = h.reduce((a, b) => a + b, 0);
    if (Math.abs(sum) < 1e-12) throw new Error('Không thể chuẩn hóa độ lợi tại DC (tổng hệ số ≈ 0)');
    return h.map((v) => v / sum);
  }

  function firHPF(N, fc, fs, windowName, beta) {
    assertParams({ type: 'HPF', N, fc, fs, window: windowName || 'hamming', beta });
    const hl = firLPF(N, fc, fs, windowName, beta);
    const h = hl.map((v) => -v);
    h[(N - 1) / 2] += 1;
    let g = 0;
    for (let n = 0; n < N; n++) g += h[n] * (n % 2 === 0 ? 1 : -1);
    g = Math.abs(g);
    if (g < 1e-12) throw new Error('Không thể chuẩn hóa độ lợi tại Nyquist');
    return h.map((v) => v / g);
  }

  function firBPF(N, f1, f2, fs, windowName, beta) {
    assertParams({ type: 'BPF', N, f1, f2, fs, window: windowName || 'hamming', beta });
    const w = FIRWindows.getWindow(windowName || 'hamming', N, beta);
    const w1 = (2 * Math.PI * f1) / fs;
    const w2 = (2 * Math.PI * f2) / fs;
    const half = (N - 1) / 2;
    const h = new Array(N);
    for (let n = 0; n < N; n++) {
      const m = n - half;
      const hd = m === 0 ? (w2 - w1) / Math.PI : (Math.sin(w2 * m) - Math.sin(w1 * m)) / (Math.PI * m);
      h[n] = hd * w[n];
    }
    const w0 = (2 * Math.PI * ((f1 + f2) / 2)) / fs;
    let re = 0;
    let im = 0;
    for (let n = 0; n < N; n++) {
      re += h[n] * Math.cos(w0 * n);
      im -= h[n] * Math.sin(w0 * n);
    }
    const g = Math.hypot(re, im);
    if (g < 1e-12) throw new Error('Không thể chuẩn hóa độ lợi tại tần số trung tâm');
    return h.map((v) => v / g);
  }

  function design(p) {
    assertParams(p);
    const type = String(p.type).toUpperCase();
    if (type === 'LPF') return firLPF(p.N, p.fc, p.fs, p.window, p.beta);
    if (type === 'HPF') return firHPF(p.N, p.fc, p.fs, p.window, p.beta);
    return firBPF(p.N, p.f1, p.f2, p.fs, p.window, p.beta);
  }

  return { FILTER_TYPES, N_MAX, validate, design, firLPF, firHPF, firBPF };
});
