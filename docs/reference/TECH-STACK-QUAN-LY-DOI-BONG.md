# Tech stack — Tool quản lý đội bóng cá nhân

> Cập nhật: 09/12/2026
> Nguyên tắc: **100% miễn phí**, đăng nhập bằng Google, dùng tốt trên điện thoại.

---

## 1. Tech stack

| Nhóm | Công nghệ | Gói / chi phí |
|---|---|---|
| Framework | Next.js 16 (App Router) + TypeScript | Mã nguồn mở |
| Database | Supabase Postgres | Free: 500 MB / project |
| Đăng nhập | Supabase Auth + Google OAuth (Google Cloud Console) | Free |
| Kết nối Supabase | `@supabase/supabase-js`, `@supabase/ssr` | Mã nguồn mở |
| Bảo mật | Row Level Security, `src/proxy.ts`, kiểm tra quyền trong Server Actions | Có sẵn |
| Quản lý schema | Supabase CLI (migrations) | Free |
| Lưu file (nếu cần ảnh cầu thủ) | Supabase Storage | Free: 1 GB |
| Giao diện | Tailwind CSS v4 + shadcn/ui | Mã nguồn mở |
| Bảng dữ liệu | TanStack Table | Mã nguồn mở |
| Biểu đồ | Recharts | Mã nguồn mở |
| Form và kiểm tra dữ liệu | react-hook-form + zod | Mã nguồn mở |
| Ngày giờ | date-fns | Mã nguồn mở |
| Dùng trên điện thoại | PWA (web app manifest, cài lên màn hình chính) | Có sẵn |
| Hosting | Vercel Hobby (kèm cron keepalive) | Free |
| Code và CI | GitHub + GitHub Actions (backup DB hằng tuần) | Free |
| Analytics (tùy chọn) | Vercel Web Analytics | Free (Hobby có hạn mức) |
| Tên miền | `*.vercel.app` hoặc `*.is-a.dev` | Free |

---

## 2. Giới hạn cần nhớ

- **Supabase Free chỉ cho 2 project đang hoạt động.** Tool này là project thứ 2, sau blog.
- **Supabase Free tự tạm dừng project sau 7 ngày không hoạt động.** Đặt cron keepalive trên Vercel để ping DB vài ngày một lần.
- **Supabase Free không có backup tự động.** Dùng GitHub Actions chạy `supabase db dump` hằng tuần.
- **Vercel Hobby chỉ dùng cho mục đích cá nhân, phi thương mại.** Tool quản lý đội nội bộ thì không vấn đề gì.
- **Google OAuth phải bấm "Publish app"** trong Google Auth Platform. Nếu còn ở chế độ Testing, chỉ các email test mới đăng nhập được.

---

## 3. Cấu hình

Các bước cấu hình Google OAuth, Supabase và Vercel làm y hệt **Phần A và Phần E** trong file `HUONG-DAN-TRIEN-KHAI.md` của dự án blog.
