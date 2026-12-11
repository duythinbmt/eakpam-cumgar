# PLAN — eakpam-cumgar · Website quản trị đội bóng phong trào (Đắk Lắk)

> Đây là kế hoạch để Claude Code thực hiện tại máy local. **Đọc toàn bộ file trước khi viết code.**
> **Tên dự án thống nhất: `eakpam-cumgar`.** Dùng cho tên package (`package.json`), repo GitHub, project Supabase, project Vercel, slug đội mặc định và domain `eakpam-cumgar.vercel.app`.
> Chủ sở hữu: duythinbmt. Đội bóng phong trào đến từ Ea Kpam, Cư M'gar, Đắk Lắk.
> Nguyên tắc: **0 đồng** · **giao diện song ngữ Việt / Anh (mặc định tiếng Việt)** · **dùng tốt trên điện thoại, kể cả ngoài sân dưới nắng** · **hiện đại, độc đáo, chuyên nghiệp, không giống template** · **cảm hứng cà phê, cây cối, voi, đất đỏ bazan**.

---

## 0. Quy tắc làm việc cho Claude Code

1. **Làm từng Phase một.** Xong mỗi phase: chạy `npm run build`, `npm run lint`, `npm run test`, sửa hết lỗi, tóm tắt những gì đã làm, **dừng lại chờ tôi duyệt** rồi mới sang phase sau.
2. **Commit sau mỗi phase** với message dạng `feat(phase-N): ...`.
3. **Kiểm tra docs mới nhất** trước khi dùng API của Next.js 16, `@supabase/ssr`, Supabase CLI, Tailwind v4, shadcn/ui, `@dnd-kit`, `next/og`, `next-intl`. Không viết theo trí nhớ cũ.
4. **Next.js 16 dùng `src/proxy.ts`** (export function `proxy`), **không** tạo `middleware.ts`.
5. **Supabase project mới (tạo sau 30/05/2026)** có thể yêu cầu khai báo rõ bảng nào được public qua Data API (GRANT / exposed schema). Đọc docs hiện hành và đưa phần cấu hình cần thiết vào migration, nếu không truy vấn sẽ trả rỗng hoặc lỗi quyền.
6. Không hard-code secret. Mọi key nằm trong `.env.local` và có `.env.example` tương ứng.
7. Code, comment, commit bằng **tiếng Anh**. **Giao diện song ngữ Việt / Anh** qua `next-intl`: **không hard-code chữ giao diện**, mọi chuỗi nằm trong `messages/vi.json` (bản gốc) và `messages/en.json`. Thêm chữ mới thì thêm key vào **cả 2 file**; có type + unit test bảo đảm 2 file cùng bộ key.
8. **Tiền lưu dạng số nguyên VNĐ (`bigint`)**, không dùng số thực. Hiển thị bằng `Intl.NumberFormat('vi-VN')` + `đ` ở **cả 2 ngôn ngữ** (vd `150.000đ`).
9. **Thời gian lưu `timestamptz`**, hiển thị theo `Asia/Ho_Chi_Minh` (dùng `date-fns` + `@date-fns/tz`, locale theo ngôn ngữ đang chọn: `vi` hoặc `enUS`).
10. Mọi hàm tính toán thuần (chia tiền, thống kê, sơ đồ) đặt trong `src/lib/` và **có unit test bằng Vitest**.
11. Không dùng logo, huy hiệu hay hình nhân vật có bản quyền. Linh vật voi, họa tiết, áo đấu đều **tự vẽ bằng SVG gốc**.
12. Khi có quyết định chưa rõ, hỏi tôi thay vì đoán, trừ khi là chi tiết nhỏ có thể sửa dễ.

---

## 1. Quyết định sản phẩm đã chốt

| Chủ đề | Quyết định |
|---|---|
| Ai xem được | **Mọi người truy cập web đều xem được** mà không cần đăng nhập (trang public, chỉ đọc) |
| Ai sửa được | **Chỉ Admin**, đăng nhập bằng Google. **Có thể có nhiều Admin.** Owner thêm/xóa Admin bằng email ngay trong trang quản trị |
| Tài chính | **Chia tiền theo từng trận.** Công nợ **hiển thị công khai** cho cả đội |
| Đa đội | Database có `team_id` từ đầu, URL có `[team]`. Giao diện chuyển đổi đa đội để ở Phase 9 |
| Logo | Admin tự upload logo đội trong phần Cài đặt |
| Ngôn ngữ | **Song ngữ Việt / Anh, mặc định tiếng Việt.** Nút VI/EN trên header public, menu mobile và layout admin. Lựa chọn lưu cookie `NEXT_LOCALE` (1 năm), **URL không đổi**, không tự đoán theo trình duyệt. **Chỉ dịch chữ giao diện**; nội dung Admin nhập (khẩu hiệu, thông báo, mô tả áo, ghi chú, tên cầu thủ) hiển thị nguyên văn, database không có cột song ngữ |
| Khách mời / đá hộ | Ghi tên nhanh trong trận, không tạo hồ sơ thành viên, vẫn tính vào chia tiền |
| Cầu thủ xuất sắc trận | Admin chọn (tùy chọn) trong phiếu trận, không có bình chọn công khai |

---

## 2. Tech stack

