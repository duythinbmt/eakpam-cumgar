# Đặc tả Tính năng & Thiết kế Sản phẩm: Website Quản trị Đội bóng

Tài liệu này tổng hợp đầy đủ các nhóm tính năng, luồng nghiệp vụ nhập liệu nhanh sau trận và cấu trúc hồ sơ cầu thủ cho nền tảng quản trị đội bóng phong trào (hỗ trợ mở rộng đa đội bóng trong tương lai) theo phong cách chuyên nghiệp chuẩn câu lạc bộ.

---

## Phần 1: Tổng quan Hệ thống Tính năng

### 1. Nhận diện & Hồ sơ câu lạc bộ (Club Hub)
* **Hồ sơ đội bóng & Chuyển đổi đa đội:** Hiển thị tên đội, logo, màu sắc chủ đạo, khẩu hiệu/giới thiệu ngắn và bộ chuyển đổi giữa các đội thuộc quyền quản lý.
  * *Mục đích:* Tạo diện mạo chuyên nghiệp chuẩn CLB và tách bạch dữ liệu giữa nhiều đội bóng.
* **Phòng trưng bày áo đấu (Kit Room):** Lưu trữ các bộ áo đấu của từng đội (sân nhà, sân khách, tập luyện, giải đấu, năm/mùa phát hành) kèm hình ảnh và mô tả.
  * *Mục đích:* Tiện tra cứu mẫu áo khi đặt áo mới, tham dự giải hoặc thống nhất trang phục trước trận.
* **Bảng tin / Thông báo nhanh của đội:** Khu vực ghim lịch đá cố định, địa điểm sân, quy định quỹ hoặc lưu ý quan trọng.
  * *Mục đích:* Tránh trôi thông tin trong nhóm chat và tập trung thông báo vào một đầu mối.

### 2. Quản lý thành viên & Phân quyền (Squad & Admin)
* **Quản lý danh sách cầu thủ (Admin):** Cho phép Admin thêm thành viên mới, chỉnh sửa thông tin gồm **tên, số áo, năm sinh**, cùng các thông tin bổ sung nếu cần (vị trí sở trường, trạng thái hoạt động/nghỉ dài hạn).
  * *Mục đích:* Giữ nguồn dữ liệu nhân sự thống nhất cho toàn bộ bảng thống kê, chiến thuật và chia tiền.
* **Kiểm soát số áo & Bảo toàn lịch sử:** Cảnh báo khi trùng số áo trong cùng đội; khi thành viên rời đội hoặc ít tham gia vẫn giữ nguyên dữ liệu lịch sử cũ.
  * *Mục đích:* Tránh nhầm lẫn khi nhập liệu và không làm mất thành tích hay số liệu tài chính quá khứ.
* **Phân quyền Admin & Thành viên:** Admin có quyền quản lý thông tin đội, thành viên, trận đấu, tài chính và chiến thuật; thành viên xem thông tin, lịch sử, thống kê và sơ đồ.
  * *Mục đích:* Đảm bảo dữ liệu vận hành và tài chính rõ ràng, ít sai lệch.

### 3. Ghi nhận & Lịch sử trận đấu (Match Center)
* **Tạo & Ghi nhận thông số trận đấu:** Lưu ngày giờ, đối thủ/tính chất trận (giao hữu, nội bộ, giải), tỷ số, **danh sách người tham gia**, **danh sách cầu thủ ghi bàn** (có thể mở rộng thêm kiến tạo/thẻ nếu cần) và **chi phí trận đấu**.
  * *Mục đích:* Biến thông tin rời rạc sau mỗi buổi đá thành dữ liệu có cấu trúc.
* **Lịch sử các trận đấu (Match Log):** Danh sách các trận đã diễn ra theo thời gian, hỗ trợ lọc theo mốc thời gian hoặc kết quả.
  * *Mục đích:* Giúp cả đội dễ dàng tra cứu lại diễn biến, kết quả và chi phí của bất kỳ trận nào.
* **Chi tiết từng trận (Match Report):** Hiển thị đầy đủ tỷ số, danh sách người ra sân, người lập công, tổng chi phí trận đó, mức tiền từng người phải chung và sơ đồ chiến thuật gắn với trận.
  * *Mục đích:* Minh bạch hóa từng buổi sinh hoạt để mọi người kiểm tra.

