/**
 * windows.js — Tạo 5 cửa sổ cho thiết kế FIR bằng phương pháp cửa sổ.
 *
 * BẢN CHUYỂN ĐỔI JS từ windows.py của KTV1.
 * Công thức, tên cửa sổ và giá trị mặc định β = 8.6 giữ nguyên như bản Python.
 *
 * API:
 *   FIRWindows.WINDOW_NAMES            -> ['rectangular','hamming','hann','blackman','kaiser']
 *   FIRWindows.WINDOW_LABELS           -> { rectangular: 'Rectangular', ... }
 *   FIRWindows.getWindow(name, N, beta=8.6) -> number[] (độ dài N, đối xứng)
 *   FIRWindows.besselI0(x)             -> hàm Bessel biến đổi loại 1 bậc 0
 * Ném Error (thông báo tiếng Việt) nếu tham số không hợp lệ.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.FIRWindows = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const WINDOW_NAMES = ['rectangular', 'hamming', 'hann', 'blackman', 'kaiser'];
  const WINDOW_LABELS = {
    rectangular: 'Rectangular',
    hamming: 'Hamming',
    hann: 'Hann (Hanning)',
    blackman: 'Blackman',
    kaiser: 'Kaiser',
  };
  const BETA_DEFAULT = 8.6;
  const BETA_MAX = 100; // chặn trên để I0(β) không tràn số (I0(100) ≈ 1e42)

  /** I0(x) = Σ_k ((x/2)^k / k!)^2 — chuỗi hội tụ nhanh với x ≥ 0 */
  function besselI0(x) {
    const q = (x * x) / 4;
    let term = 1;
    let sum = 1;
    for (let k = 1; k < 500; k++) {
      term *= q / (k * k);
      sum += term;
      if (term < sum * 1e-17) break;
    }
    return sum;
  }

  function checkN(N) {
    if (typeof N !== 'number' || !Number.isInteger(N) || N < 3) {
      throw new Error('N phải là số nguyên ≥ 3');
    }
  }

  function checkBeta(beta) {
    if (typeof beta !== 'number' || !Number.isFinite(beta) || beta < 0) {
      throw new Error('β của cửa sổ Kaiser phải là số hữu hạn và ≥ 0');
    }
    if (beta > BETA_MAX) {
      throw new Error('β của cửa sổ Kaiser phải ≤ ' + BETA_MAX);
    }
  }

  function getWindow(name, N, beta) {
    if (beta === undefined) beta = BETA_DEFAULT;
    checkN(N);
    const key = String(name).trim().toLowerCase();
    const den = N - 1;
    const w = new Array(N);
    switch (key) {
      case 'rectangular':
        for (let n = 0; n < N; n++) w[n] = 1;
        return w;
      case 'hamming':
        for (let n = 0; n < N; n++) w[n] = 0.54 - 0.46 * Math.cos((2 * Math.PI * n) / den);
        return w;
      case 'hann':
        for (let n = 0; n < N; n++) w[n] = 0.5 - 0.5 * Math.cos((2 * Math.PI * n) / den);
        return w;
      case 'blackman':
        for (let n = 0; n < N; n++) {
          w[n] =
            0.42 -
            0.5 * Math.cos((2 * Math.PI * n) / den) +
            0.08 * Math.cos((4 * Math.PI * n) / den);
        }
        w[0] = 0; // như windows.py: ép hai đầu về đúng 0
        w[N - 1] = 0;
        return w;
      case 'kaiser': {
        checkBeta(beta);
        const i0b = besselI0(beta);
        for (let n = 0; n < N; n++) {
          const z = (2 * n) / den - 1;
          w[n] = besselI0(beta * Math.sqrt(Math.max(0, 1 - z * z))) / i0b;
        }
        return w;
      }
      default:
        throw new Error(
          'Cửa sổ không hợp lệ: ' + name + '. Chọn một trong ' + WINDOW_NAMES.join(', ')
        );
    }
  }

  return { WINDOW_NAMES, WINDOW_LABELS, BETA_DEFAULT, BETA_MAX, besselI0, getWindow };
});
