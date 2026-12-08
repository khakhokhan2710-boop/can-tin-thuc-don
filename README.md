# 🍚 Căn Tin Cơm Trưa — Web Lên Thực Đơn & Tính Đồ Đi Chợ

Ứng dụng web chữ to, độ tương phản cao, thiết kế thân thiện cho người lớn tuổi quản lý căn tin cơm trưa hằng ngày.

## Tính năng chính
- **Tab `📋 Lên Thực Đơn`:**
  - Chọn ngày nấu (Hôm nay / Ngày mai / Ngày kia / Chọn lịch).
  - Hỗ trợ 3 kiểu món ăn thực tế:
    1. **Tính theo kg / gram** (mặc định `200g / 1 phần`) — **tính 2 chiều `Số kg ⇄ Số phần`**.
    2. **Tính theo trứng / cái / con** (VD: `2 trứng / phần × 40 phần = 80 trứng`).
    3. **Chỉ ghi tên món** (VD: Cơm tấm, Bánh mì ốp la, Canh bầu).
  - Tự động cộng **Tổng số phần ăn** và **Tổng số kg / trứng cần mua**.
  - **Xuất ảnh PNG sắc nét (1080px)** để tải về gửi Zalo cho người đi chợ (hoặc in bảng thực đơn dán tường).
- **Tab `🍲 Kho Món Quen`:** Lưu sẵn các món hay nấu để chọn bằng 1 chạm.
- **Tab `📊 Lịch Sử & Rà Soát`:** Lọc theo tháng, tìm theo tên món, tổng hợp số phần & số kg, xuất **file Excel (CSV)** tiếng Việt.

## Chạy cục bộ (có lưu dữ liệu)
```bash
npm install
npm start
# Mở http://localhost:8765
```

## Chế độ lưu trữ dữ liệu
- **GitHub Pages (tĩnh):** Chạy trực tiếp trên trình duyệt, tự động lưu lịch sử trên thiết bị.
- **Railway / Render (kèm PostgreSQL):** Chỉ cần kết nối repo này và gắn biến môi trường `DATABASE_URL`, ứng dụng tự động tạo bảng PostgreSQL để đồng bộ dữ liệu nhiều thiết bị.