### 4. Bảng chiến thuật trận đấu (Tactical Board)
* **Hỗ trợ 3 thể loại sân với mỗi sân 2 sơ đồ cơ bản:**
  * **Sân 5:** Sơ đồ **1-2-1** (Kim cương / Tháp) và sơ đồ **2-1-1** (Phòng ngự phản công).
  * **Sân 7:** Sơ đồ **2-3-1** và sơ đồ **3-2-1**.
  * **Sân 11:** Sơ đồ **4-3-3** và sơ đồ **4-4-2**.
  * *Mục đích:* Cung cấp khung đội hình nền tảng phổ biến nhất cho từng loại sân để xếp đội nhanh và rõ ràng.
* **Kéo thả cầu thủ vào vị trí trên sân:** Kéo cầu thủ từ danh sách đội (hoặc danh sách người tham gia trận) thả trực tiếp vào từng vị trí trên sân.
  * *Mục đích:* Sắp xếp đội hình trực quan và hoán đổi vị trí linh hoạt.
* **Điền số áo trực tiếp vào vị trí:** Nhập số áo ngay tại ô vị trí trên sân; tự động nhận diện cầu thủ theo số áo của đội hoặc hiển thị số áo nếu nhập nhanh.
  * *Mục đích:* Thao tác gấp gọn lẹ trước giờ ra sân.
* **Hiển thị áo đấu kèm số áo trên từng vị trí:** Trên mỗi vị trí hiển thị biểu tượng áo đấu (theo mẫu áo đang chọn của đội) đi kèm **số áo** và **tên cầu thủ**.
  * *Mục đích:* Tăng tính trực quan, đồng bộ với bản sắc CLB và dễ nhận diện vai trò từng người.
* **Quản lý dự bị, đổi chỗ & lưu sơ đồ theo trận:** Cho phép đổi chỗ hai vị trí, đưa cầu thủ vào dự bị, chọn mẫu áo cho trận, lưu mẫu chiến thuật dùng lại và gắn sơ đồ vào lịch sử từng trận đấu.
  * *Mục đích:* Theo dõi được cách đội vận hành qua từng buổi đá.

### 5. Tài chính trận đấu & Quỹ đội (Match Billing & Dues)
* **Tính tiền & Chia chi phí theo trận:** Nhập tổng chi phí buổi đá và danh sách người tham gia để tính mức tiền từng người phải chung (chia đều hoặc tùy chỉnh theo quy định riêng).
  * *Mục đích:* Tính toán nhanh, chính xác và minh bạch sau mỗi trận.
* **Theo dõi trạng thái chung tiền (Đã đóng / Chưa đóng):** Ghi nhận trạng thái thanh toán của từng người theo từng trận.
  * *Mục đích:* Giúp người thu quỹ nắm bắt nhanh ai đã hoàn tất, ai còn thiếu.
* **Tổng hợp tài chính cá nhân:** Thống kê tổng tiền đã phải chung, tổng tiền đã đóng và số dư/còn lại của từng thành viên.
  * *Mục đích:* Giúp mọi người tự đối chiếu sòng phẳng và giảm công sức nhắc nhở.

### 6. Thống kê & Hồ sơ cá nhân (Stats & Player Profile)
* **Bảng thống kê & Bảng xếp hạng toàn đội:** Tổng hợp số trận tham gia, số bàn thắng, tỷ lệ chuyên cần, top ghi bàn, người ra sân nhiều nhất...
  * *Mục đích:* Tạo không khí thi đua vui vẻ và ghi nhận đóng góp của cả đội.
* **Hồ sơ & Thống kê cá nhân từng cầu thủ:** Trang riêng cho từng thành viên hiển thị **tên, số áo, năm sinh**, tổng số trận đá, tổng số bàn thắng, hiệu suất ghi bàn, danh sách trận đã tham gia, tình trạng đóng tiền và các sơ đồ/vị trí thường góp mặt.
  * *Mục đích:* Tạo "thẻ cầu thủ" riêng biệt, nâng tầm trải nghiệm thành viên như ở một CLB thực thụ.
* **Bộ lọc theo thời gian / giai đoạn:** Xem thống kê theo toàn thời gian, theo năm hoặc theo từng giai đoạn/giải đấu.
  * *Mục đích:* Đánh giá được cả phong độ gần đây lẫn thành tích tích lũy dài hạn.

---

## Phần 2: Luồng Nhập liệu Sau Trận Đấu Nhanh Nhất (Post-Match Quick Flow)

