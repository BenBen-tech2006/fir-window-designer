# Hướng dẫn sử dụng FIR Window Designer

Web app thiết kế bộ lọc FIR bằng phương pháp cửa sổ. Bạn nhập thông số, ứng dụng tính hệ số h[n], vẽ đáp ứng biên độ, đánh giá đạt/chưa đạt chỉ tiêu và xuất hệ số ra file.

## 1. Mở ứng dụng

1. Tải mã nguồn về (trên GitHub bấm **Code → Download ZIP**) rồi giải nén.
2. Mở thư mục `web`, bấm đúp `index.html`.

Ứng dụng chạy hoàn toàn trong trình duyệt (Chrome, Edge, Firefox), không cần cài đặt hay máy chủ. Khi không có mạng, ứng dụng vẫn chạy, chỉ phông chữ đổi sang phông của máy.

## 2. Bố cục màn hình

![Giao diện chính](docs/images/01-lpf-hamming.png)

| Vùng | Nội dung |
|---|---|
| Thanh tiêu đề | Tên ứng dụng, đường đáp ứng thu nhỏ của bộ lọc đang chọn, nút **Giao diện** (đổi sáng/tối) |
| Cột trái (Đầu vào) | Loại bộ lọc, chế độ, cửa sổ, thông số thiết kế, chỉ tiêu đánh giá |
| Kết luận | Đạt hoặc chưa đạt chỉ tiêu, kèm lý do |
| Phép đo | Giá trị Rp, As, Δf và hai nút xuất file |
| Miền thời gian | Đồ thị hệ số h[n] |
| Miền tần số | Đồ thị đáp ứng biên độ |

Trên điện thoại, các vùng xếp thành một cột.

## 3. Các bước thiết kế một bộ lọc

### Bước 1. Chọn loại bộ lọc

| Nút | Ý nghĩa | Tần số cắt cần nhập |
|---|---|---|
| Thông thấp (LPF) | Giữ tần số thấp hơn fc | fc |
| Thông cao (HPF) | Giữ tần số cao hơn fc | fc |
| Thông dải (BPF) | Giữ tần số trong khoảng f1 đến f2 | f1 và f2 |

### Bước 2. Chọn chế độ và cửa sổ

- **Một cửa sổ:** thiết kế với cửa sổ chọn ở ô *Cửa sổ*.
- **So sánh 5 cửa sổ:** vẽ chồng Rectangular, Hamming, Hann, Blackman và Kaiser với cùng thông số đầu vào.

Ô **β** hiện ra khi chọn Kaiser hoặc đang so sánh. β = 0 cho đúng cửa sổ chữ nhật. β càng lớn thì búp phụ càng thấp nhưng dải quá độ càng rộng.

### Bước 3. Nhập thông số

| Ô | Điều kiện hợp lệ | Mặc định |
|---|---|---|
| Tần số lấy mẫu fs (Hz) | số > 0 | 10000 |
| Số hệ số N | số nguyên **lẻ**, từ 3 đến 2001 (bậc lọc M = N − 1) | 51 |
| Tần số cắt fc (Hz) | 0 < fc < fs/2 | 2000 |
| f1, f2 (Hz), chỉ BPF | 0 < f1 < f2 < fs/2 | 1000, 3000 |
| β (Kaiser) | 0 ≤ β ≤ 100 | 8.6 |

Dấu phẩy thập phân (`8,6`) và dấu chấm (`8.6`) đều được. Không dùng dấu phân cách hàng nghìn: gõ `10000`, không gõ `10.000` hay `10,000`.

### Bước 4. Đặt chỉ tiêu đánh giá

| Chỉ tiêu | Ý nghĩa | Mặc định |
|---|---|---|
| Rp ≤ … dB | Độ gợn tối đa cho phép ở dải thông | 1 |
| As ≥ … dB | Suy giảm tối thiểu ở dải chắn | 40 |
| Δf ≤ … Hz | Độ rộng tối đa của dải quá độ | 3000 |

Kết quả tự cập nhật khi bạn đổi thông số, không có nút "Tính".

Hai nút cuối cột:
- **Cấu hình mẫu của nhóm:** nạp lại các giá trị mặc định ở trên, giữ nguyên loại bộ lọc, chế độ và thang đồ thị đang chọn.
- **Đặt lại:** đưa mọi thứ về mặc định.

## 4. Đọc kết quả

### Thẻ đo (chế độ một cửa sổ)

Mỗi thẻ cho giá trị đo, chỉ tiêu, vùng tần số đã đo và nhãn đạt/chưa đạt. Trên thanh chỉ thị, **vạch đen** là chỉ tiêu; thanh màu **xanh** là đạt, **đỏ** là chưa đạt. Với Rp và Δf, thanh nằm bên trái vạch là tốt. Với As, thanh vượt qua vạch là tốt.

Bộ lọc được kết luận **ĐẠT** khi cả ba chỉ tiêu đều đạt.

### Bảng so sánh (chế độ 5 cửa sổ)

![So sánh 5 cửa sổ](docs/images/02-so-sanh-5-cua-so-lpf.png)

