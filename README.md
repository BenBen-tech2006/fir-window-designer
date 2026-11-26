# FIR Window Designer

Thiết kế bộ lọc FIR bằng phương pháp cửa sổ, chạy ngay trong trình duyệt. Bài tập lớn môn Xử lý số tín hiệu.

- Bộ lọc **LPF / HPF / BPF** với **5 cửa sổ**: Rectangular, Hamming, Hann, Blackman, Kaiser.
- Vẽ hệ số h[n] và đáp ứng biên độ, so sánh chồng 5 cửa sổ.
- Đo độ gợn dải thông (Rp), suy giảm dải chắn (As), độ rộng dải quá độ (Δf) và báo đạt/chưa đạt.
- Xuất **C header (.h)** và **JSON**.
- Không cần cài đặt hay máy chủ.

![Giao diện chính](docs/images/01-lpf-hamming.png)

## Chạy

Tải mã nguồn về rồi mở `web/index.html` bằng Chrome, Edge hoặc Firefox.

**Cách dùng chi tiết:** xem [HUONG_DAN_SU_DUNG.md](HUONG_DAN_SU_DUNG.md).

## Cấu trúc thư mục

```
web/
  index.html    giao diện
  style.css     kiểu dáng, sáng/tối, responsive
  app.js        logic giao diện: đọc ô nhập → gọi module → hiển thị
  charts.js     vẽ đồ thị SVG
  windows.js    5 cửa sổ
  fir.js        thiết kế LPF/HPF/BPF
  response.js   đáp ứng tần số và chỉ số đánh giá
  export.js     xuất .h / JSON
  test.html     trang kiểm thử module
docs/images/    ảnh chụp giao diện
```

`app.js` không tự tính FIR, chỉ gọi các module:

| Việc | Hàm gọi | Module |
|---|---|---|
| Kiểm tra tham số thiết kế | `FIRDesign.validate(params)` | fir.js |
| Tính h[n] | `FIRDesign.design(params)` | fir.js (dùng windows.js) |
| Đáp ứng tần số, Rp/As/Δf, đạt/chưa đạt | `FIRResponse.analyze(h, type, opts)` | response.js |
| Xuất file | `FIRExport.toJSON(d)`, `FIRExport.toCHeader(d)` | export.js |

`params = { type:'LPF'|'HPF'|'BPF', N, fs, fc, f1, f2, window, beta }`

`opts = { fs, fc, f1, f2, N, rippleLimitDb, attenuationMinDb, transitionMaxHz }`

## Quy ước tính toán và tiêu chí đo

- N lẻ ≥ 3, tâm tại (N−1)/2, pha tuyến tính. Cửa sổ định nghĩa theo mẫu số N−1; Blackman ép hai đầu bằng 0; β mặc định 8,6.
- Chuẩn hóa: LPF có độ lợi DC = 1; HPF đảo phổ từ LPF đã chuẩn hóa rồi chuẩn hóa độ lợi tại Nyquist = 1; BPF có độ lợi tại f0 = (f1+f2)/2 bằng 1.
- Lưới tần số 16384 điểm trong [0, fs/2), giống `scipy.signal.freqz`.
- Rp = max − min (dB) trong dải thông; As = −max (dB) trong dải chắn; Δf = khoảng từ tần số cuối cùng còn ≥ −1 dB đến tần số đầu tiên ≤ −40 dB (BPF cộng hai sườn).
- Vùng đo bỏ đoạn bảo vệ 2·fs/N mỗi bên tần số cắt (BPF tối đa 25% của f2−f1).
- Đạt khi đồng thời Rp ≤ 1 dB, As ≥ 40 dB, Δf ≤ 3000 Hz (đổi được trên giao diện).

### Giới hạn của cách đo As

Với N = 51, fs = 10 kHz, fc = 2 kHz, đoạn bảo vệ rộng khoảng 392 Hz, trong khi Blackman và Kaiser (β = 8,6) mới xuống −40 dB ở khoảng 2404 Hz, tức đã qua điểm bắt đầu dải chắn (2392 Hz). Vì vậy As ≈ 38 dB của hai cửa sổ này phản ánh phần cuối sườn quá độ chứ chưa phải mức búp phụ. Đo từ fc + 800 Hz thì As ≈ 75 dB (Blackman) và ≈ 89 dB (Kaiser).

## Kiểm thử

Mở `web/test.html`: 52 phép kiểm gồm 15 tổ hợp loại lọc × cửa sổ đối chiếu với kết quả Python tham chiếu (sai lệch lớn nhất khoảng 5·10⁻⁴ do bảng tham chiếu làm tròn 3 chữ số), tính chất cửa sổ, chuẩn hóa độ lợi, đầu vào sai và file xuất.