Nguyên tắc thiết kế là **tái sử dụng dữ liệu sẵn có**, **ưu tiên thao tác chạm/chọn thay vì gõ phím**, và **gom mọi thứ trên một màn hình duy nhất (1-Page Match Sheet)** trong khoảng **60–90 giây**.

### Bước 1: Khởi tạo trận đấu (Tự động điền sẵn mặc định)
* **Mục đích:** Giảm tối đa thao tác gõ thông tin lặp lại hàng tuần.
* **Cách vận hành:**
  * Ngày đá mặc định là ngày hiện tại; loại sân (Sân 5 / 7 / 11) và mẫu áo mặc định lấy theo cấu hình gần nhất của đội.
  * Nếu trước trận đội đã xếp sẵn **Bảng chiến thuật**, hệ thống cho phép nhấn **"Nhập từ sơ đồ chiến thuật"** để tự động kéo toàn bộ cầu thủ đã xếp vào danh sách tham gia trận mà không cần chọn lại từ đầu.
  * Người dùng chỉ cần gõ nhanh tên đối thủ (hoặc chọn "Đá nội bộ") và tỷ số trận đấu.

### Bước 2: Điểm danh người tham gia (Chạm nhanh theo danh sách đội)
* **Mục đích:** Chốt danh sách người ra sân chỉ bằng vài cú chạm, làm cơ sở đồng thời cho **thống kê số trận** và **chia tiền**.
* **Cách vận hành:**
  * Hiển thị danh sách cầu thủ đang hoạt động dưới dạng các thẻ nhỏ gồm **Số áo + Tên** (sắp xếp theo số áo tăng dần hoặc theo tần suất đi đá nhiều nhất).
  * Chạm 1 lần để bật/tắt trạng thái tham gia; hỗ trợ nút **"Chọn tất cả"** rồi bỏ tick vài người vắng mặt nếu đội đi đông.
  * Hỗ trợ thêm nhanh **"Khách mời / Đá hộ"** (gõ tên nhanh) nếu hôm đó có người ngoài vào đá cùng để chia tiền sân cho chính xác mà không làm loãng danh sách thành viên chính thức.

### Bước 3: Ghi nhận bàn thắng (Chỉ chọn từ nhóm người đã tham gia)
* **Mục đích:** Tránh nhầm người ghi bàn với người hôm đó không đi đá và không phải tìm kiếm lại cả danh sách dài.
* **Cách vận hành:**
  * Ngay khi điểm danh ở Bước 2, danh sách người ghi bàn chỉ hiển thị những cầu thủ vừa được đánh dấu tham gia.
  * Mỗi cầu thủ có nút **`+` / `-`** bên cạnh để bấm tăng số bàn thắng (1 chạm = 1 bàn).
  * Hệ thống đối chiếu tự động tổng số bàn thắng của các cầu thủ với tỷ số đội đã nhập ở Bước 1 (có thể hiển thị cảnh báo nhẹ nếu chưa khớp, nhưng vẫn cho lưu nếu có bàn phản lưới nhà của đối thủ).

### Bước 4: Chia tiền trận đấu & Đánh dấu đã chung (Tự động tính toán)
* **Mục đích:** Hoàn tất bài toán tài chính ngay lúc vừa nhập thông số trận, tránh quên hoặc nhầm lẫn qua ngày hôm sau.
* **Cách vận hành:**
  * Nhập **Tổng chi phí trận đấu** (có thể nhập 1 con số tổng hoặc tách nhanh Tiền sân + Tiền nước/trọng tài).
  * Hệ thống tự động lấy $\text{Tổng chi phí} \div \text{Số người tham gia}$ để ra mức tiền mặc định mỗi người phải chung (có làm tròn gọn gàng nếu muốn).
  * Cho phép chỉnh tay riêng cho từng người nếu có trường hợp đặc biệt (ví dụ: sinh viên giảm một nửa, thủ môn miễn phí, hoặc khách mời đóng mức cố định).
  * Ngay tại bảng chia tiền có ô đánh dấu **Đã đóng / Chưa đóng** để Admin tick luôn cho những ai đã chuyển khoản hoặc đưa tiền mặt ngay tại sân.

