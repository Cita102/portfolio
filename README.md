# Portfolio Trần Chí Tài

Trang tĩnh viết bằng HTML, CSS và JavaScript thuần. Không cần cài đặt hay build: mở `index.html` bằng trình duyệt là chạy.

## Các file

| File | Nội dung |
| --- | --- |
| `index.html` | Khung trang, tiêu đề, lời giới thiệu, thông tin liên hệ |
| `js/content.js` | Pipeline, dự án nhỏ, kinh nghiệm, bộ công cụ, chữ trên nút và trên mô phỏng 3D |
| `css/styles.css` | Màu sắc, bố cục, giao diện điện thoại |
| `js/pipelines.js` | Vẽ sơ đồ, khung giải thích, bộ lọc, chuyển ngôn ngữ, chạy thử pipeline |
| `js/flow3d.js` | Mô phỏng 3D ở đầu trang |

Thường chỉ cần sửa hai file đầu.

## Sửa nội dung

**Pipeline, kinh nghiệm, công cụ:** mở `js/content.js`. Chữ có hai ngôn ngữ được viết là `['tiếng Việt', 'English']`. Hướng dẫn thêm một pipeline nằm ở đầu file.

**Tiêu đề, giới thiệu, liên hệ:** mở `index.html`. Tiếng Việt nằm giữa hai thẻ, tiếng Anh nằm trong `data-en` của cùng thẻ đó:

```html
<h2 data-en="Smaller builds on GitHub">Các dự án nhỏ hơn trên GitHub</h2>
```

Khi đổi email hoặc số điện thoại, sửa đủ ba chỗ trên cùng một dòng: `href`, chữ hiển thị và `data-copy`.

**Màu:** sửa các biến ở đầu `css/styles.css`. Màu có ý nghĩa: xám xanh là nguồn, đồng là dữ liệu thô, bạc là đã làm sạch, vàng là sẵn sàng dùng. Mô phỏng 3D có bảng màu riêng trong `js/flow3d.js` (biến `COLOR`).

Sửa xong, mở lại `index.html` để xem. Nếu các pipeline biến mất, thường là do thiếu dấu phẩy hoặc dấu nháy trong `content.js`: nhấn F12, chọn Console để xem dòng bị lỗi.

## Đưa lên GitHub Pages

1. Tạo một repository công khai (Public) trên GitHub, ví dụ `portfolio`.
2. Chọn **Add file > Upload files**, kéo `index.html`, `README.md` cùng hai thư mục `css` và `js` vào, rồi bấm **Commit changes**. `index.html` phải nằm ngay ở thư mục gốc.
3. Vào **Settings > Pages**. Ở **Source** chọn **Deploy from a branch**, ở **Branch** chọn `main` và `/ (root)`, rồi bấm **Save**.
4. Đợi vài phút. Địa chỉ trang hiện ở đầu mục Pages, có dạng `https://<tên-tài-khoản>.github.io/<tên-repository>/`.

Những lần sau chỉ cần tải file đã sửa lên lại, trang sẽ tự cập nhật.