| Hạng mục | Lựa chọn |
|---|---|
| Framework | Next.js 16 (App Router, TypeScript, `src/` dir) |
| DB / Auth / Storage | Supabase Free: Postgres + RLS, Google OAuth, Storage bucket `team-assets` |
| Kết nối | `@supabase/supabase-js`, `@supabase/ssr` |
| Schema | Supabase CLI migrations trong `supabase/migrations/` |
| UI | Tailwind CSS v4 + shadcn/ui (chỉ làm nền, **phải restyle** theo design system mục 3) |
| Form | `react-hook-form` + `zod` (dùng chung schema zod cho client và Server Action) |
| Kéo thả | `@dnd-kit/core` + `@dnd-kit/sortable` (bật TouchSensor / PointerSensor) |
| Biểu đồ | Recharts |
| Ngày giờ | `date-fns` + `@date-fns/tz` |
| Đa ngôn ngữ | `next-intl`, chế độ **không dùng i18n routing**: locale đọc từ cookie `NEXT_LOCALE` trong `src/i18n/request.ts`, mặc định `vi`; đổi ngôn ngữ bằng Server Action đặt cookie rồi `router.refresh()` |
| Ảnh | `browser-image-compression` (WebP, cạnh dài 1200px cho logo/áo/avatar) |
| Ảnh chia sẻ | `next/og` (`ImageResponse`), nhúng font Be Vietnam Pro `.ttf` để có dấu tiếng Việt |
| Thanh toán | Mã VietQR qua quick link `img.vietqr.io` (kiểm tra docs vietqr.io trước khi dùng) |
| Test | Vitest cho `src/lib/**` |
| PWA | `app/manifest.ts` + icon. Lưu nháp phiếu trận bằng `localStorage`, **không** làm service worker offline |
| Hosting | Vercel Hobby, domain `eakpam-cumgar.vercel.app` |
| Analytics | `@vercel/analytics` (tùy chọn) |

**Không dùng** TanStack Table: trên điện thoại, danh sách hiển thị dạng thẻ. Bảng chỉ dùng ở desktop với `<table>` thường.

Biến môi trường (`.env.example`):
```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
NEXT_PUBLIC_SITE_URL=http://localhost:3000
NEXT_PUBLIC_DEFAULT_TEAM_SLUG=eakpam-cumgar
CRON_SECRET=
```
Danh sách Admin **không** nằm trong env mà nằm trong bảng `platform_admins` và `team_admins` (mục 5), để Owner tự quản lý trên giao diện.

---

## 3. Design system: "BAZAN — Phin & Rẫy"

**Ý tưởng:** website trình bày như **bao bì cà phê đặc sản kết hợp với cuốn matchday programme** của một CLB chuyên nghiệp. Mỗi cầu thủ là một "lô cà phê" có nhãn xuất xứ riêng. Cảm giác hiện đại, sạch, nhiều khoảng trắng, chữ lớn, nhưng chi tiết mang hồn Tây Nguyên: đất đỏ bazan, rẫy cà phê, hoa dã quỳ, voi, hoa văn thổ cẩm.

### 3.1. Màu

| Token | Hex | Dùng cho |
|---|---|---|
| `espresso` | `#24160F` | Chữ chính, nền dark |
| `roast` | `#5A3A26` | Chữ phụ, viền đậm |
| `bazan` | `#B5452A` | Accent chính (nút chính, link, trạng thái active) |
| `ray` (rẫy) | `#2F5D3A` | Mặt sân, trạng thái "đã đóng" |
| `cream` | `#F4ECDF` | Nền light (mặc định) |
| `crema` | `#D9B98C` | Viền, nền thẻ phụ |
| `daquy` (dã quỳ) | `#F2B630` | Điểm nhấn thành tích: bàn thắng, top ghi bàn, hat-trick |
| `blossom` | `#FFFDF7` | Nền thẻ, bề mặt nổi |

- **Light theme là mặc định** (dễ đọc ngoài nắng). Dark theme tên "Espresso" là tùy chọn.
- Màu của đội (`teams.primary_color`, `secondary_color`) chỉ dùng cho **áo đấu, logo và dải nhận diện nhỏ**, không thay thế bảng màu hệ thống.
- Độ tương phản chữ đạt WCAG AA. Nút bấm trên mobile tối thiểu 44×44px.

### 3.2. Font (bắt buộc hỗ trợ đầy đủ tiếng Việt, kiểm tra subset `vietnamese` trong `next/font/google`)
- **Display:** Bricolage Grotesque (tiêu đề lớn, tên cầu thủ trên thẻ).
- **Body / UI:** Be Vietnam Pro.
- **Số áo / số liệu:** Barlow Condensed (đậm, kiểu số áo đấu), `font-variant-numeric: tabular-nums`.
- Nếu font nào thiếu subset tiếng Việt, báo tôi và đề xuất font thay thế.

### 3.3. Hoa văn & chất liệu
- **ThoCamBand:** dải hoa văn hình học (thoi, răng cưa, bậc thang) **tự vẽ bằng SVG**, lấy cảm hứng từ thổ cẩm Ê Đê, dùng tiết chế làm đường phân cách header/footer và viền thẻ cầu thủ. Không sao chép mẫu cụ thể.
- **Vân bao tải** (burlap) rất nhẹ cho nền thẻ, làm bằng SVG noise/pattern, không dùng ảnh nặng.
- **Mặt sân** trên bảng chiến thuật: sọc cỏ như các luống cà phê trên rẫy, màu `ray`.

