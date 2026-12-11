# Hướng dẫn triển khai website quản trị đội bóng: từ con số 0 đến lúc chạy thật

> Cập nhật: 10/12/2026
> Cách dùng: làm **theo đúng thứ tự** từ Phần A đến Phần H. Mỗi bước có 3 mục: **Làm gì**, **Cách làm**, **Kiểm tra**.
> Phần code do **Claude Code** viết trên máy bạn, dựa theo file `docs/PLAN.md` (chính là `PLAN-doi-bong.md`). Bạn lo tài khoản, cấu hình, kiểm tra và duyệt.
> Bạn đã làm blog nên nhiều bước sẽ quen. Những chỗ **khác với blog** được đánh dấu **⚠️ Khác blog**.

**Tên thống nhất cho toàn bộ dự án: `eakpam-cumgar`.** Tên này dùng chung cho thư mục code, repo GitHub, project Supabase, project Google Cloud, project Vercel, slug đội trên URL và domain `eakpam-cumgar.vercel.app`.

Các chỗ giữ chỗ còn lại cần thay bằng giá trị thật:

| Giữ chỗ | Thay bằng |
|---|---|
| `<Ten Doi>` | Tên hiển thị của đội, có dấu, sửa lại được trong Cài đặt (ví dụ `Ea Kpam Cư M'gar`) |
| `<email-owner>` | Email Google của bạn |
| `<project-ref-eakpam-cumgar>` | Mã project ref Supabase lấy ở bước A1 |
| `<username>` | Username GitHub của bạn |

---

## Mục lục

