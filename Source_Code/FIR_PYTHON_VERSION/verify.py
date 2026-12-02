
from pathlib import Path
import csv

from test_all import FILTERS, WINDOW_NAMES, design, N, FS, FC, F1, F2
from response import analyze_response


# ==================================================
# 1. CONFIGURATION
# ==================================================

# Thư mục chứa file verify.py
BASE_DIR = Path(__file__).resolve().parent

# Thư mục lưu kết quả
RESULT_DIR = BASE_DIR / "result"

# Đường dẫn các file CSV
MATLAB_FILE = RESULT_DIR / "results_matlab.csv"
OUTPUT_FILE = RESULT_DIR / "python_matlab_comparison.csv"

# Ngưỡng sai số cho phép
ERROR_THRESHOLD = 0.05


# ==================================================
# 2. PYTHON FILTER ANALYSIS
# ==================================================

def calculate_python_results():
    """Tính toán đáp ứng của 15 trường hợp bộ lọc bằng Python."""

    py = {}

    for ft in FILTERS:
        for win in WINDOW_NAMES:

            coefficients = design(ft, win)

            result = analyze_response(
                coefficients,
                ft,
                FS,
                FC,
                F1,
                F2,
                N=N
            )

            py[(ft, win)] = result

    return py


# ==================================================
# 3. MATLAB - PYTHON COMPARISON
# ==================================================

def compare_results(py, matlab):

    output = []
    matched = 0
    close = 0

    for m in matlab:

        key = (
            m.get("Filter", "").strip().upper(),
            m.get("Window", "").strip().lower()
        )

        # Bỏ qua trường hợp không thuộc danh sách bộ lọc
        if key not in py:
            continue

        try:
            r = py[key]

            # Đọc kết quả MATLAB
            mr = float(m["Ripple_dB"])
            ma = float(m["Attenuation_dB"])
            mt = float(m["Transition_Hz"])

            # Tính sai số tuyệt đối
            dr = abs(mr - r["ripple_db"])
            da = abs(ma - r["attenuation_db"])
            dt = abs(mt - r["transition_hz"])

            # Sai số lớn nhất trong ba thông số
            err = max(dr, da, dt)

            status = (
                "MATCH"
                if err <= ERROR_THRESHOLD
                else "CHECK"
            )

            matched += 1

            if status == "MATCH":
                close += 1

            output.append([
                key[0],
                key[1],
                mr,
                r["ripple_db"],
                dr,
                ma,
                r["attenuation_db"],
                da,
                mt,
                r["transition_hz"],
                dt,
                status
            ])

        except (ValueError, KeyError, TypeError):
            output.append([
                key[0],
                key[1],
                "", "", "",
                "", "", "",
                "", "", "",
                "INVALID_MATLAB_VALUE"
            ])

    return output, matched, close


# ==================================================
# 4. EXPORT CSV
# ==================================================

def export_results(output):

    # Tạo thư mục result nếu chưa tồn tại
    RESULT_DIR.mkdir(parents=True, exist_ok=True)

    headers = [
        "Filter",
        "Window",
        "MATLAB_Ripple_dB",
        "Python_Ripple_dB",
        "Error_Ripple_dB",
        "MATLAB_Attenuation_dB",
        "Python_Attenuation_dB",
        "Error_Attenuation_dB",
        "MATLAB_Transition_Hz",
        "Python_Transition_Hz",
        "Error_Transition_Hz",
        "Comparison"
    ]

    with open(
        OUTPUT_FILE,
        "w",
        newline="",
        encoding="utf-8-sig"
    ) as f:

        writer = csv.writer(f)
        writer.writerow(headers)
        writer.writerows(output)

    print(f"Da xuat ket qua tai: {OUTPUT_FILE}")


# ==================================================
# 5. MAIN PROGRAM
# ==================================================

def main():

    print("=" * 55)
    print("MATLAB - PYTHON VERIFICATION")
    print("=" * 55)

    # Kiểm tra file kết quả MATLAB
    if not MATLAB_FILE.exists():

        print("\nKhong tim thay results_matlab.csv!")
        print(f"Duong dan can co: {MATLAB_FILE}")
        print("\nHay chay test_response.m trong MATLAB truoc.")

        return

    # Tính toán bằng Python
    print("\n[1] Dang tinh toan ket qua Python...")

    py = calculate_python_results()

    # Đọc kết quả MATLAB
    print("[2] Dang doc ket qua MATLAB...")

    with open(
        MATLAB_FILE,
        newline="",
        encoding="utf-8-sig"
    ) as f:

        matlab = list(csv.DictReader(f))

    # So sánh kết quả
    print("[3] Dang doi chieu hai ket qua...")

    output, matched, close = compare_results(py, matlab)

    # Xuất CSV
    print("[4] Dang xuat file CSV...")

    export_results(output)

    # Hiển thị kết quả
    print("\n" + "=" * 55)
    print("VERIFICATION SUMMARY")
    print("=" * 55)

    print(f"So truong hop doi chieu: {matched}/15")
    print(f"So truong hop MATCH:     {close}/15")
    print(f"So truong hop CHECK:     {matched - close}/15")
    print(f"Nguong sai so:           {ERROR_THRESHOLD}")

    if matched == 15 and close == 15:
        print("\nKET QUA: ALL 15 CASES MATCH!")

    elif matched == 15:
        print("\nKET QUA: CO MOT SO TRUONG HOP CAN KIEM TRA.")

    else:
        print("\nKET QUA: DU LIEU MATLAB CHUA DU 15 TRUONG HOP.")
        print("Hay kiem tra ten bo loc, cua so va so dong CSV.")

    print("=" * 55)


if __name__ == "__main__":
    main()