### 3.4. Thành phần đặc trưng
1. **OriginCard — thẻ cầu thủ kiểu nhãn bao cà phê:**
   ```
   ┌──── ◆◇◆ thổ cẩm ◆◇◆ ─────────────────────┐
   │  LÔ  #10            [áo đấu SVG + số]    │
   │  NGUYỄN VĂN A                            │
   │  Xuất xứ   Ea Kpam · Cư M'gar            │
   │  Niên vụ   2000 (26 tuổi)                │
   │  Vị trí    Tiền vệ · Chân phải           │
   │  ─────────── HƯƠNG VỊ ────────────       │
   │  42 trận · 18 bàn · 0.43 bàn/trận · 81%  │
   └──────────────────────────────────────────┘
   ```
2. **KitShirt:** áo đấu SVG vẽ theo màu và hoa văn của mẫu áo (trơn / sọc dọc / sọc ngang / chia đôi / sash), hiển thị số áo và tên. Dùng trên bảng chiến thuật, thẻ cầu thủ, ảnh chia sẻ.
3. **BeanCounter:** bộ đếm bàn thắng, mỗi bàn là một **hạt cà phê** SVG. Nút `+` thả hạt vào, `−` lấy ra (animation nhẹ).
4. **FootprintStepper:** tiến trình 5 bước của phiếu trận hiển thị bằng **dấu chân voi**, bước nào xong thì in đậm.
5. **ElephantMascot:** linh vật voi con dạng line-art hình học, có 4 tư thế: chờ (empty state), đi lạc (404), ăn mừng (lưu xong), ngủ (không có dữ liệu).
6. **PaidStamp:** con dấu kiểu tem xuất khẩu cà phê: "ĐÃ ĐÓNG" / "PAID" (màu `ray`) · "CHƯA ĐÓNG" / "UNPAID" (viền `bazan`).
7. **DaQuyBurst:** hiệu ứng hoa dã quỳ bung nhẹ khi lưu trận thành công hoặc khi ai đó ghi hat-trick.
8. **Câu chữ có chất riêng:** loading "Đang pha phin…", empty "Chưa có trận nào. Voi đang chờ ra sân.", 404 "Voi đi lạc rồi. Trang này không có trên rẫy.", footer "Rang xay tại Ea Kpam · Cư M'gar". Bản tiếng Anh giữ cùng tinh thần, ví dụ "Brewing the phin…", "Roasted in Ea Kpam · Cư M'gar". Mọi câu chữ đặc trưng đều lấy từ từ điển, không viết cứng trong component.

### 3.5. Nguyên tắc
- **Trang trí đậm** ở: trang chủ CLB, thẻ cầu thủ, ảnh chia sẻ, 404.
- **Gọn và rõ** ở: phiếu nhập trận, bảng công nợ, trang quản trị. Ưu tiên tốc độ thao tác và độ tương phản.
- Chuyển động nhẹ, tôn trọng `prefers-reduced-motion`.
- Mobile-first (thiết kế cho 375px trước), Lighthouse mobile ≥ 90.

---

## 4. Routes

Slug đội nằm trong URL. Các slug bị cấm đặt cho đội: `admin`, `auth`, `api`, `login`, `_next`, `manifest`, `icon`.

**Ngôn ngữ không nằm trong URL** (không có `/vi`, `/en`). Locale lấy từ cookie `NEXT_LOCALE`, `<html lang>` đặt theo locale. Route ảnh chia sẻ `/og` nhận `?lang=vi|en`, nút Chia sẻ truyền ngôn ngữ đang xem.

### Public (không cần đăng nhập)
| Route | Nội dung |
|---|---|
| `/` | Chuyển tới `/${NEXT_PUBLIC_DEFAULT_TEAM_SLUG}` |
| `/[team]` | **Club Hub:** logo, tên, khẩu hiệu, thông báo ghim, trận gần nhất, top ghi bàn mùa này, tổng công nợ chưa đóng |
| `/[team]/matches` | Nhật ký trận: lọc theo mùa/năm, loại trận, kết quả |
| `/[team]/matches/[id]` | Match Report: tỷ số, người ra sân, ghi bàn, cầu thủ xuất sắc, sơ đồ, bảng chia tiền + trạng thái + VietQR từng người, nút chia sẻ ảnh |
| `/[team]/squad` | Danh sách cầu thủ dạng lưới OriginCard thu nhỏ, lọc theo trạng thái/vị trí |
| `/[team]/players/[id]` | Hồ sơ cầu thủ (mục 8) |
| `/[team]/stats` | Bảng xếp hạng: ghi bàn, ra sân, chuyên cần, hiệu suất; bộ lọc thời gian |
| `/[team]/billing` | Bảng công nợ toàn đội: mỗi người tổng phải chung / đã đóng / còn nợ, mở rộng ra từng trận, VietQR |
| `/[team]/tactics`, `/[team]/tactics/[id]` | Xem các sơ đồ đã lưu (chỉ đọc) |
| `/[team]/kits` | Phòng áo đấu |