- [Tổng quan & checklist](#tổng-quan--checklist)
- [Phần A — Tài khoản & dịch vụ](#phần-a--tài-khoản--dịch-vụ)
- [Phần B — Khởi tạo dự án trên máy](#phần-b--khởi-tạo-dự-án-trên-máy)
- [Phần C — Làm việc với Claude Code](#phần-c--làm-việc-với-claude-code)
- [Phần D — 10 Phase phát triển](#phần-d--10-phase-phát-triển)
- [Phần E — Deploy lên Vercel](#phần-e--deploy-lên-vercel)
- [Phần F — Backup & chống Supabase tạm dừng](#phần-f--backup--chống-supabase-tạm-dừng)
- [Phần G — Đưa đội vào dùng](#phần-g--đưa-đội-vào-dùng)
- [Phần H — Vận hành hằng tuần](#phần-h--vận-hành-hằng-tuần)
- [Phụ lục — Lỗi thường gặp](#phụ-lục--lỗi-thường-gặp)

---

## Tổng quan & checklist

| # | Việc | Ai làm | Thời gian ước tính |
|---|---|---|---|
| A | Tạo project Supabase thứ 2, Google OAuth client mới, chuẩn bị logo + danh sách cầu thủ | Bạn | 45–60 phút |
| B | Tạo dự án Next.js, kết nối Supabase CLI, đẩy lên GitHub (**private**) | Bạn | 30 phút |
| C | Khởi động Claude Code | Bạn | 5 phút |
| D | Phase 0 → 8 (Phase 9 để sau) | Claude Code viết code, bạn duyệt | 4–6 tuần (buổi tối) |
| E | Deploy Vercel | Bạn | 30 phút |
| F | Backup + keepalive | Claude Code viết, bạn cấu hình secret | 20 phút |
| G | Nhập dữ liệu đội, gửi link cho anh em | Bạn | 1 buổi |
| H | Nhập trận sau mỗi buổi đá | Bạn + các Admin | 90 giây/trận |

**Chi phí vận hành:** 0 đồng (Supabase Free, Vercel Hobby, GitHub Free). Claude Code dùng gói Claude trả phí bạn đang có.

Checklist tổng:

- [ ] A1 Project Supabase `eakpam-cumgar`
- [ ] A2 Google OAuth Client mới
- [ ] A3 Bật Google trên Supabase
- [ ] A4 Chuẩn bị dữ liệu đội
- [ ] B1–B5 Dự án local + GitHub private + Supabase CLI
- [ ] C Claude Code
- [ ] Phase 0 → 8
- [ ] E Deploy
- [ ] F Backup + keepalive
- [ ] G Đưa đội vào dùng

---

## Phần A — Tài khoản & dịch vụ

> Node.js, Git, VS Code, tài khoản GitHub và Vercel đã có từ blog, không cần làm lại.

### A1. Tạo project Supabase thứ 2

**Làm gì:** tạo database riêng cho đội bóng.

**Cách làm:**
1. supabase.com → chọn Organization đang chứa blog → **New project**.
   - Name: `eakpam-cumgar`
   - Database password: **Generate**, lưu vào trình quản lý mật khẩu.
   - Region: **Southeast Asia (Singapore)**.
2. Lấy **Project URL**, **Project ref** và **Publishable key** (`sb_publishable_...`) như blog.
3. **⚠️ Khác blog:** Supabase Free chỉ cho **2 project đang hoạt động**. Blog + đội bóng là đủ 2 slot. Muốn thử project thứ 3 thì phải pause một project.
4. **⚠️ Khác blog:** project tạo sau 30/05/2026 có thể yêu cầu khai báo rõ bảng nào được public qua Data API. Claude Code sẽ xử lý trong migration (quy tắc số 5 trong PLAN). Bạn chỉ cần biết để không bất ngờ nếu Table Editor có cảnh báo về "exposed tables".

**Kiểm tra:** Dashboard có 2 project, project mới ở trạng thái *Healthy*.

---

### A2. Tạo Google OAuth Client mới

**Làm gì:** cho Admin đăng nhập bằng Google.

**⚠️ Khác blog:** nên tạo **Google Cloud project riêng** tên `eakpam-cumgar`. Khi đó màn hình đồng ý của Google hiện tên đội thay vì tên blog.

**Cách làm:**
1. console.cloud.google.com → **New Project** → `eakpam-cumgar`.
2. **Google Auth Platform:**
   - **Branding:** App name `<Ten Doi>`, support email và developer contact là email của bạn. Có thể upload logo đội (không bắt buộc).
   - **Audience:** External.
   - **Data access:** chỉ `openid`, `userinfo.email`, `userinfo.profile`.
3. **Clients → Create client:** Web application.
   - Authorized JavaScript origins: `http://localhost:3000`
   - Authorized redirect URIs: `https://<project-ref-eakpam-cumgar>.supabase.co/auth/v1/callback`
4. **Audience → Publish app.** Bắt buộc, nếu không thì các Admin khác không đăng nhập được.

**Kiểm tra:** có Client ID + Client Secret mới; trạng thái app là *In production*.

---

### A3. Bật Google trên Supabase

**Cách làm:** giống blog. Authentication → Sign In / Providers → Google → Enable → dán Client ID/Secret. URL Configuration: Site URL `http://localhost:3000`, Redirect URLs `http://localhost:3000/**`.

**Kiểm tra:** Provider Google *Enabled*.

---

### A4. Chuẩn bị dữ liệu đội

**Làm gì:** gom sẵn dữ liệu thật để test ngay từ Phase 2–3.

**Cách làm:** chuẩn bị:
1. **Logo đội:** PNG nền trong suốt, tối thiểu 512×512px.
2. **Màu áo chính / phụ** (mã hex nếu biết, không thì chụp ảnh áo).
3. **Danh sách cầu thủ** trong Google Sheets/Excel với các cột `Tên | Tên thi đấu | Số áo | Năm sinh | Vị trí (GK/DF/MF/FW) | Chân thuận | Ngày gia nhập`.
4. **Tài khoản nhận tiền quỹ:** ngân hàng, số tài khoản, tên chủ tài khoản (dùng cho VietQR).
5. **Email Google của các Admin khác** (người thu quỹ, đội trưởng…).
6. (Tùy chọn) Kết quả 3–5 trận gần nhất để nhập thử.

**Kiểm tra:** có đủ 6 mục trong một thư mục trên máy.

---

## Phần B — Khởi tạo dự án trên máy

### B1. Tạo dự án Next.js

```bash
cd ~/Projects
npx create-next-app@latest eakpam-cumgar --typescript --tailwind --app --src-dir --eslint --import-alias "@/*"
cd eakpam-cumgar
npm run dev
```
**Kiểm tra:** `http://localhost:3000` thấy trang mặc định.

### B2. Đặt file kế hoạch và biến môi trường

1. Tạo `docs/` → chép **`PLAN-doi-bong.md`** thành `docs/PLAN.md`, chép file hướng dẫn này thành `docs/HUONG-DAN-TRIEN-KHAI.md`. Chép thêm 2 file gốc của bạn (`football_club_management_spec.md`, `TECH-STACK-QUAN-LY-DOI-BONG.md`) vào `docs/reference/`.
2. Tạo `.env.local`:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://<project-ref-eakpam-cumgar>.supabase.co
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_xxxxxxxx
   NEXT_PUBLIC_SITE_URL=http://localhost:3000
   NEXT_PUBLIC_DEFAULT_TEAM_SLUG=eakpam-cumgar
   CRON_SECRET=<chuoi-ngau-nhien-dai>
   ```
   Tạo `CRON_SECRET`: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`
3. Chép logo vào `docs/assets/logo.png` để Claude Code dùng làm dữ liệu test.

**Kiểm tra:** `git status` không thấy `.env.local`.

### B3. Kết nối Supabase CLI

```bash
npx supabase login
npx supabase init
npx supabase link --project-ref <project-ref-eakpam-cumgar>
```
**⚠️ Khác blog:** CLI có thể còn nhớ project blog. Chạy `npx supabase projects list` để chắc chắn bạn link đúng project mới (có dấu ● ở project đang link).

**Kiểm tra:** `npx supabase migration list --remote` không báo lỗi (hỏi database password thì nhập mật khẩu ở A1).

**⚠️ Supabase CLI 3.x:** các lệnh database (`migration list`, `db push`, `db dump`, `gen types`…) mặc định chạy vào **local stack** (cần Docker). Dự án này không dùng local stack, nên khi CLI in `Target: local stack ...` thì thêm `--remote` (hoặc `--linked` tùy lệnh). Dòng `Target:` cũng giúp xác nhận đang trỏ đúng project `eakpam-cumgar`.

### B4. Đẩy code lên GitHub (private)

1. github.com → **New repository** → `eakpam-cumgar` → **⚠️ Private** (dữ liệu backup chứa tên và công nợ của anh em; ngoài ra GitHub tự tắt workflow chạy theo lịch trên repo **public** sau 60 ngày không hoạt động).
2. ```bash
   git add .
   git commit -m "chore: initial Next.js app with plan docs"
   git branch -M main
   git remote add origin https://github.com/<username>/eakpam-cumgar.git
   git push -u origin main
   ```

### B5. Deploy thử ngay

Làm **Phần E1–E2** luôn để mỗi lần push là có bản chạy thật.

---

## Phần C — Làm việc với Claude Code

```bash
cd ~/Projects/eakpam-cumgar
claude
```

Quy trình mỗi Phase giống hệt blog:
1. Dán prompt của phase.
2. Phase lớn (0, 3, 5, 6): nhấn `Shift + Tab` vào **Plan mode**, đọc kế hoạch rồi mới cho code.
3. Đọc kỹ lệnh trước khi cho phép, đặc biệt `supabase db push`.
4. Chạy `npm run dev`, làm theo checklist **Kiểm tra**. **Test trên điện thoại thật** (cùng Wi-Fi: mở `http://<IP-máy-tính>:3000`).
5. Chưa đạt thì mô tả cụ thể: "Trên iPhone, nút + ghi bàn quá nhỏ, khó bấm".
6. Đạt thì nói "commit and push".
7. `/clear` trước khi sang phase mới.

Mẹo riêng cho dự án này:
- Sau Phase 0, gõ `/init` để tạo `CLAUDE.md`. Thêm tay 3 dòng: "UI text is bilingual (vi default, en) via next-intl; never hard-code UI strings, add every key to both messages/vi.json and messages/en.json", "Money is integer VND", "Always test on 375px width".
- Sau Phase 0, 2, 3, 4 hỏi thêm: `Review RLS policies and server actions for security issues`.

---

## Phần D — 10 Phase phát triển

> Mỗi phase gồm: **Mục tiêu** · **Bạn chuẩn bị** · **Prompt gửi Claude Code** · **Kiểm tra**.

---

### Phase 0 — Foundation

**Mục tiêu:** cài thư viện, kết nối Supabase, đăng nhập Google, bảo vệ `/admin`, tạo toàn bộ database.

**Bạn chuẩn bị:** A1–A3, B1–B3 xong.

**Prompt:**
```
Read docs/PLAN.md carefully. This is the full plan for my football club
management website. Start with Phase 0 only. Follow the working rules in section 0:
check the latest docs for Next.js 16, @supabase/ssr and Supabase CLI before coding,
use src/proxy.ts (not middleware.ts), and check whether this new Supabase project
needs explicit Data API grants for tables.

Do:
- Install packages from section 2, init shadcn/ui, set up Vitest with one sample test
- Supabase browser/server clients, proxy.ts session refresh and /admin guard,
  /auth/callback, /admin/login with Google sign-in, sign-out button
- requireTeamAdmin(teamSlug) in src/lib/auth.ts (server-only)
- One SQL migration with everything in section 5: enums, tables, indexes,
  permission functions, RLS policies, RPC functions (save_match_sheet, set_payment,
  team_leaderboard, player_profile_stats, team_billing), storage bucket
  "team-assets" with policies, trigger preventing removal of the last owner,
  and seed data. Replace OWNER_EMAIL_HERE with <email-owner>,
  TEAM_NAME_HERE with <Ten Doi>. The default team slug is eakpam-cumgar
  and the package name in package.json is eakpam-cumgar.
- Show me the migration before running `npx supabase db push`.
- A temporary /admin/[team] page that just says "Xin chào Admin <email>".
When done: build + lint + test, commit, then stop and summarize.
```

**Kiểm tra:**
- [ ] `npm run dev` chạy; `/` chuyển tới `/eakpam-cumgar` (có thể là trang trống/404 tạm).
- [ ] Mở `/admin` ở cửa sổ ẩn danh → bị chuyển tới `/admin/login`.
- [ ] Đăng nhập bằng `<email-owner>` → vào được `/admin/eakpam-cumgar`, thấy lời chào.
- [ ] Đăng nhập bằng một email Google **khác** → thấy "Bạn chưa có quyền quản trị đội này".
- [ ] Supabase → Table Editor: đủ 12 bảng, tất cả có **RLS enabled**.
- [ ] Storage có bucket `team-assets`.
- [ ] SQL Editor chạy `select * from team_billing('<id-đội>')` không lỗi.
- [ ] Gõ `/init` tạo `CLAUDE.md`.

---

### Phase 1 — Design system "BAZAN"

**Mục tiêu:** bộ nhận diện cà phê, voi, đất đỏ, hiện đại và chuyên nghiệp.

**Bạn chuẩn bị:** (tùy chọn) 2–3 website hoặc bao bì cà phê đặc sản bạn thấy đẹp, chụp màn hình bỏ vào `docs/assets/inspiration/`.

**Prompt:**
```
Phase 1: build the design system "BAZAN" from docs/PLAN.md section 3.
It must feel modern, distinctive and professional, like specialty coffee packaging
meets a pro club matchday programme. Avoid any generic template look.
(If docs/assets/inspiration/ has images, use them as mood reference.)

Include:
- Tailwind v4 theme tokens for all colors in 3.1, light (default) and "Espresso"
  dark theme without flash
- next/font: Bricolage Grotesque, Be Vietnam Pro, Barlow Condensed, all with the
  vietnamese subset (verify it exists; tell me if not)
- Public layout for /[team]: header with team logo + name + nav
  (Trang chủ, Trận đấu, Đội hình, Thống kê, Công nợ, Chiến thuật, Áo đấu /
  Home, Matches, Squad, Stats, Dues, Tactics, Kits),
  mobile bottom navigation with 5 main items, footer "Rang xay tại Ea Kpam · Cư M'gar"
- Admin layout: compact, high contrast, big touch targets
- Original SVG components: ThoCamBand, ElephantMascot (4 poses: waiting, lost,
  celebrating, sleeping), KitShirt (5 patterns, number + name), BeanCounter,
  FootprintStepper, PaidStamp, DaQuyBurst, OriginCard (static props for now)
- Loading "Đang pha phin…", empty states, global 404 "Voi đi lạc rồi…"
- Restyle shadcn components (button, input, card, dialog, sheet, switch, tabs, toast)
- i18n with next-intl WITHOUT i18n routing (check its latest docs for Next.js 16):
  locales vi (default) and en, locale read from cookie NEXT_LOCALE in
  src/i18n/request.ts, URLs unchanged; messages/vi.json + messages/en.json for
  ALL UI strings (no hard-coded text); move the Phase 0 strings there too;
  <html lang> follows the locale; date-fns locale vi/enUS
- LanguageSwitcher (VI / EN) in the public header, mobile menu and admin layout;
  a Server Action sets the cookie (1 year) then router.refresh()
- Vitest test: vi.json and en.json have exactly the same keys
- Hidden page /[team]/_styleguide showing every component in both themes
  and both languages
Respect prefers-reduced-motion. Then build + lint + test, commit, stop and summarize.
```

**Kiểm tra:**
- [ ] `/eakpam-cumgar/_styleguide` hiển thị đủ component, chữ tiếng Việt có dấu đúng font (thử "Đắk Lắk, Buôn Đôn, Nguyễn Ưng").
- [ ] KitShirt đổi màu/hoa văn đúng; số áo dễ đọc.
- [ ] Đổi theme không nháy trắng.
- [ ] Bấm EN → toàn bộ chữ giao diện (public và admin) chuyển sang tiếng Anh, URL không đổi; tải lại trang vẫn giữ EN. Bấm VI quay lại tiếng Việt.
- [ ] Ở 375px, chữ tiếng Anh/Việt dài không làm vỡ nút và thanh điều hướng.
- [ ] Ở 375px không tràn ngang; thanh điều hướng dưới dễ bấm bằng ngón cái.
- [ ] Đem điện thoại ra ngoài trời (hoặc tăng độ sáng tối đa): chữ vẫn đọc rõ.
- [ ] Bạn thấy "đúng chất quê mình" mà không bị rối. Chưa ưng thì yêu cầu sửa ngay ở phase này, đừng để sau.

---

### Phase 2 — Club Hub & Squad

**Mục tiêu:** cài đặt đội, nhiều Admin, danh sách cầu thủ, trang chủ CLB.

**Bạn chuẩn bị:** dữ liệu ở A4 (logo, màu, danh sách cầu thủ, tài khoản ngân hàng, email Admin khác).

**Prompt:**
```
Phase 2: Club Hub and Squad (docs/PLAN.md sections 1, 4, 5).
Admin:
- /admin/[team]/settings: team name, short name, motto, founded year, home city,
  logo upload (compress with browser-image-compression, keep transparency,
  upload to team-assets/{team_id}/logo/), primary/secondary colors with live
  KitShirt preview, VietQR bank info (bank picker with BIN codes), defaults
  (field type, default kit, rounding step 1000/5000/10000/none)
- Admin management section (owners only): list admins, add by email (lowercased),
  remove, change role; cannot remove the last owner; show clear error messages
- /admin/[team]/seasons: CRUD seasons
- /admin/[team]/players: list as cards with search and status filter, create/edit
  (full name, display name, jersey number, birth year, position, foot, status,
  joined date, avatar upload), live warning when jersey number is already used
  by a non-left player, "Rời đội" sets status left + left_on but keeps history,
  hard delete only allowed if the player has no matches
- Bulk import: paste rows copied from Google Sheets (tab separated) with a preview
  table before saving
- Every server action: requireTeamAdmin + zod validation + revalidatePath + audit_log
Public:
- /[team] Club Hub: logo, name, motto, ThoCamBand, pinned announcements (empty
  state for now), last match card placeholder, squad count, top scorers placeholder
- /[team]/squad: grid of compact OriginCards, filter by position and status,
  "Đã rời đội" hidden by default
Then build + lint + test, commit, stop and summarize with a short security review.
```

**Bạn làm thêm:** vào `/admin/eakpam-cumgar/settings` nhập thông tin thật, upload logo. Import danh sách cầu thủ bằng cách copy từ Google Sheets.

**Kiểm tra:**
- [ ] Logo hiện ở header và trang chủ, không bị nền trắng.
- [ ] Thêm cầu thủ trùng số áo → có cảnh báo, không lưu được.
- [ ] Import 20 cầu thủ từ Sheets thành công.
- [ ] Thêm email Admin thứ 2 → người đó đăng nhập vào được trang quản trị.
- [ ] Admin thường (không phải owner) **không** thấy phần quản lý Admin.
- [ ] Thử xóa owner cuối cùng → bị chặn.
- [ ] Mở `/eakpam-cumgar` bằng cửa sổ ẩn danh → xem được, **không** thấy email Admin ở đâu cả.

---

### Phase 3 — Phiếu trận 1 trang (phase quan trọng nhất)

**Mục tiêu:** nhập xong một trận (điểm danh, ghi bàn, chia tiền, đánh dấu đã đóng) trong 60–90 giây.

**Bạn chuẩn bị:** số liệu 1–2 trận thật gần đây (ai đi, ai ghi bàn, tổng tiền).

**Prompt:**
```
Phase 3: the one-page Match Sheet, exactly as described in docs/PLAN.md section 7.
This is the most important screen of the product: optimise for speed on a phone,
one-handed use, big touch targets, minimal typing.
- Routes /admin/[team]/matches/new and /admin/[team]/matches/[id]/edit
- 5 blocks on one scrolling page + FootprintStepper + sticky bottom bar with
  summary and "Lưu & khóa sổ"
- Smart defaults (today 19:00, last field type and kit, season by date),
  opponent autocomplete from previous matches, internal match mode with sides A/B
- Attendance chips sorted by jersey or by frequency (last 10 matches),
  select all / clear, quick guest add
- Goals with BeanCounter, opponent own goals row, soft mismatch warning, MVP picker
- Billing: total or split breakdown, money input parser in src/lib/money.ts
  ("450", "450k", "1tr2", "1.200.000"), quick chips, per-person override,
  "Miễn" and "½" shortcuts, paid switch per row, surplus/shortfall display
- src/lib/billing.ts split algorithm with thorough Vitest tests (rounding steps,
  overrides, zero participants, overrides exceeding total, guests)
- Implement/finish RPC save_match_sheet in a new migration (single transaction,
  keep participant ids on edit, audit_log diff)
- localStorage draft with resume prompt, clear error and keep draft when offline
- After save: DaQuyBurst + celebrating elephant, redirect to match report
  (a simple placeholder page is fine; the full report is Phase 4)
- Admin dashboard /admin/[team]: big "Nhập trận mới" button, last 5 matches
  with edit links
Then build + lint + test, commit, stop and summarize.
```

**Kiểm tra (trên điện thoại thật):**
- [ ] Bấm đồng hồ: nhập một trận 14 người, 3 người ghi bàn, tiền sân 1.200.000đ → xong trong **≤ 90 giây**.
- [ ] 1.200.000đ / 14 người, làm tròn 1.000đ → 86.000đ/người, hiển thị dư 4.000đ.
- [ ] Đặt thủ môn "Miễn" → số tiền những người còn lại tự tính lại.
- [ ] Thêm khách mời "Anh Tuấn (bạn Hùng)" → có trong bảng chia tiền, **không** xuất hiện trong danh sách cầu thủ.
- [ ] Tổng bàn khác tỷ số → có cảnh báo vàng, vẫn lưu được.
- [ ] Đang nhập thì tắt Wi-Fi → bấm Lưu → báo lỗi, dữ liệu còn nguyên. Bật mạng lại, lưu thành công.
- [ ] Đóng tab giữa chừng, mở lại → hỏi tiếp tục bản nháp.
- [ ] Sửa trận đã lưu → trạng thái "đã đóng" của mọi người không bị mất.
- [ ] Đá nội bộ: chia phe, tỷ số theo phe.

---

### Phase 4 — Match Center & Công nợ

**Mục tiêu:** cả đội tra cứu được trận đấu và công nợ; quét QR để chuyển khoản.

**Prompt:**
```
Phase 4: Match Center and Billing (docs/PLAN.md sections 4 and 5.3).
- /[team]/matches: list grouped by month, match cards (date, opponent or
  "Nội bộ", score with W/D/L color, field type, attendance count),
  filters by season/year, type and result, pagination or infinite scroll
- /[team]/matches/[id] Match Report: big scoreline, kit, participants with
  jersey + goals (bean icons), MVP badge, guests marked, lineup placeholder,
  billing table with PaidStamp and per-person VietQR button
- src/lib/vietqr.ts: build the img.vietqr.io quick link (check vietqr.io docs)
  with amount and transfer note "<Tên> <dd/MM>" (strip Vietnamese accents in the
  note); show QR in a bottom sheet with bank info and a "Sao chép số tài khoản" button
- /[team]/billing: implement team_billing; per-player rows with total due /
  paid / outstanding, sort by outstanding, expand to per-match details,
  "Trả hết" QR for the full outstanding amount, guests in a separate group,
  team totals at the top
- /admin/[team]/billing: filter unpaid, mark paid individually or in bulk
  (set_payment RPC), optional note ("tiền mặt", "CK"), audit_log
- Club Hub: real last match card and total outstanding
Then build + lint + test, commit, stop and summarize.
```

**Kiểm tra:**
- [ ] Mở QR bằng app ngân hàng → đúng số tài khoản, đúng số tiền, đúng nội dung.
- [ ] Đánh dấu đã đóng ở admin → trang `/billing` public cập nhật ngay.
- [ ] Tổng công nợ ở trang chủ = tổng cột "còn nợ" ở `/billing`.
- [ ] Lọc "Thua" ở nhật ký trận → chỉ còn các trận thua (không có trận nội bộ).

---

### Phase 5 — Thống kê & Hồ sơ cầu thủ

**Mục tiêu:** bảng xếp hạng thi đua và "thẻ cầu thủ" chuyên nghiệp.

**Bạn chuẩn bị:** nhập thêm 5–10 trận (thật hoặc nhờ Claude Code tạo seed) để số liệu có ý nghĩa.

**Prompt:**
```
Phase 5: Stats and Player Profile (docs/PLAN.md sections 5.3 and 8).
- Finish RPCs team_leaderboard and player_profile_stats in a new migration
  (attendance formula from section 5.3, internal matches excluded from W/D/L,
  longest scoring streak, best single-match tally, field type distribution)
- src/lib/stats.ts helpers + Vitest tests that compare against a hand-computed
  fixture
- Time filter component (Toàn thời gian / Năm / Mùa giải) synced to the URL
  query string, shared by /stats and player profile
- /[team]/stats: podium for top scorers (daquy highlight), tabs for
  Ghi bàn, Ra sân, Chuyên cần, Hiệu suất (min. 3 matches), MVP; mobile cards,
  desktop table
- /[team]/players/[id]: full OriginCard, stat tiles, Recharts (goals per month,
  field type donut), match log, finance block with PaidStamps and VietQR for
  the outstanding total, hat-trick/poker badges
- Club Hub: real top 3 scorers of the current season
- Write a seed SQL with 12 matches for local testing (do not push it to prod)
Then build + lint + test, commit, stop and summarize.
```

**Kiểm tra:**
- [ ] Chọn 1 cầu thủ, đếm tay số trận / bàn / chuyên cần → khớp với web.
- [ ] Cầu thủ mới gia nhập tháng trước → chuyên cần chỉ tính từ ngày gia nhập.
- [ ] Đổi bộ lọc sang một mùa giải → mọi con số thay đổi, URL có tham số để gửi link.
- [ ] Hồ sơ ở 375px trông như một "thẻ cầu thủ" thật sự.

---

### Phase 6 — Bảng chiến thuật

**Mục tiêu:** xếp đội hình nhanh trước giờ bóng lăn, gắn sơ đồ vào trận.

**Prompt:**
```
Phase 6: Tactical Board (docs/PLAN.md section 9).
- src/lib/formations.ts with the 6 formations, translated labels (vi/en keys), x/y coordinates,
  position groups; Vitest tests (slot counts: 5, 7, 11; unique keys)
- Pitch component styled as coffee-farm grass rows, responsive (portrait on mobile),
  slots render KitShirt with number + name using the selected kit
- @dnd-kit with pointer + touch sensors: drag from roster to slot, slot to slot
  swaps, drag to bench; also tap-player-then-tap-slot as an alternative
- Tap an empty slot to type a jersey number: auto-match active player, otherwise
  keep number only
- Roster source toggle: whole squad / only this match's participants
- Change formation within the same field type keeps players in order,
  overflow goes to bench
- /admin/[team]/tactics: list, create, duplicate, save as template, attach to a match
- Match Sheet: enable "Nhập từ sơ đồ chiến thuật" (prefill attendance from a lineup)
- Match Report and /[team]/tactics/[id]: read-only board
- Player profile: "Dấu ấn chiến thuật" mini-pitch heatmap of most-played slots
Then build + lint + test, commit, stop and summarize.
```

**Kiểm tra:**
- [ ] Trên điện thoại: xếp đủ sân 7 (2-3-1) trong < 1 phút, kéo thả không bị cuộn trang lung tung.
- [ ] Gõ số áo 10 vào một slot → hiện đúng tên cầu thủ số 10.
- [ ] Đổi 4-3-3 → 4-4-2 → không mất ai, người thừa xuống dự bị.
- [ ] Tạo trận mới → "Nhập từ sơ đồ" → danh sách điểm danh tự tick đúng.
- [ ] Match Report hiện sơ đồ của trận đó.

---

### Phase 7 — Kit Room, Bảng tin, Ảnh chia sẻ, PWA

**Mục tiêu:** hoàn thiện bản sắc CLB và gửi kết quả lên nhóm Zalo.

**Bạn chuẩn bị:** ảnh các mẫu áo (nếu có); file font `BeVietnamPro-Regular.ttf` và `BeVietnamPro-Bold.ttf` (Claude Code có thể tự tải từ Google Fonts nếu mạng cho phép).

**Prompt:**
```
Phase 7: Kit Room, Announcements, Share images, PWA.
- /admin/[team]/kits CRUD (name, kind, season label, 3 colors, pattern,
  optional photo, description, order, set as team default) with live KitShirt preview
- /[team]/kits: gallery grouped by season, kit detail sheet
- /admin/[team]/announcements CRUD with pin; Club Hub shows pinned ones
  (fixed schedule, venue, fund rules)
- Share images with next/og ImageResponse, 1080x1350, embedding Be Vietnam Pro
  .ttf from src/assets/fonts so Vietnamese renders correctly; each og route accepts
  ?lang=vi|en and renders its text in that language:
  match result card (logo, score, scorers with beans, MVP, date, ThoCamBand),
  lineup card (pitch + KitShirts), player OriginCard, billing summary
  (who still owes, total)
- ShareButton passes the current language to the og URL; Web Share API with the image file (navigator.share with files)
  and fallback to download + copy link
- app/manifest.ts (name, short_name, theme color espresso, background cream,
  display standalone, start_url /<default team>), icons 192/512/maskable with the
  elephant mark; apple-touch-icon
- robots.ts: disallow /admin and /api
Then build + lint + test, commit, stop and summarize.
```

**Kiểm tra:**
- [ ] Bấm "Chia sẻ" ở Match Report trên điện thoại → chọn Zalo → ảnh gửi đi có tiếng Việt đúng dấu, logo đội rõ nét.
- [ ] Chuyển sang EN rồi chia sẻ → ảnh có chữ tiếng Anh; nội dung Admin nhập (tên cầu thủ, ghi chú) giữ nguyên.
- [ ] Android Chrome / iPhone Safari → "Thêm vào màn hình chính" → mở lên như app, không có thanh địa chỉ.
- [ ] Mẫu áo mặc định thay đổi → KitShirt ở bảng chiến thuật và hồ sơ đổi theo.

---

### Phase 8 — Ship

**Mục tiêu:** cron, backup, rà soát bảo mật, hiệu năng.

**Prompt:**
```
Phase 8: Ship.
- /api/cron/keepalive checking Authorization: Bearer CRON_SECRET, running a light
  query; vercel.json cron "0 3 */3 * *" (Hobby allows at most once per day;
  check the current Vercel docs since Cron Jobs are moving to Schedules)
- .github/workflows/backup.yml: weekly (Sunday 20:00 UTC) supabase db dump
  of schema and data using secret SUPABASE_DB_URL, upload as workflow artifact
  with 30-day retention, plus workflow_dispatch for manual runs
- @vercel/analytics
- Full security review: every table has RLS, every admin server action calls
  requireTeamAdmin, no admin emails exposed to anon, storage policies scoped by team
  folder; write the result to docs/SECURITY-REVIEW.md
- Production build, fix Lighthouse mobile issues (fonts, CLS, image sizes,
  accessible labels, contrast), target >= 90 on /[team], /[team]/matches/[id],
  /[team]/players/[id]
- README.md: setup, env vars, how to add an admin, how to restore a backup
Then build + lint + test, commit, stop and summarize, including what I need to
configure manually on Vercel and GitHub.
```

**Kiểm tra:** xem Phần E và F.

---

### Phase 9 — Đa đội (làm sau khi đội đã dùng ổn định 1–2 tháng)

**Prompt:**
```
Phase 9: Multi-team (docs/PLAN.md section 11).
- Platform admins can create a team (slug validation, reserved slugs) and become owner
- Team switcher in the admin header listing teams the user administers
- "/" shows a team picker when more than one team exists, otherwise redirects
  to NEXT_PUBLIC_DEFAULT_TEAM_SLUG
- Verify data isolation: an admin of team A cannot read drafts or write anything
  in team B (add a script or test that proves it)
Then build + lint + test, commit, stop and summarize.
```

---

## Phần E — Deploy lên Vercel

### E1. Import dự án
Vercel → **Add New… → Project** → chọn repo `eakpam-cumgar` (vì repo private, có thể phải cấp thêm quyền cho Vercel GitHub App) → **Import**.

### E2. Biến môi trường (Production + Preview)

| Key | Giá trị |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | như `.env.local` |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | như `.env.local` |
| `NEXT_PUBLIC_SITE_URL` | `https://eakpam-cumgar.vercel.app` |
| `NEXT_PUBLIC_DEFAULT_TEAM_SLUG` | `eakpam-cumgar` |
| `CRON_SECRET` | như `.env.local` |

**Deploy.**

### E3. Cập nhật Supabase & Google cho domain Vercel
1. Supabase → URL Configuration → Site URL `https://eakpam-cumgar.vercel.app`, Redirect URLs thêm `https://eakpam-cumgar.vercel.app/**`.
2. Google Cloud → OAuth Client → Authorized JavaScript origins thêm `https://eakpam-cumgar.vercel.app`.

### E4. Kiểm tra production
- [ ] Mở `https://eakpam-cumgar.vercel.app` bằng điện thoại 4G (không Wi-Fi) → vào thẳng trang đội.
- [ ] Admin đăng nhập Google được; Admin thứ 2 cũng đăng nhập được.
- [ ] Ẩn danh vào `/admin` → bị chặn.
- [ ] Vercel → Settings → Cron Jobs thấy job keepalive.
- [ ] Lighthouse mobile ≥ 90.

**Về tên miền:** `*.vercel.app` là đủ và miễn phí. Nếu muốn dùng tên miền đẹp hơn, đọc kỹ quy định của nhà cung cấp subdomain miễn phí trước. Ví dụ is-a.dev chủ yếu dành cho trang cá nhân của lập trình viên, nên chưa chắc chấp nhận trang của đội bóng.

---

## Phần F — Backup & chống Supabase tạm dừng

### F1. Keepalive
Vercel gọi `/api/cron/keepalive` 3 ngày/lần. **Kiểm tra:** Vercel → Cron Jobs → **Run** → log trả `{ ok: true }`.

Thực tế, nếu tuần nào đội cũng đá và có người mở web thì project sẽ không bị pause. Cron là lớp bảo hiểm cho mùa nghỉ (Tết, mưa dài ngày).

### F2. Backup hằng tuần
1. Supabase (project đội bóng) → **Connect** → **Session pooler** → copy chuỗi kết nối, thay mật khẩu DB.
2. GitHub repo `eakpam-cumgar` → Settings → Secrets and variables → Actions → `SUPABASE_DB_URL`.
3. Actions → workflow backup → **Run workflow**.

**Kiểm tra:** chạy xanh, có artifact. Mỗi tháng tải một bản về máy cất riêng (artifact chỉ giữ 30 ngày).

---

## Phần G — Đưa đội vào dùng

1. **Nhập dữ liệu nền:** cài đặt đội, logo, mẫu áo, cầu thủ, mùa giải hiện tại.
2. **Nhập bù 3–5 trận gần nhất** để trang thống kê có số liệu ngay ngày ra mắt.
3. **Thêm Admin:** người thu quỹ và đội trưởng. Hướng dẫn họ đăng nhập ở `/admin/login`.
4. **Ghim thông báo:** lịch đá cố định, địa chỉ sân, quy định chia tiền.
5. **Gửi link vào nhóm Zalo** kèm ảnh chia sẻ kết quả trận gần nhất. Hướng dẫn anh em "Thêm vào màn hình chính".
6. **Thu góp ý** sau 2 tuần, gom lại thành danh sách rồi đưa cho Claude Code sửa một lượt.

---

## Phần H — Vận hành hằng tuần

| Khi nào | Việc |
|---|---|
| Trước trận | (Tùy chọn) Xếp sơ đồ ở `/admin/<team>/tactics`, chia sẻ ảnh đội hình lên nhóm |
| Ngay sau trận, tại sân | `/admin/<team>` → **Nhập trận mới** → điểm danh, ghi bàn, chia tiền, tick người đã đóng → **Lưu** → chia sẻ ảnh kết quả |
| Trong tuần | Người thu quỹ tick "Đã đóng" khi nhận chuyển khoản. Cuối tuần gửi ảnh công nợ lên nhóm |
| Hằng tháng | Kiểm tra backup chạy xanh, tải một bản về máy; xem dung lượng Storage |
| Đầu mùa / giải mới | Tạo mùa giải mới ở `/admin/<team>/seasons` |
| 2–3 tháng | Nhờ Claude Code: `update dependencies safely, run build and tests, fix breaking changes` |

---

## Phụ lục — Lỗi thường gặp

| Triệu chứng | Nguyên nhân thường gặp | Cách xử lý |
|---|---|---|
| `redirect_uri_mismatch` | Redirect URI trên Google vẫn là project ref của blog | Phải là `https://<project-ref-eakpam-cumgar>.supabase.co/auth/v1/callback` |
| Admin thứ 2 không đăng nhập được | App OAuth còn chế độ Testing | Google Auth Platform → Audience → Publish app |
| Đăng nhập được nhưng báo "chưa có quyền" | Email trong `team_admins` gõ sai hoặc viết hoa | Kiểm tra bảng `team_admins`, email phải chữ thường |
| Trang public trống dù DB có dữ liệu | RLS chặn, hoặc chưa cấp quyền Data API cho bảng (project mới) | Xem policy; xem phần exposed tables / grants trong migration |
| `supabase db push` đẩy nhầm sang blog | CLI đang link project blog | `npx supabase link --project-ref <project-ref-eakpam-cumgar>` |
| Lỗi trùng số áo khi lưu | Unique index số áo giữa cầu thủ chưa rời đội | Đổi số hoặc chuyển người cũ sang "Rời đội" |
| Giao diện hiện tên key (vd `nav.matches`) thay vì chữ | Thiếu key trong `messages/en.json` hoặc `messages/vi.json` | Thêm key vào cả 2 file, chạy `npm run test` |
| Ảnh chia sẻ mất dấu tiếng Việt | `next/og` chưa nhúng font có tiếng Việt | Kiểm tra file `.ttf` trong `src/assets/fonts` được nạp vào `ImageResponse` |
| QR quét ra sai ngân hàng | Sai mã BIN ngân hàng | Chọn lại ngân hàng trong Cài đặt |
| Kéo thả trên iPhone bị cuộn trang | Thiếu `touch-action: none` trên vùng kéo | Yêu cầu Claude Code sửa TouchSensor + CSS |
| Web báo lỗi kết nối sau kỳ nghỉ dài | Supabase project bị pause | Dashboard → Resume; kiểm tra cron keepalive |
| Workflow backup không chạy nữa | Repo để public và không có hoạt động 60 ngày | Chuyển repo sang private, hoặc bật lại workflow trong tab Actions |

---

*Tài liệu đi kèm: `PLAN-doi-bong.md` (kế hoạch kỹ thuật cho Claude Code), `football_club_management_spec.md` (đặc tả gốc), `TECH-STACK-QUAN-LY-DOI-BONG.md`.*