Số màu xanh là đạt, màu đỏ là chưa đạt. Bấm vào một hàng để chọn cửa sổ đó cho việc xuất file.

### Đồ thị

- Rê chuột (hoặc chạm) để xem giá trị tại từng điểm.
- Bấm tên cửa sổ dưới đồ thị để ẩn hoặc hiện đường tương ứng.
- Đồ thị biên độ: chọn **dB** hoặc **Tuyến tính**; ô **Sàn** đổi mức dB thấp nhất.
- Vùng xanh là dải thông được đo, vùng đỏ nhạt là dải chắn được đo. Khoảng trống giữa hai vùng là đoạn bảo vệ quanh tần số cắt.
- Đường đỏ nét đứt là chỉ tiêu As.

### Cách đo

- **Rp** = giá trị dB lớn nhất trừ nhỏ nhất trong dải thông.
- **As** = giá trị đối của mức dB lớn nhất trong dải chắn.
- **Δf** = khoảng tần số giữa mức −1 dB và mức −40 dB; với BPF cộng cả hai sườn.
- Đoạn bảo vệ rộng 2·fs/N mỗi bên tần số cắt (BPF tối đa 25% của f2 − f1).

Lưu ý: khi dải quá độ của cửa sổ rộng hơn đoạn bảo vệ (ví dụ Blackman, Kaiser β = 8.6 với N = 51), As đo được sẽ thấp hơn mức búp phụ thật vì còn dính phần cuối sườn quá độ. Tăng N để thấy rõ khác biệt.

## 5. Xuất file

Bấm **Xuất C header (.h)** hoặc **Xuất JSON**. File chứa đúng thiết kế của cửa sổ đang chọn, tên dạng `fir_lpf_hamming_N51.h`. Nút bị mờ khi thông số còn lỗi.

Nếu dùng bản chạy trên claude.ai thay vì mở `index.html`, C header được lưu với đuôi `.h.txt`; đổi lại thành `.h` trước khi dùng.

### Dùng C header trong chương trình

```c
#include "fir_lpf_hamming_N51.h"

double fir_step(double x)
{
    static double buf[FIR_NUM_TAPS];   /* mẫu vào gần nhất */
    static int head = 0;
    double y = 0.0;

    buf[head] = x;
    int idx = head;
    for (int k = 0; k < FIR_NUM_TAPS; k++) {
        y += fir_coeffs[k] * buf[idx];
        idx = (idx == 0) ? FIR_NUM_TAPS - 1 : idx - 1;
    }
    head = (head + 1) % FIR_NUM_TAPS;
    return y;
}
```

### File JSON

Gồm loại bộ lọc, cửa sổ, fs, số hệ số, tần số cắt, quy ước chuẩn hóa, chỉ tiêu, kết quả đo và mảng `coefficients`.

## 6. Ví dụ để thử

| Thiết kế (fs = 10000, N = 51 nếu không ghi khác) | Rp (dB) | As (dB) | Δf (Hz) |
|---|---|---|---|
| LPF, Hamming, fc = 2000 | 0.029 | 53.66 | 473.0 |
| LPF, Hamming, fc = 2000, N = 101 | 0.028 | 53.86 | 236.8 |
| BPF, Kaiser β = 5, f1 = 1000, f2 = 3000 | 0.024 | 54.67 | 928.3 |

Hai dòng đầu cho thấy tăng N làm dải quá độ hẹp lại khoảng một nửa.

## 7. Lỗi thường gặp

![Báo lỗi nhập liệu](docs/images/04-loi-nhap-lieu.png)

| Thông báo | Cách sửa |
|---|---|
| Số hệ số N phải là số nguyên lẻ và ≥ 3 | Dùng số lẻ, ví dụ 51 thay vì 50 |
| fc phải nằm trong khoảng (0, fs/2) | Giảm fc hoặc tăng fs |
| f2 phải lớn hơn f1 | Đổi lại thứ tự hai tần số |
| β phải là số hữu hạn và ≥ 0 | Nhập β không âm |
| Vùng dải thông/dải chắn rỗng hoặc quá hẹp để đo | Tăng N, hoặc đưa tần số cắt ra xa 0 và fs/2 |
| Ô trống hoặc không phải số | Nhập lại một số hợp lệ |

## 8. Mở sẵn một cấu hình bằng URL

Thêm tham số vào cuối địa chỉ, ví dụ:

```
index.html?type=BPF&mode=compare&window=kaiser&beta=5&yscale=lin
```

Các khóa: `type`, `mode` (single, compare), `window`, `beta`, `fs`, `N`, `fc`, `f1`, `f2`, `rp`, `as`, `tw`, `yscale` (db, lin), `floor`, `theme` (light, dark).

## 9. Kiểm thử

Mở `web/test.html` để chạy 52 phép kiểm: 15 tổ hợp loại lọc × cửa sổ đối chiếu với kết quả Python tham chiếu, tính chất cửa sổ, chuẩn hóa độ lợi, đầu vào sai và file xuất.