### Admin (bắt buộc đăng nhập + là Admin của đội)
| Route | Nội dung |
|---|---|
| `/admin/login` | Nút đăng nhập Google |
| `/admin` | Danh sách đội mình quản lý (có 1 đội thì chuyển thẳng vào) |
| `/admin/[team]` | Dashboard: nút lớn **"Nhập trận mới"**, công nợ chưa đóng, 5 trận gần nhất |
| `/admin/[team]/matches/new`, `/admin/[team]/matches/[id]/edit` | **Phiếu trận 1 trang** (mục 7) |
| `/admin/[team]/players` | CRUD cầu thủ |
| `/admin/[team]/billing` | Đánh dấu đã đóng hàng loạt, lọc người còn nợ |
| `/admin/[team]/tactics` | Bảng chiến thuật kéo thả, mẫu sơ đồ |
| `/admin/[team]/kits` | CRUD mẫu áo |
| `/admin/[team]/announcements` | Thông báo, ghim |
| `/admin/[team]/seasons` | Mùa giải / giai đoạn |
| `/admin/[team]/settings` | Thông tin đội, logo, màu, tài khoản nhận tiền (VietQR), mặc định (loại sân, mẫu áo, bước làm tròn), **quản lý Admin** |
| `/admin/[team]/audit` | Lịch sử chỉnh sửa |

### Hệ thống
| Route | Nội dung |
|---|---|
| `/auth/callback` | Google OAuth callback |
| `/api/cron/keepalive` | Ping DB chống Supabase pause, kiểm tra `CRON_SECRET` |
| `/[team]/matches/[id]/og`, `/[team]/players/[id]/og`, `/[team]/billing/og` | Ảnh chia sẻ (`ImageResponse`, 1080×1350) |
| `manifest.ts`, `robots.ts` | PWA, chặn index trang admin |

---

## 5. Database (tạo bằng Supabase CLI migration)

```sql
-- ========== Enums ==========
create type match_type     as enum ('friendly','internal','tournament');
create type match_status   as enum ('draft','final');
create type player_status  as enum ('active','paused','left');
create type player_pos     as enum ('GK','DF','MF','FW');
create type foot           as enum ('right','left','both');
create type kit_kind       as enum ('home','away','training','tournament','other');
create type kit_pattern    as enum ('plain','stripes','hoops','halves','sash');
create type admin_role     as enum ('owner','admin');

-- ========== Teams & admins ==========
create table teams (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null check (slug ~ '^[a-z0-9-]{2,40}$'
        and slug not in ('admin','auth','api','login','manifest','icon')),
  name text not null,
  short_name text,
  motto text,
  founded_year int,
  home_city text default 'Ea Kpam, Cư M''gar',
  logo_path text,
  primary_color text default '#B5452A',
  secondary_color text default '#F4ECDF',
  default_field_type smallint default 7 check (default_field_type in (5,7,11)),
  default_kit_id uuid,
  rounding_step int not null default 1000,
  bank_bin text,              -- mã ngân hàng cho VietQR
  bank_account_no text,
  bank_account_name text,
  created_at timestamptz default now()
);

create table platform_admins (          -- người tạo được đội mới, là admin mọi đội
  email text primary key check (email = lower(email))
);

create table team_admins (
  team_id uuid references teams(id) on delete cascade,
  email text not null check (email = lower(email)),
  role admin_role not null default 'admin',
  created_at timestamptz default now(),
  primary key (team_id, email)
);

-- ========== Squad ==========
create table seasons (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references teams(id) on delete cascade,
  name text not null,           -- "Mùa 2026", "Giải Cà phê Cup 2026"
  starts_on date not null,
  ends_on date,
  created_at timestamptz default now()
);

create table players (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references teams(id) on delete cascade,
  full_name text not null,
  display_name text,            -- tên thi đấu, nếu trống dùng full_name
  jersey_number int check (jersey_number between 0 and 99),
  birth_year int check (birth_year between 1940 and 2025),
  position player_pos,
  preferred_foot foot,
  status player_status not null default 'active',
  joined_on date not null default current_date,
  left_on date,
  avatar_path text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
-- không trùng số áo giữa các cầu thủ chưa rời đội
create unique index players_unique_jersey
  on players (team_id, jersey_number)
  where status <> 'left' and jersey_number is not null;

create table kits (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references teams(id) on delete cascade,
  name text not null,
  kind kit_kind not null default 'home',
  season_label text,            -- "2026"
  primary_color text not null,
  secondary_color text not null,
  number_color text not null default '#FFFFFF',
  pattern kit_pattern not null default 'plain',
  image_path text,
  description text,
  sort_order int default 0,
  created_at timestamptz default now()
);
alter table teams add constraint teams_default_kit_fk
  foreign key (default_kit_id) references kits(id) on delete set null;

-- ========== Matches ==========
create table matches (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references teams(id) on delete cascade,
  season_id uuid references seasons(id) on delete set null,
  played_at timestamptz not null default now(),
  type match_type not null default 'friendly',
  opponent_name text,           -- null khi đá nội bộ
  side_a_name text,             -- chỉ dùng khi internal, ví dụ "Áo cam"
  side_b_name text,
  venue text,
  field_type smallint not null check (field_type in (5,7,11)),
  kit_id uuid references kits(id) on delete set null,
  goals_for int not null default 0 check (goals_for >= 0),          -- internal: bàn của phe A
  goals_against int not null default 0 check (goals_against >= 0),  -- internal: bàn của phe B
  opponent_own_goals int not null default 0 check (opponent_own_goals >= 0),
  total_cost bigint not null default 0 check (total_cost >= 0),
  cost_breakdown jsonb not null default '{}',   -- {"pitch":..,"water":..,"referee":..,"other":..}
  rounding_step int not null default 1000,
  mvp_participant_id uuid,
  note text,
  status match_status not null default 'final',
  created_by text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
create index on matches (team_id, played_at desc);

create table match_participants (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references matches(id) on delete cascade,
  team_id uuid not null references teams(id) on delete cascade,
  player_id uuid references players(id) on delete restrict,
  guest_name text,
  jersey_number int,            -- snapshot số áo tại thời điểm trận
  side char(1) check (side in ('A','B')),   -- chỉ dùng khi internal
  goals int not null default 0 check (goals >= 0),
  amount_due bigint not null default 0 check (amount_due >= 0),
  amount_overridden boolean not null default false,
  is_paid boolean not null default false,
  paid_at timestamptz,
  payment_note text,
  check ((player_id is not null) <> (guest_name is not null)),
  unique (match_id, player_id)
);
create index on match_participants (player_id);
alter table matches add constraint matches_mvp_fk
  foreign key (mvp_participant_id) references match_participants(id) on delete set null;

-- ========== Tactics ==========
create table lineups (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references teams(id) on delete cascade,
  match_id uuid unique references matches(id) on delete cascade,  -- null = mẫu / nháp
  name text not null,
  field_type smallint not null check (field_type in (5,7,11)),
  formation text not null check (formation in ('1-2-1','2-1-1','2-3-1','3-2-1','4-3-3','4-4-2')),
  kit_id uuid references kits(id) on delete set null,
  is_template boolean not null default false,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table lineup_slots (
  id uuid primary key default gen_random_uuid(),
  lineup_id uuid not null references lineups(id) on delete cascade,
  slot_key text not null,       -- 'GK','LCB','ST'... hoặc 'BENCH-1'...
  is_bench boolean not null default false,
  player_id uuid references players(id) on delete set null,
  guest_name text,
  jersey_number int,            -- cho phép chỉ có số áo, chưa gắn cầu thủ
  unique (lineup_id, slot_key)
);

-- ========== Announcements & audit ==========
create table announcements (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references teams(id) on delete cascade,
  title text not null,
  body text,
  is_pinned boolean not null default false,
  created_at timestamptz default now()
);

create table audit_log (
  id bigint generated always as identity primary key,
  team_id uuid not null references teams(id) on delete cascade,
  actor_email text,
  action text not null,         -- 'match.create','match.update','player.update','payment.mark'...
  entity_id uuid,
  diff jsonb,
  created_at timestamptz default now()
);
```

