"""Chay 15 bo loc, xuat bang ket qua va do thi dap ung."""
import csv
import numpy as np
import matplotlib.pyplot as plt
from fir import fir_lpf, fir_hpf, fir_bpf
from response import analyze_response
from windows import WINDOW_NAMES

N, FS, FC, F1, F2, BETA = 51, 10000.0, 2000.0, 1000.0, 3000.0, 8.6
FILTERS = ("LPF", "HPF", "BPF")

def design(ft, win):
    if ft == "LPF": return fir_lpf(N, FC, FS, win, BETA)
    if ft == "HPF": return fir_hpf(N, FC, FS, win, BETA)
    return fir_bpf(N, F1, F2, FS, win, BETA)

def main():
    rows=[]; fig, axes=plt.subplots(3,5,figsize=(18,9),sharex=True,sharey=True)
    for i, ft in enumerate(FILTERS):
        for j, win in enumerate(WINDOW_NAMES):
            h=design(ft,win)
            r=analyze_response(h,ft,FS,FC,F1,F2,N=N)
            rows.append([ft,win,r['ripple_db'],r['attenuation_db'],r['transition_hz'],r['status']])
            ax=axes[i,j]; ax.plot(r['frequency_hz'],r['magnitude_db'],lw=1)
            ax.set_title(f"{ft} - {win}"); ax.grid(True); ax.set_xlim(0,FS/2); ax.set_ylim(-100,5)
            if i==2: ax.set_xlabel("Tan so (Hz)")
            if j==0: ax.set_ylabel("Bien do (dB)")
    with open("python_results.csv","w",newline="",encoding="utf-8-sig") as f:
        w=csv.writer(f); w.writerow(["Filter","Window","Ripple_dB","Attenuation_dB","Transition_Hz","Status"])
        for row in rows: w.writerow([*row[:2],*(f"{x:.10g}" for x in row[2:5]),row[5]])
    fig.tight_layout(); fig.savefig("python_response_15_filters.png",dpi=180); plt.close(fig)
    print(f"Da tinh xong {len(rows)}/15 bo loc.")
    print("Da tao python_results.csv va python_response_15_filters.png")
    print("\nBo loc dat: %d/15" % sum(r[-1]=="PASS" for r in rows))
    print("\nKiem tra tham so khong hop le:")
    invalid=[
        ("N chan",lambda:fir_lpf(50,FC,FS,"hamming")),
        ("fc bang 0",lambda:fir_lpf(N,0,FS,"hamming")),
        ("fc vuot Nyquist",lambda:fir_lpf(N,FS/2,FS,"hamming")),
        ("fs am",lambda:fir_lpf(N,FC,-FS,"hamming")),
        ("cua so sai",lambda:fir_lpf(N,FC,FS,"unknown")),
        ("beta am",lambda:fir_lpf(N,FC,FS,"kaiser",-1)),
        ("f2 <= f1",lambda:fir_bpf(N,3000,1000,FS,"hamming")),
        ("f2 vuot Nyquist",lambda:fir_bpf(N,1000,FS/2,FS,"hamming")),
    ]
    passed=0
    for label,fn in invalid:
        try: fn(); print(f"  FAIL - {label} (khong phat hien loi)")
        except (ValueError,TypeError): passed+=1; print(f"  PASS - {label}")
    print(f"Kiem tra dau vao: {passed}/{len(invalid)} truong hop duoc tu choi dung.")

if __name__=="__main__": main()
