"""Thiet ke he so FIR LPF, HPF, BPF; cong thuc bam theo cac file MATLAB goc."""
import numpy as np
from windows import get_window

def _validate_order_fs(N, fs):
    if not isinstance(N, (int, np.integer)) or N < 3 or N % 2 == 0:
        raise ValueError("N phai la so nguyen le va >= 3")
    if not np.isfinite(fs) or fs <= 0:
        raise ValueError("fs phai la so huu han va > 0")

def fir_lpf(N, fc, fs, window_name="hamming", beta=8.6):
    _validate_order_fs(N, fs)
    if not np.isfinite(fc) or not 0 < fc < fs/2:
        raise ValueError("fc phai nam trong khoang (0, fs/2)")
    n = np.arange(N, dtype=float); m = n - (N-1)/2
    wc = 2*np.pi*fc/fs
    hd = np.empty(N, dtype=float)
    zero = np.isclose(m, 0.0)
    hd[zero] = wc/np.pi
    hd[~zero] = np.sin(wc*m[~zero])/(np.pi*m[~zero])
    h = hd * get_window(window_name, N, beta)
    return h / np.sum(h)

def fir_hpf(N, fc, fs, window_name="hamming", beta=8.6):
    _validate_order_fs(N, fs)
    if not np.isfinite(fc) or not 0 < fc < fs/2:
        raise ValueError("fc phai nam trong khoang (0, fs/2)")
    h_lpf = fir_lpf(N, fc, fs, window_name, beta)
    h = -h_lpf.copy(); h[(N-1)//2] += 1.0
    gain = abs(np.sum(h * (-1.0)**np.arange(N)))
    if gain < 1e-12:
        raise ValueError("Khong the chuan hoa gain tai Nyquist")
    return h/gain

def fir_bpf(N, f1, f2, fs, window_name="hamming", beta=8.6):
    _validate_order_fs(N, fs)
    if not np.isfinite(f1) or not 0 < f1 < fs/2:
        raise ValueError("f1 phai nam trong khoang (0, fs/2)")
    if not np.isfinite(f2) or not f1 < f2 < fs/2:
        raise ValueError("f2 phai lon hon f1 va nho hon fs/2")
    n = np.arange(N, dtype=float); m = n-(N-1)/2
    w1, w2 = 2*np.pi*f1/fs, 2*np.pi*f2/fs
    hd = np.empty(N, dtype=float); zero = np.isclose(m, 0.0)
    hd[zero] = (w2-w1)/np.pi
    hd[~zero] = (np.sin(w2*m[~zero])-np.sin(w1*m[~zero]))/(np.pi*m[~zero])
    h = hd * get_window(window_name, N, beta)
    wc = 2*np.pi*((f1+f2)/2)/fs
    gain = abs(np.sum(h*np.exp(-1j*wc*n)))
    if gain < 1e-12:
        raise ValueError("Khong the chuan hoa gain tai tan so trung tam")
    return h/gain