### 5.1. Hàm phân quyền
```sql
create or replace function public.current_email()
returns text language sql stable as $$
  select lower(coalesce(auth.jwt() ->> 'email', ''));
$$;

create or replace function public.is_platform_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from platform_admins where email = public.current_email());
$$;

create or replace function public.is_team_admin(p_team uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select public.is_platform_admin()
      or exists (select 1 from team_admins
                 where team_id = p_team and email = public.current_email());
$$;

create or replace function public.is_team_owner(p_team uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select public.is_platform_admin()
      or exists (select 1 from team_admins
                 where team_id = p_team and email = public.current_email() and role = 'owner');
$$;
```
Migration seed: `insert into platform_admins values ('OWNER_EMAIL_HERE');` + một đội mặc định với slug `eakpam-cumgar` và tên `TEAM_NAME_HERE`, owner là `OWNER_EMAIL_HERE`.

### 5.2. RLS (bắt buộc bật cho mọi bảng)
- **Public SELECT (anon + authenticated):** `teams`, `seasons`, `players`, `kits`, `matches` (chỉ `status = 'final'`, admin thấy cả draft), `match_participants` (thuộc trận final), `lineups`, `lineup_slots`, `announcements`.
- **INSERT / UPDATE / DELETE:** chỉ `is_team_admin(team_id)` (với `lineup_slots` thì kiểm tra qua `lineups.team_id`).
- `team_admins`: SELECT bởi `is_team_admin(team_id)`; INSERT/UPDATE/DELETE bởi `is_team_owner(team_id)`; **không cho xóa owner cuối cùng** (kiểm tra bằng trigger).
- `platform_admins`: chỉ `is_platform_admin()` đọc; không ai sửa qua API (chỉ qua migration/SQL Editor).
- `audit_log`: SELECT bởi admin đội; INSERT chỉ qua hàm `security definer`; không UPDATE/DELETE.
- `teams`: INSERT chỉ `is_platform_admin()`; UPDATE bởi `is_team_admin(id)`; các cột `bank_*` vẫn public (đây là tài khoản nhận tiền của đội).
- **Không lộ email Admin ra public.**
- **Storage bucket `team-assets`:** public read; write/delete khi `is_team_admin((storage.foldername(name))[1]::uuid)`. Đường dẫn file: `{team_id}/logo/...`, `{team_id}/kits/...`, `{team_id}/players/...`.

