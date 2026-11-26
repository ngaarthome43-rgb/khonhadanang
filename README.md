# Kho Nhà Tổng Hợp Đà Nẵng

Trang web tra cứu bất động sản & tin tức thị trường tại Đà Nẵng (tông màu **xanh navy** chủ đạo, chữ và điểm nhấn **vàng gold**) gồm đầy đủ 9 mục:
- **Tin tức**
- **Hải Châu**, **Thanh Khê**, **Sơn Trà**, **Ngũ Hành Sơn**, **Cẩm Lệ**, **Liên Chiểu**, **Hòa Xuân**, **Hòa Vang**

## Cấu trúc tệp đẩy lên GitHub Pages
- `index.html` — Trang chính
- `styles.css` — Giao diện xanh navy & vàng gold
- `data.js` — Dữ liệu sản phẩm và tin tức
- `app.js` — Bộ lọc, tìm kiếm, lưu tin và ký gửi
- `404.html` — Trang báo lỗi tùy chỉnh khi truy cập sai đường dẫn
- `.nojekyll` — Bỏ qua xử lý Jekyll để tải trang tĩnh nhanh nhất
- `.gitignore` — Loại trừ tệp rác hệ thống
- `.github/workflows/deploy.yml` — Tự động deploy lên GitHub Pages khi push lên nhánh `main`

## Cách đẩy lên GitHub Pages và mở trên Chrome

1. Tạo một repository mới trên GitHub (ví dụ: `kho-nha-tong-hop-da-nang`, chế độ **Public**).
2. Mở PowerShell hoặc Terminal tại thư mục dự án này và chạy:
   ```powershell
   git remote add origin https://github.com/<TEN-TAI-KHOAN>/kho-nha-tong-hop-da-nang.git
   git push -u origin main
   ```
3. Trên GitHub, vào **Settings → Pages**:
   - Mục **Source**: chọn **GitHub Actions** (hoặc **Deploy from a branch** → nhánh `main`, thư mục `/ (root)`).
4. Đợi khoảng 30–60 giây để workflow hoàn tất, sau đó mở đường dẫn sau trên **Google Chrome**:
   ```text
   https://<TEN-TAI-KHOAN>.github.io/kho-nha-tong-hop-da-nang/
   ```