### Bước 5: Lưu & Khóa sổ (1 nút hoàn tất)
* **Mục đích:** Cập nhật đồng loạt toàn bộ hệ thống ngay lập tức.
* **Kết quả sau 1 lần bấm Lưu:** Tự động cộng số trận, số bàn thắng vào hồ sơ từng người, cập nhật bảng xếp hạng đội, ghi nhận lịch sử trận đấu và cập nhật bảng công nợ/đã đóng tiền của từng thành viên.

---

## Phần 3: Chi tiết Các Trường Thông tin trên Hồ sơ Cầu thủ (Player Profile)

Trang hồ sơ cá nhân được thiết kế như một **"Thẻ cầu thủ chuyên nghiệp"**, chia thành 4 nhóm thông tin rõ ràng từ tổng quan đến chi tiết.

### 1. Thông tin định danh & Nhận diện (Player Identity)
* **Họ và tên (hoặc Tên thi đấu):** Tên hiển thị chính thức trên bảng xếp hạng, lịch sử trận và bảng chiến thuật.
* **Số áo (Squad Number):** Hiển thị nổi bật theo phong cách áo đấu của đội (kèm hình ảnh áo đấu của CLB).
* **Năm sinh & Tuổi:** Hiển thị năm sinh (ví dụ: `2000`) và tự động tính tuổi hiện tại.
* **Ảnh đại diện (tùy chọn):** Ảnh chân dung mặc áo đấu hoặc ảnh mặc định theo mẫu áo của đội nếu chưa tải ảnh lên.
* **Vị trí sở trường & Chân thuận (tùy chọn):** Ví dụ: Tiền đạo / Tiền vệ / Hậu vệ / Thủ môn; Chân phải / Chân trái / Hai chân — giúp Admin xếp bảng chiến thuật thuận tiện hơn.
* **Trạng thái thành viên & Ngày gia nhập:** Đang hoạt động / Tạm nghỉ / Rời đội, kèm mốc thời gian bắt đầu tham gia đội.

### 2. Chỉ số chuyên môn tổng hợp (Performance Stats)
*(Toàn bộ cụm chỉ số này đều hỗ trợ bộ lọc theo **Toàn thời gian / Theo năm / Theo giải đấu**).*
* **Tổng số trận tham gia:** Số buổi đá chính thức có mặt trong danh sách thi đấu.
* **Tỷ lệ chuyên cần (%):** Tính bằng công thức:
  $$\text{Tỷ lệ chuyên cần} = \left( \frac{\text{Số trận cầu thủ tham gia}}{\text{Tổng số trận của đội từ ngày gia nhập}} \right) \times 100\%$$
* **Tổng số bàn thắng:** Tổng pha lập công trên toàn bộ các trận đã đá.
* **Hiệu suất ghi bàn (Bàn / Trận):** Tính bằng công thức:
  $$\text{Hiệu suất ghi bàn} = \frac{\text{Tổng số bàn thắng}}{\text{Tổng số trận tham gia}}$$
  *(Làm tròn 2 chữ số thập phân để đánh giá độ sắc bén của từng người).*
* **Chuỗi phong độ & Kỷ lục cá nhân (tùy chọn nâng cao):** Số trận ghi bàn liên tiếp, số bàn thắng nhiều nhất trong 1 trận (hat-trick, poker...), và tỷ lệ thắng của đội khi cầu thủ này ra sân.

### 3. Hồ sơ chiến thuật & Vai trò trên sân (Tactical Footprint)
* **Thể loại sân thường đá:** Tỷ lệ phân bổ số trận đá ở Sân 5, Sân 7 và Sân 11.
* **Vị trí thường đảm nhận:** Thống kê các vị trí cầu thủ này hay được xếp nhất trên Bảng chiến thuật (ví dụ: Trung vệ, Tiền vệ trung tâm, Tiền đạo cắm).

### 4. Lịch sử trận đấu & Tài chính cá nhân (Match & Billing History)
* **Nhật ký từng trận đã tham gia:** Bảng danh sách theo thời gian gồm: Ngày đá, Đối thủ/Loại trận, Tỷ số, Số bàn thắng cầu thủ ghi được ở trận đó, và Vị trí trên sơ đồ.
* **Tình hình tài chính cá nhân:**
  * Tổng số tiền đã phải chung qua tất cả các trận.
  * Tổng số tiền đã thanh toán.
  * Số tiền còn chưa chung (nếu có), kèm danh sách chi tiết từng trận đã đóng hay chưa đóng để cầu thủ tự đối chiếu minh bạch.