### 5.3. RPC
- **`save_match_sheet(p jsonb) returns uuid`** (`plpgsql`, `security invoker`): trong **một transaction**, kiểm tra `is_team_admin`, upsert `matches`, đồng bộ `match_participants` (giữ nguyên `id` của người cũ để không mất `paid_at`), gắn `lineup` nếu có, đặt `mvp_participant_id`, ghi `audit_log`. Trả về `match_id`.
- **`set_payment(p_participant uuid, p_paid boolean, p_note text)`**: đánh dấu đã đóng / chưa đóng, set `paid_at`, ghi audit.
- **`team_leaderboard(p_team uuid, p_from date, p_to date)`**: trả về mỗi cầu thủ `matches_played, goals, goals_per_match, attendance_pct, mvp_count, wins, draws, losses` (thắng/hòa/thua **bỏ qua trận nội bộ**).
- **`player_profile_stats(p_player uuid, p_from date, p_to date)`**: chỉ số cá nhân + chuỗi ghi bàn dài nhất + nhiều bàn nhất trong 1 trận + phân bổ loại sân + vị trí thường đá (đếm `slot_key` từ lineup gắn với trận).
- **`team_billing(p_team uuid)`**: mỗi người tổng phải chung / đã đóng / còn nợ (khách mời gộp theo `guest_name` trong một nhóm riêng).
- Grant execute cho `anon, authenticated` với các hàm đọc; `authenticated` với các hàm ghi.

**Công thức chuyên cần:** `số trận final cầu thủ có mặt / số trận final của đội có played_at ≥ joined_on (và ≤ left_on nếu có) trong khoảng lọc × 100`, làm tròn số nguyên.

---

## 6. Bảo mật admin: 3 lớp

1. **`src/proxy.ts`:** làm mới session Supabase (`createServerClient` từ `@supabase/ssr`, cookies `getAll/setAll`). Path bắt đầu bằng `/admin` (trừ `/admin/login`) mà chưa đăng nhập thì redirect về `/admin/login?next=...`. Matcher bỏ qua `api`, `_next`, file tĩnh, route `og`.
2. **`requireTeamAdmin(teamSlug)` trong `src/lib/auth.ts`** (`server-only`): gọi ở `app/admin/[team]/layout.tsx` **và đầu mọi Server Action admin**. Đăng nhập nhưng không phải admin thì hiện trang "Bạn chưa có quyền quản trị đội này" kèm nút đăng xuất.
3. **RLS** như mục 5: lớp cuối, quan trọng nhất.

Sau mỗi thao tác ghi, gọi `revalidatePath` cho các trang public liên quan (đọc docs caching của Next.js 16 để chọn cách đúng).

---

## 7. Phiếu trận 1 trang (Post-Match Quick Flow): mục tiêu 60–90 giây

Một màn hình cuộn dọc, 5 khối, **thanh dưới cố định** hiển thị tóm tắt `13 người · 5–3 · 97.000đ/người` và nút **"Lưu & khóa sổ"**. FootprintStepper ở trên cùng in đậm dấu chân khi khối tương ứng hợp lệ.

1. **Thông tin trận (điền sẵn):** ngày = hôm nay (giờ mặc định 19:00, sửa được); loại sân + mẫu áo = theo trận gần nhất, nếu chưa có thì theo `teams.default_*`; mùa giải tự chọn theo ngày. Loại trận: Giao hữu / Nội bộ / Giải. Ô đối thủ có gợi ý từ các đối thủ cũ. Tỷ số chỉnh bằng nút `+/−` lớn. Nội bộ: tên 2 phe (mặc định "Phe A / Phe B"). Nút **"Nhập từ sơ đồ chiến thuật"** (bật ở Phase 6).
2. **Điểm danh:** lưới chip `#10 Tên`, sắp xếp theo số áo hoặc "hay đi đá nhất" (10 trận gần nhất). Chạm để bật/tắt. Nút "Chọn tất cả" / "Bỏ chọn". Ô **"+ Khách mời"** gõ tên rồi Enter. Nội bộ: mỗi người chọn phe A/B.
3. **Ghi bàn:** chỉ liệt kê người đã điểm danh, mỗi người một BeanCounter `+/−`. Dòng riêng **"Phản lưới đối thủ"**. Cảnh báo nhẹ (không chặn) khi `tổng bàn + phản lưới ≠ goals_for`. Nội bộ: so theo từng phe. Chọn **Cầu thủ xuất sắc** (tùy chọn).
4. **Chia tiền:** nhập tổng chi phí, hoặc mở "Tách khoản" (sân / nước / trọng tài / khác). Ô tiền nhận cách gõ nhanh: `450` hoặc `450k` = 450.000đ, `1tr2` = 1.200.000đ; có chip `+50k`, `+100k`. Mỗi người có số tiền mặc định, chạm để sửa tay (đánh dấu `amount_overridden`), có nút nhanh "Miễn" (0đ) và "½". Mỗi dòng có công tắc **Đã đóng**. Hiển thị phần dư do làm tròn.
5. **Lưu & khóa sổ:** gọi `save_match_sheet`, xóa nháp, hiện DaQuyBurst + ElephantMascot ăn mừng, rồi chuyển tới Match Report với nút "Chia sẻ ảnh kết quả".

