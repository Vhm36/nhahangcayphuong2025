# Cây Phượng

Bản chạy thử dựa trên nhánh [feature-auth](https://github.com/Vhm36/nhahangcayphuong2025/tree/feature-auth).

## Chạy local

Cần Node.js 20 trở lên. Từ thư mục dự án, chạy

```sh
node restaurant/server.cjs
```

- [Trang khách](http://127.0.0.1:3100/)
- [Danh sách phòng nghỉ](http://127.0.0.1:3100/rooms)
- [Trang quản trị riêng](http://127.0.0.1:3100/admin)
- [Nguồn ảnh](http://127.0.0.1:3100/credits)

Website thích ứng với điện thoại và hỗ trợ cài dưới dạng ứng dụng web khi trình duyệt hỗ trợ. Giao diện được dựng theo các trang User và Admin trong [file Figma](https://www.figma.com/design/ur9l5oGP4dFugX0zpML98P/nhahangcayphuong).

## Chức năng

Khách xem thực đơn, gửi đơn, đặt bàn, xem chi tiết phòng và gửi yêu cầu đặt phòng theo ngày. Trang quản trị cho phép xem yêu cầu, cập nhật trạng thái và chỉnh danh mục món, phòng. Dữ liệu phát sinh được lưu trong `restaurant/data/` trên máy chạy thử.

Chạy kiểm thử logic bằng `node --test restaurant/domain.test.cjs`.

## Phạm vi

Bản chia sẻ dùng minh họa SVG. Dữ liệu món, phòng và giá là mẫu. Giao diện là bản dựng gần đúng theo Figma, chưa dùng tài nguyên thiết kế gốc. Trang quản trị hiện dành cho bản demo local. Ứng dụng web chưa có bản Android/iOS native.

Backend NestJS gốc được giữ lại trong `backend/`. Bản chạy thử local hoạt động độc lập với backend và cơ sở dữ liệu gốc. Chưa xác minh bản build NestJS do cài đặt phụ thuộc chưa hoàn tất.

