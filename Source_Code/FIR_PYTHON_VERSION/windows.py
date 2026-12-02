"""Tao 5 cua so dung cho thiet ke FIR bang phuong phap cua so."""
import numpy as np
from scipy.special import i0

WINDOW_NAMES = ("rectangular", "hamming", "hann", "blackman", "kaiser")

def get_window(name: str, N: int, beta: float = 8.6) -> np.ndarray:
    if not isinstance(N, (int, np.integer)) or N < 3:
        raise ValueError("N phai la so nguyen >= 3")
    key = name.strip().lower()
    n = np.arange(N, dtype=float)
    den = N - 1
    if key == "rectangular":
        return np.ones(N)
    if key == "hamming":
        return 0.54 - 0.46 * np.cos(2 * np.pi * n / den)
    if key == "hann":
        return 0.5 - 0.5 * np.cos(2 * np.pi * n / den)
    if key == "blackman":
        w = 0.42 - 0.5 * np.cos(2 * np.pi * n / den) + 0.08 * np.cos(4 * np.pi * n / den)
        w[0] = w[-1] = 0.0
        return w
    if key == "kaiser":
        if not np.isfinite(beta) or beta < 0:
            raise ValueError("beta Kaiser phai la so huu han va >= 0")
        z = 2 * n / den - 1
        return i0(beta * np.sqrt(np.maximum(0.0, 1.0 - z*z))) / i0(beta)
    raise ValueError(f"Cua so khong hop le: {name}. Chon mot trong {WINDOW_NAMES}")