**Thuật toán chia tiền** (`src/lib/billing.ts`, có test):
```
fixed     = tổng amount của người đã chỉnh tay
n         = số người chưa chỉnh tay
base      = (total - fixed) / n
per       = ceil(base / step) * step         (step = rounding_step; step = 1 nghĩa là không làm tròn)
surplus   = per * n + fixed - total          (> 0: dư; < 0: thiếu, cảnh báo)
Edge: n = 0 → không chia; total - fixed < 0 → per = 0 và cảnh báo.
```

**Nháp:** tự lưu vào `localStorage` key `match-draft:{teamId}` mỗi lần thay đổi (debounce 500ms). Mở lại trang thì hỏi "Tiếp tục bản nháp lúc 21:14?". Lưu thất bại (mất mạng) thì giữ nháp và báo lỗi rõ ràng.

**Sửa trận đã lưu:** mở lại cùng phiếu ở `/edit`, lưu lại qua cùng RPC, audit log ghi diff.

---

## 8. Hồ sơ cầu thủ `/[team]/players/[id]`

1. **Định danh:** OriginCard (mục 3.4): tên thi đấu, số áo trên KitShirt theo mẫu áo mặc định, năm sinh + tuổi tự tính, ảnh (hoặc KitShirt nếu chưa có ảnh), vị trí, chân thuận, trạng thái, ngày gia nhập.
2. **Chỉ số** (bộ lọc: Toàn thời gian / Theo năm / Theo mùa giải): tổng trận, chuyên cần %, tổng bàn, bàn/trận (2 chữ số thập phân), số lần xuất sắc, tỷ lệ thắng khi ra sân (bỏ qua trận nội bộ), chuỗi trận ghi bàn dài nhất, nhiều bàn nhất trong một trận (gắn nhãn hat-trick / poker).
3. **Dấu ấn chiến thuật:** biểu đồ phân bổ Sân 5 / 7 / 11; mini-pitch tô đậm các vị trí hay đá nhất.
4. **Nhật ký & tài chính:** danh sách trận (ngày, đối thủ / loại trận, tỷ số, bàn ghi được, vị trí); khối tài chính: tổng phải chung, đã đóng, còn nợ, chi tiết từng trận có PaidStamp, mã VietQR cho tổng số còn nợ.

---

## 9. Bảng chiến thuật

- `src/lib/formations.ts`: định nghĩa 6 sơ đồ. Mỗi slot có `key`, `labelKey` (tra trong từ điển vi/en), tọa độ `x, y` (%) và nhóm vị trí. Luôn có thủ môn.
  - Sân 5 · 1-2-1: `GK, DF (Hậu vệ chốt), LW (Cánh trái), RW (Cánh phải), PIV (Pivot)`
  - Sân 5 · 2-1-1: `GK, LCB, RCB, CM, ST`
  - Sân 7 · 2-3-1: `GK, LCB, RCB, LM, CM, RM, ST`
  - Sân 7 · 3-2-1: `GK, LCB, CB, RCB, LCM, RCM, ST`
  - Sân 11 · 4-3-3: `GK, LB, LCB, RCB, RB, LCM, CM, RCM, LW, ST, RW`
  - Sân 11 · 4-4-2: `GK, LB, LCB, RCB, RB, LM, LCM, RCM, RM, LST, RST`
- Đổi sơ đồ cùng loại sân thì giữ cầu thủ theo thứ tự slot, phần thừa đưa xuống dự bị.
- Kéo cầu thủ từ danh sách (toàn đội hoặc chỉ người tham gia trận) vào slot; kéo slot sang slot để **đổi chỗ**; kéo xuống khu dự bị. Trên mobile: chạm cầu thủ rồi chạm slot cũng được (không bắt buộc kéo).
- Chạm slot → ô nhập **số áo** → tự nhận diện cầu thủ đang hoạt động có số đó; không có thì giữ số áo trống tên.
- Mỗi slot hiển thị KitShirt theo mẫu áo đã chọn + số áo + tên.
- Lưu dạng mẫu (`is_template`), nhân bản mẫu, gắn vào trận. Xuất ảnh đội hình để chia sẻ.

---

## 10. Cấu trúc thư mục

