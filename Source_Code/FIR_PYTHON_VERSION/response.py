"""Dap ung tan so va cac chi tieu; tieu chi mac dinh giong verify.py cua goi MATLAB."""
import numpy as np
from scipy.signal import freqz

N_DEFAULT, FS_DEFAULT = 51, 10000.0
FC_DEFAULT, F1_DEFAULT, F2_DEFAULT, BETA_DEFAULT = 2000.0, 1000.0, 3000.0, 8.6
NFFT_DEFAULT = 16384

def _crossing_width(f, db, edge, mode):
    if mode == "LPF":
        a = np.where((f <= edge) & (db >= -1))[0]
        b = np.where((f >= edge) & (db <= -40))[0]
    elif mode == "HPF":
        a = np.where((f <= edge) & (db <= -40))[0]
        b = np.where((f >= edge) & (db >= -1))[0]
    else:  # bien tren cua BPF
        a = np.where((f <= edge) & (db >= -1))[0]
        b = np.where((f >= edge) & (db <= -40))[0]
    if not len(a) or not len(b) or b[0] < a[-1]:
        return float("nan")
    return float(f[b[0]] - f[a[-1]])

def analyze_response(h, filter_type, fs=FS_DEFAULT, fc=FC_DEFAULT,
                     f1=F1_DEFAULT, f2=F2_DEFAULT, nfft=NFFT_DEFAULT,
                     ripple_limit_db=1.0, attenuation_min_db=40.0,
                     transition_max_hz=3000.0, N=None):
    ft = filter_type.upper()
    if ft not in ("LPF", "HPF", "BPF"):
        raise ValueError("filter_type phai la LPF, HPF hoac BPF")
    h = np.asarray(h, dtype=float).ravel()
    if h.size < 3 or not np.all(np.isfinite(h)):
        raise ValueError("He so h phai co it nhat 3 gia tri huu han")
    if fs <= 0 or nfft < 256:
        raise ValueError("fs phai > 0 va nfft >= 256")
    if N is None: N = h.size
    f, H = freqz(h, worN=nfft, fs=fs)
    db = 20*np.log10(np.maximum(np.abs(H), 1e-12))
    guard = 2*fs/N
    if ft == "LPF":
        if not 0 < fc < fs/2: raise ValueError("fc khong hop le")
        pb, sb = f <= fc-guard, f >= fc+guard
        tw = _crossing_width(f, db, fc, "LPF")
    elif ft == "HPF":
        if not 0 < fc < fs/2: raise ValueError("fc khong hop le")
        pb, sb = f >= fc+guard, f <= fc-guard
        tw = _crossing_width(f, db, fc, "HPF")
    else:
        if not 0 < f1 < f2 < fs/2: raise ValueError("f1, f2 khong hop le")
        g = min(guard, 0.25*(f2-f1))
        pb = (f >= f1+g) & (f <= f2-g)
        sb = (f <= f1-g) | (f >= f2+g)
        tw = _crossing_width(f, db, f1, "HPF") + _crossing_width(f, db, f2, "BPF_HIGH")
    if not np.any(pb) or not np.any(sb):
        raise ValueError("Vung dai thong/dai chan rong khong du de do")
    ripple = float(np.max(db[pb])-np.min(db[pb]))
    attenuation = float(-np.max(db[sb]))
    passed = bool(ripple <= ripple_limit_db and attenuation >= attenuation_min_db
                  and np.isfinite(tw) and tw <= transition_max_hz)
    return {"frequency_hz": f, "magnitude_db": db, "ripple_db": ripple,
            "attenuation_db": attenuation, "transition_hz": float(tw),
            "status": "PASS" if passed else "FAIL"}
