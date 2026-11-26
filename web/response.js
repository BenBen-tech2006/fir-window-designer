/**
 * response.js — Đáp ứng tần số và các chỉ số đánh giá bộ lọc FIR.
 *
 * BẢN CHUYỂN ĐỔI JS từ response.py của KTV3.
 * Tiêu chí đo (đúng như "Thực nghiệm FIR.docx" và response.py):
 *   - Lưới tần số: nfft điểm trong [0, fs/2) — giống scipy.signal.freqz(h, worN=nfft, fs=fs).
 *   - Vùng bảo vệ quanh biên: guard = 2·fs/N (Hz), vùng nằm trong guard KHÔNG dùng để đo gợn/suy giảm.
 *   - Độ gợn dải thông   Rp = max(dB trong dải thông) − min(dB trong dải thông).
 *   - Suy giảm dải chắn  As = −max(dB trong dải chắn).
 *   - Dải quá độ: khoảng tần số giữa lần cuối đáp ứng ≥ −1 dB (phía dải thông) và lần đầu ≤ −40 dB
 *                 (phía dải chắn); BPF cộng hai sườn.
 *   - ĐẠT khi đồng thời  Rp ≤ 1 dB,  As ≥ 40 dB,  Δf ≤ 3000 Hz (ngưỡng mặc định, có thể truyền vào).
 *
 * API:
 *   FIRResponse.frequencyResponse(h, fs, nfft=16384) -> { frequencyHz[], magnitude[], magnitudeDb[] }
 *   FIRResponse.analyze(h, filterType, opts)         -> { ...đáp ứng, rippleDb, attenuationDb,
 *                                                         transitionHz, status:'PASS'|'FAIL',
 *                                                         checks:{ripple,attenuation,transition}, regions, criteria }
 *     opts = { fs, fc, f1, f2, nfft, N, rippleLimitDb, attenuationMinDb, transitionMaxHz }
 *   Ném Error (tiếng Việt) nếu tham số sai hoặc vùng đo rỗng.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.FIRResponse = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const NFFT_DEFAULT = 16384;
  const DEFAULTS = {
    rippleLimitDb: 1.0,
    attenuationMinDb: 40.0,
    transitionMaxHz: 3000.0,
    upperLevelDb: -1, // mức trên để đo dải quá độ
    lowerLevelDb: -40, // mức dưới để đo dải quá độ
  };

  /** FFT radix-2 tại chỗ (độ dài là lũy thừa của 2) */
  function fftInPlace(re, im) {
    const n = re.length;
    for (let i = 1, j = 0; i < n; i++) {
      let bit = n >> 1;
      for (; j & bit; bit >>= 1) j ^= bit;
      j ^= bit;
      if (i < j) {
        let t = re[i]; re[i] = re[j]; re[j] = t;
        t = im[i]; im[i] = im[j]; im[j] = t;
      }
    }
    for (let len = 2; len <= n; len <<= 1) {
      const ang = (-2 * Math.PI) / len;
      const wr = Math.cos(ang);
      const wi = Math.sin(ang);
      for (let i = 0; i < n; i += len) {
        let cr = 1;
        let ci = 0;
        for (let k = 0; k < len / 2; k++) {
          const a = i + k;
          const b = a + len / 2;
          const xr = re[b] * cr - im[b] * ci;
          const xi = re[b] * ci + im[b] * cr;
          re[b] = re[a] - xr; im[b] = im[a] - xi;
          re[a] += xr; im[a] += xi;
          const ncr = cr * wr - ci * wi;
          ci = cr * wi + ci * wr;
          cr = ncr;
        }
      }
    }
  }

  function frequencyResponse(h, fs, nfft) {
    if (nfft === undefined) nfft = NFFT_DEFAULT;
    if (!Array.isArray(h) && !(h instanceof Float64Array)) throw new Error('h phải là mảng số');
    if (h.length < 3 || !Array.prototype.every.call(h, Number.isFinite)) {
      throw new Error('Hệ số h phải có ít nhất 3 giá trị hữu hạn');
    }
    if (!(fs > 0) || !Number.isFinite(fs) || !(nfft >= 256)) throw new Error('fs phải > 0 và nfft ≥ 256');
    // scipy.freqz(worN=nfft): ω_k = k·π/nfft, k = 0..nfft-1  <=>  FFT 2·nfft điểm, lấy nửa đầu.
    let size = 2 * nfft;
    if ((size & (size - 1)) !== 0) size = 1 << Math.ceil(Math.log2(size)); // nfft không phải 2^k: làm tròn lên
    while (size < h.length) size <<= 1;
    const re = new Float64Array(size);
    const im = new Float64Array(size);
    for (let n = 0; n < h.length; n++) re[n] = h[n];
    fftInPlace(re, im);
    const f = new Array(nfft);
    const mag = new Array(nfft);
    const db = new Array(nfft);
    for (let k = 0; k < nfft; k++) {
      f[k] = (k * fs) / size;
      mag[k] = Math.hypot(re[k], im[k]);
      db[k] = 20 * Math.log10(Math.max(mag[k], 1e-12));
    }
    return { frequencyHz: f, magnitude: mag, magnitudeDb: db };
  }

  /** Độ rộng sườn dải quá độ; NaN nếu không xác định được. */
  function crossingWidth(f, db, edge, mode, upper, lower) {
    let aLast = -1;
    let bFirst = -1;
    const isPassSide = mode === 'LPF' || mode === 'BPF_HIGH';
    for (let i = 0; i < f.length; i++) {
      if (isPassSide) {
        if (f[i] <= edge && db[i] >= upper) aLast = i;
        if (bFirst < 0 && f[i] >= edge && db[i] <= lower) bFirst = i;
      } else {
        // HPF / sườn dưới của BPF: dải chắn ở phía thấp, dải thông ở phía cao
        if (f[i] <= edge && db[i] <= lower) aLast = i;
        if (bFirst < 0 && f[i] >= edge && db[i] >= upper) bFirst = i;
      }
    }
    if (aLast < 0 || bFirst < 0 || bFirst < aLast) return NaN;
    return f[bFirst] - f[aLast];
  }

  function analyze(h, filterType, opts) {
    opts = opts || {};
    const ft = String(filterType).toUpperCase();
    if (!['LPF', 'HPF', 'BPF'].includes(ft)) throw new Error('filter_type phải là LPF, HPF hoặc BPF');
    const fs = opts.fs;
    const nfft = opts.nfft === undefined ? NFFT_DEFAULT : opts.nfft;
    const crit = {
      rippleLimitDb: opts.rippleLimitDb === undefined ? DEFAULTS.rippleLimitDb : opts.rippleLimitDb,
      attenuationMinDb: opts.attenuationMinDb === undefined ? DEFAULTS.attenuationMinDb : opts.attenuationMinDb,
      transitionMaxHz: opts.transitionMaxHz === undefined ? DEFAULTS.transitionMaxHz : opts.transitionMaxHz,
      upperLevelDb: DEFAULTS.upperLevelDb,
      lowerLevelDb: DEFAULTS.lowerLevelDb,
    };
    const resp = frequencyResponse(h, fs, nfft); // kiểm tra h, fs, nfft
    const N = opts.N === undefined ? h.length : opts.N;
    const { frequencyHz: f, magnitudeDb: db } = resp;
    const nyq = fs / 2;
    const guard = (2 * fs) / N;
    const { fc, f1, f2 } = opts;
    let inPass;
    let inStop;
    let tw;
    let regions;
    if (ft === 'LPF') {
      if (!(fc > 0 && fc < nyq)) throw new Error('fc không hợp lệ');
      inPass = (x) => x <= fc - guard;
      inStop = (x) => x >= fc + guard;
      tw = crossingWidth(f, db, fc, 'LPF', crit.upperLevelDb, crit.lowerLevelDb);
      regions = { passband: [[0, fc - guard]], stopband: [[fc + guard, nyq]], guardHz: guard, edges: [fc] };
    } else if (ft === 'HPF') {
      if (!(fc > 0 && fc < nyq)) throw new Error('fc không hợp lệ');
      inPass = (x) => x >= fc + guard;
      inStop = (x) => x <= fc - guard;
      tw = crossingWidth(f, db, fc, 'HPF', crit.upperLevelDb, crit.lowerLevelDb);
      regions = { passband: [[fc + guard, nyq]], stopband: [[0, fc - guard]], guardHz: guard, edges: [fc] };
    } else {
      if (!(f1 > 0 && f1 < f2 && f2 < nyq)) throw new Error('f1, f2 không hợp lệ');
      const g = Math.min(guard, 0.25 * (f2 - f1));
      inPass = (x) => x >= f1 + g && x <= f2 - g;
      inStop = (x) => x <= f1 - g || x >= f2 + g;
      tw =
        crossingWidth(f, db, f1, 'HPF', crit.upperLevelDb, crit.lowerLevelDb) +
        crossingWidth(f, db, f2, 'BPF_HIGH', crit.upperLevelDb, crit.lowerLevelDb);
      regions = {
        passband: [[f1 + g, f2 - g]],
        stopband: [[0, f1 - g], [f2 + g, nyq]],
        guardHz: g,
        edges: [f1, f2],
      };
    }
    let pbMax = -Infinity, pbMin = Infinity, sbMax = -Infinity, nPb = 0, nSb = 0;
    for (let i = 0; i < f.length; i++) {
      if (inPass(f[i])) { nPb++; if (db[i] > pbMax) pbMax = db[i]; if (db[i] < pbMin) pbMin = db[i]; }
      if (inStop(f[i])) { nSb++; if (db[i] > sbMax) sbMax = db[i]; }
    }
    if (!nPb || !nSb) {
      throw new Error('Vùng dải thông/dải chắn rỗng hoặc quá hẹp để đo — hãy tăng N hoặc đổi tần số cắt');
    }
    const rippleDb = pbMax - pbMin;
    const attenuationDb = -sbMax;
    const checks = {
      ripple: rippleDb <= crit.rippleLimitDb,
      attenuation: attenuationDb >= crit.attenuationMinDb,
      transition: Number.isFinite(tw) && tw <= crit.transitionMaxHz,
    };
    return {
      frequencyHz: f,
      magnitude: resp.magnitude,
      magnitudeDb: db,
      rippleDb,
      attenuationDb,
      transitionHz: tw,
      checks,
      status: checks.ripple && checks.attenuation && checks.transition ? 'PASS' : 'FAIL',
      regions,
      criteria: crit,
      nfft,
    };
  }

  return { NFFT_DEFAULT, DEFAULTS, frequencyResponse, analyze };
});