```
src/
├─ app/
│  ├─ page.tsx                          # redirect tới đội mặc định
│  ├─ [team]/{layout.tsx,page.tsx,not-found.tsx}
│  │  ├─ matches/{page.tsx,[id]/page.tsx,[id]/og/route.tsx}
│  │  ├─ squad/page.tsx
│  │  ├─ players/[id]/{page.tsx,og/route.tsx}
│  │  ├─ stats/page.tsx
│  │  ├─ billing/{page.tsx,og/route.tsx}
│  │  ├─ tactics/{page.tsx,[id]/page.tsx}
│  │  └─ kits/page.tsx
│  ├─ admin/{login/page.tsx,page.tsx}
│  │  └─ [team]/{layout.tsx,page.tsx,matches/…,players/…,billing/…,tactics/…,kits/…,announcements/…,seasons/…,settings/…,audit/…}
│  ├─ auth/callback/route.ts
│  ├─ api/cron/keepalive/route.ts
│  ├─ manifest.ts · robots.ts · not-found.tsx
├─ actions/admin/{team.ts,players.ts,matches.ts,payments.ts,lineups.ts,kits.ts,announcements.ts,seasons.ts,admins.ts}
├─ components/
│  ├─ brand/{elephant-mascot.tsx,tho-cam-band.tsx,kit-shirt.tsx,bean-counter.tsx,footprint-stepper.tsx,paid-stamp.tsx,daquy-burst.tsx}
│  ├─ player/{origin-card.tsx,…}
│  ├─ match/{match-sheet/*,match-card.tsx,…}
│  ├─ billing/{vietqr.tsx,…}
│  ├─ tactics/{pitch.tsx,slot.tsx,bench.tsx,…}
│  ├─ layout/language-switcher.tsx      # nút VI/EN
│  └─ ui/                               # shadcn đã restyle
├─ lib/
│  ├─ supabase/{client.ts,server.ts}
│  ├─ auth.ts · money.ts · billing.ts · stats.ts · formations.ts · vietqr.ts · image.ts · dates.ts
│  └─ __tests__/
├─ i18n/{config.ts,request.ts}         # locales ['vi','en'], mặc định 'vi', đọc cookie NEXT_LOCALE
├─ actions/locale.ts                    # Server Action đặt cookie ngôn ngữ
├─ assets/fonts/BeVietnamPro-*.ttf      # cho next/og
└─ proxy.ts
messages/{vi.json,en.json}              # từ điển giao diện; test kiểm tra cùng bộ key
supabase/migrations/
.github/workflows/backup.yml
vercel.json
```

---

## 11. Các Phase

| Phase | Việc | Tiêu chí xong |
|---|---|---|
| **0. Foundation** | Cài package, shadcn init, Vitest, Supabase clients, `proxy.ts`, `/auth/callback`, `/admin/login`, migration mục 5 (bảng, hàm, RLS, RPC rỗng hoặc đầy đủ, bucket, seed), `requireTeamAdmin` | Đăng nhập Google OK; `/admin` chặn người lạ; email owner vào được `/admin/[team]`; mọi bảng bật RLS |
| **1. Design system BAZAN** | Token màu/font, layout public + admin, ThoCamBand, ElephantMascot, KitShirt, BeanCounter, FootprintStepper, PaidStamp, OriginCard khung, empty/loading/404, trang `/[team]/_styleguide`; **i18n**: `next-intl`, `messages/vi.json` + `en.json`, LanguageSwitcher, chuyển chữ của Phase 0 sang từ điển | Styleguide đủ component, đẹp ở 375px và desktop; đổi VI/EN giữ nguyên URL, không còn chữ hard-code |
| **2. Club Hub & Squad** | Settings đội (logo upload, màu, khẩu hiệu, VietQR, mặc định), quản lý Admin (owner thêm/xóa email), mùa giải, CRUD cầu thủ + cảnh báo trùng số áo; trang `/[team]` và `/[team]/squad` | Owner thêm được admin thứ 2; đội có logo; danh sách cầu thủ hiển thị |
| **3. Phiếu trận** | Phiếu 1 trang (mục 7), `save_match_sheet`, `billing.ts` + test, nháp localStorage, khách mời, phản lưới, MVP, sửa trận + audit | Nhập một trận thật trong ≤ 90 giây trên điện thoại |
| **4. Match Center & Công nợ** | `/matches`, `/matches/[id]`, `/billing`, VietQR, `/admin/[team]/billing` đánh dấu hàng loạt, `set_payment`, `team_billing` | Tra cứu trận; quét QR ra đúng số tiền; công nợ khớp |
| **5. Thống kê & Hồ sơ** | `team_leaderboard`, `player_profile_stats`, `stats.ts` + test, `/stats`, `/players/[id]` đủ mục 8, bộ lọc thời gian, Recharts | Số liệu khớp với tính tay trên dữ liệu seed |
| **6. Bảng chiến thuật** | `formations.ts` + test, pitch kéo thả, nhập số áo, dự bị, đổi chỗ, mẫu, gắn trận, "Nhập từ sơ đồ" trong phiếu trận, dấu ấn chiến thuật trong hồ sơ | Xếp đội hình sân 7 trên điện thoại trong < 1 phút |
| **7. Kit Room, Bảng tin, Chia sẻ, PWA** | CRUD áo + `/kits`, thông báo ghim, ảnh chia sẻ `next/og` (kết quả, đội hình, thẻ cầu thủ, công nợ) theo ngôn ngữ `?lang=` + Web Share API, `manifest.ts` + icon | Gửi ảnh kết quả lên Zalo được; cài web lên màn hình chính |
| **8. Ship** | Cron keepalive, backup GitHub Actions, `robots.ts`, `@vercel/analytics`, rà soát bảo mật RLS, rà soát thiếu bản dịch EN, Lighthouse, README | Deploy Vercel, Lighthouse mobile ≥ 90, backup chạy xanh |
| **9. Đa đội (sau này)** | Platform admin tạo đội mới, bộ chuyển đổi đội trong header admin, trang `/` chọn đội khi có nhiều đội | Tạo đội thứ 2, dữ liệu tách bạch hoàn toàn |
