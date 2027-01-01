// The privacy policy of DCFrame: one text for the web page (site.js) and for the two apps (dcviet.Mobile/chung/chu.json holds it as plain lines; app.test.mjs compares them).
// The words are the owner's (31/12/2026), checked against what the server and the apps really do and against Law 91/2025/QH15, Decree 356/2025/NĐ-CP, App Store 5.1.1 and Google Play's User Data policy
// (docs/specs/ios-app.md, IOS-R38, R39): change the code and these words together, and the date with them.
import { vi } from './lang.js';
import { OPERATOR } from './site-info.js';

/** What it rests on, at the state's own addresses. */
export const LAWS = [
  [vi('Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15'), 'https://bocongan.gov.vn/chinh-sach-phap-luat/co-so-du-lieu-van-ban/luat-bao-ve-du-lieu-ca-nhan-1753688803'],
  [vi('Nghị định 356/2025/NĐ-CP'), 'https://vanban.chinhphu.vn/?pageid=27160&docid=216387']];
export const POLICY_DATE = '31/12/2026';
export const POLICY_INTRO = [vi('Chính sách này áp dụng cho website và ứng dụng DCFrame trên iOS và Android.'), vi('DCFrame không bán dữ liệu cá nhân và không sử dụng dữ liệu để quảng cáo.')];
/** Each section: [title, ...blocks]; a block is a paragraph, { list: [...] } or { rows: [[a, b], ...] }. */
export const POLICY = [
  [vi('Dữ liệu và mục đích sử dụng'),
    vi('Tùy vào tính năng bạn sử dụng, DCFrame xử lý các thông tin sau.'),
    { rows: [
      [vi('Họ tên, email, mật khẩu đã băm và vai trò'), vi('Xác thực tài khoản và phân quyền truy cập')],
      [vi('Thời điểm đăng nhập, địa chỉ IP và dự án đã mở'), vi('Kiểm tra hoạt động truy cập và bảo vệ tài khoản')],
      [vi('Tên, đơn vị, email, mã thiết bị và thời hạn do người cấp giấy phép cung cấp'), vi('Quản lý và xác minh giấy phép')],
      [vi('Dữ liệu dự án và các phiên bản được đăng tải'), vi('Lưu trữ, chia sẻ hồ sơ và quản lý phiên bản')],
      [vi('Nội dung báo lỗi cấu kiện, hình ảnh và tên người gửi'), vi('Chuyển thông tin đến người phụ trách và theo dõi việc xử lý')]] },
    vi('Nhật ký phản ánh hoạt động của bạn khi sử dụng dịch vụ trực tuyến có thể thuộc nhóm dữ liệu cá nhân nhạy cảm.')],
  [vi('Khi truy cập website'),
    vi('Bạn có thể xem các trang công khai mà không cần tài khoản. Nhà cung cấp hạ tầng có thể ghi nhật ký truy cập.'),
    vi('Trình duyệt lưu lựa chọn giao diện sáng hoặc tối và các tệp .dcvview bạn mở trực tiếp trên thiết bị. Thao tác mở tệp này không gửi tệp lên máy chủ. Để xóa bản lưu, chọn Mở tệp .dcvview → Xóa.'),
    vi('DCFrame không gửi hoặc lưu lời nhắn bạn soạn trên trang Liên hệ. Để gửi yêu cầu, vui lòng dùng email ở mục 12.'),
    vi('Khi bạn đăng nhập, trình duyệt lưu cookie phiên, cookie nhận diện thiết bị trong 180 ngày và thông tin về dự án đang mở.')],
  [vi('Khi sử dụng ứng dụng'),
    vi('Ứng dụng giữ tệp .dcvview bạn mở trực tiếp cho đến khi bạn xóa. Ứng dụng không lưu lại dự án được chia sẻ trên thiết bị.'),
    vi('Khi bạn đăng nhập, ứng dụng giữ thông tin phiên và mã nhận diện thiết bị trong vùng lưu trữ bảo mật của điện thoại.'),
    vi('Ứng dụng chỉ truy cập camera hoặc thư viện ảnh khi bạn đính kèm ảnh vào báo lỗi. Thiết bị nén ảnh trước khi gửi và không gửi kèm dữ liệu vị trí chụp.'),
    vi('Hệ điều hành thực hiện xác thực bằng khuôn mặt hoặc vân tay. DCFrame không nhận dữ liệu sinh trắc học của bạn.'),
    vi('Nếu bạn bật Báo tin mới, ứng dụng định kỳ kết nối với máy chủ để kiểm tra thông báo về báo lỗi.')],
  [vi('Ai có thể truy cập dữ liệu'),
    vi('Máy chủ kiểm tra quyền trước khi gửi dữ liệu cho từng người dùng.'),
    { list: [
      vi('Người dùng chỉ được xem dữ liệu thuộc phạm vi quyền của mình trong dự án.'),
      vi('Quản lý thiết kế có thể xem tên, email và vai trò của người tham gia dự án.'),
      vi('Đơn vị thiết kế và những người có cùng vai trò với người gửi trong dự án có thể xem báo lỗi.'),
      vi('Người quản trị có thể xem danh sách tài khoản và nhật ký hệ thống. Chỉ người quản trị được xem danh sách thông tin cấp giấy phép.'),
      vi('DCFrame có thể cung cấp dữ liệu cho cơ quan có thẩm quyền theo quy định pháp luật.')] }],
  [vi('Hạ tầng và việc chuyển dữ liệu ra nước ngoài'),
    vi('DCFrame sử dụng hạ tầng của Cloudflare, nhà cung cấp có trụ sở tại Hoa Kỳ. Cloudflare có thể lưu trữ và xử lý dữ liệu bên ngoài Việt Nam để cung cấp dịch vụ hạ tầng cho DCFrame.'),
    vi('DCFrame yêu cầu nhà cung cấp hạ tầng bảo vệ dữ liệu ở mức tương đương chính sách này và không dùng dữ liệu để quảng cáo.'),
    vi('Khi tạo tài khoản trên ứng dụng, bạn được hỏi riêng về việc đồng ý cho phép xử lý dữ liệu ở nước ngoài.')],
  [vi('Kết nối với dịch vụ AI'),
    vi('Kết nối AI chỉ có ở phần mềm DCFrame trên máy tính. Website và ứng dụng trên điện thoại không gửi dữ liệu cho dịch vụ AI.'),
    vi('Khi bạn chủ động kết nối với dịch vụ AI, nhà cung cấp bạn chọn có thể nhận dữ liệu trong phạm vi kết nối được cấp quyền. Việc xử lý và lưu trữ dữ liệu tại dịch vụ đó phụ thuộc vào chính sách của nhà cung cấp.'),
    vi('Chỉ kết nối khi bạn có quyền chia sẻ dữ liệu và dự án cho phép.')],
  [vi('Thời gian lưu trữ và xóa dữ liệu'),
    { list: [
      vi('Tài khoản được lưu đến khi bạn xóa, trừ phần dữ liệu pháp luật yêu cầu tiếp tục lưu giữ.'),
      vi('Phiên đăng nhập kết thúc sau 12 giờ không hoạt động hoặc sau tối đa 7 ngày kể từ khi đăng nhập, tùy thời điểm nào đến trước.'),
      vi('Các phiên bản dự án được lưu đến khi Quản lý thiết kế xóa từng phiên bản hoặc cả dự án. Để đề nghị xóa phiên bản, hãy liên hệ Quản lý thiết kế của dự án.'),
      vi('Báo lỗi, ý kiến và ảnh được lưu đến khi người gửi xóa tài khoản, hoặc Quản lý thiết kế xóa báo lỗi hay dự án.'),
      vi('Nhật ký giữ khoảng 5.000 lượt hoạt động gần nhất của cả hệ thống, lượt cũ được xóa dần.'),
      vi('Thông tin giấy phép được lưu trong thời gian cần thiết để quản lý giấy phép và thực hiện nghĩa vụ pháp lý.'),
      vi('Bản sao lưu có thể còn chứa dữ liệu trong tối đa 30 ngày sau khi dữ liệu được xóa khỏi hệ thống chính.')] },
    vi('Khi bạn xóa tài khoản, DCFrame thu hồi quyền truy cập và xóa tên, email, mật khẩu đã băm, cùng mọi báo lỗi, ý kiến và ảnh bạn đã gửi, trừ trường hợp pháp luật yêu cầu lưu giữ. Các trả lời nằm trong báo lỗi của bạn cũng bị xóa theo.'),
    vi('Dự án và các phiên bản đã đăng thuộc hồ sơ của đơn vị thiết kế nên được giữ lại, không còn tên và email của người đăng. Quản lý thiết kế có thể xóa dự án trước khi xóa tài khoản.'),
    vi('Nhật ký đã ghi trước đó vẫn còn email và địa chỉ IP của bạn cho đến khi được xóa dần như trên, để bảo vệ hệ thống.'),
    vi('Nếu nội dung hoặc ảnh do người khác gửi có thông tin cá nhân của bạn, bạn có thể yêu cầu xử lý theo mục 9.')],
  [vi('Quyền và nghĩa vụ của bạn'),
    vi('Bạn có quyền được biết về việc xử lý dữ liệu cá nhân, đồng ý, từ chối hoặc yêu cầu rút lại sự đồng ý. Việc từ chối hoặc rút lại sự đồng ý có thể ảnh hưởng đến tính năng cần sử dụng dữ liệu đó.'),
    vi('Bạn có thể xem, yêu cầu chỉnh sửa, nhận bản sao, yêu cầu xóa, hạn chế hoặc phản đối việc xử lý dữ liệu. Bạn cũng có quyền yêu cầu áp dụng biện pháp bảo vệ dữ liệu cá nhân, khiếu nại, tố cáo, khởi kiện và yêu cầu bồi thường theo quy định pháp luật.'),
    vi('Bạn có trách nhiệm bảo vệ tài khoản, cung cấp thông tin chính xác và tôn trọng quyền riêng tư của người khác khi chia sẻ hồ sơ hoặc hình ảnh.'),
    vi`Căn cứ: ${LAWS.map(([name]) => name).join(', ')}.`],
  [vi('Cách gửi yêu cầu'),
    vi('Để xóa tài khoản, vào Tài khoản → Xóa tài khoản trên ứng dụng hoặc mở trang Xóa tài khoản trên website.'),
    vi('Để thực hiện các quyền khác, hãy gửi email theo mục 12, nêu rõ yêu cầu và dữ liệu liên quan. DCFrame có thể đề nghị bạn xác minh danh tính để tránh cung cấp hoặc thay đổi dữ liệu của người khác. Không gửi mật khẩu qua email.'),
    vi('DCFrame phản hồi trong vòng 2 ngày làm việc kể từ khi nhận được yêu cầu hợp lệ. Thời hạn xử lý thông thường như sau.'),
    { rows: [
      [vi('Xem, chỉnh sửa hoặc nhận bản sao dữ liệu'), vi('10 ngày')],
      [vi('Rút lại sự đồng ý, hạn chế hoặc phản đối xử lý'), vi('15 ngày')],
      [vi('Thực hiện biện pháp bảo vệ dữ liệu cá nhân'), vi('15 ngày')],
      [vi('Xóa dữ liệu cá nhân'), vi('20 ngày')]] },
    vi('Khi cần phối hợp với bên thứ ba hoặc khi có ngoại lệ, thời hạn và phạm vi xử lý được áp dụng theo quy định pháp luật. Nếu cần gia hạn, DCFrame sẽ thông báo lý do và thời hạn dự kiến cho bạn.')],
  [vi('Bảo mật, sự cố và khiếu nại'),
    vi('DCFrame bảo vệ dữ liệu bằng cách mã hóa đường truyền (HTTPS), băm mật khẩu, kiểm soát quyền truy cập và quản lý phiên đăng nhập.'),
    vi('Nếu phát hiện truy cập trái phép hoặc có khiếu nại về bảo mật, hãy gửi email theo mục 12, mô tả sự việc và thời điểm phát hiện. DCFrame sẽ xác minh, thực hiện biện pháp xử lý phù hợp và phản hồi kết quả qua email.'),
    vi('Khi xảy ra sự cố liên quan đến dữ liệu cá nhân, DCFrame sẽ thực hiện các biện pháp khắc phục và thông báo cho cơ quan có thẩm quyền cùng người dùng bị ảnh hưởng theo quy định pháp luật.')],
  [vi('Thay đổi chính sách'),
    vi('DCFrame sẽ công bố thay đổi trên website hoặc ứng dụng trước khi áp dụng và hỏi lại sự đồng ý của bạn khi pháp luật yêu cầu.')],
  [vi('Liên hệ'),
    vi`DCFrame được vận hành độc lập tại Việt Nam. Để gửi yêu cầu hoặc khiếu nại về dữ liệu cá nhân, vui lòng liên hệ ${OPERATOR.email}.`,
    { rows: [
      [vi('Bên kiểm soát và xử lý dữ liệu cá nhân'), OPERATOR.name],
      [vi('Nơi hoạt động'), vi`${OPERATOR.place}, Việt Nam`],
      ['Email', OPERATOR.email]] }]];

/** The same text for the apps, which show titles and plain lines only: [{ title, text }]. */
export const policyLines = () => [{ title: vi('Chính sách quyền riêng tư'), text: POLICY_INTRO },
  ...POLICY.map(([title, ...blocks], i) => ({ title: `${i + 1}. ${title}`, text: blocks.flatMap((b) => (typeof b === 'string' ? b : b.list ? b.list.map((t) => `• ${t}`) : b.rows.map(([a, c]) => `• ${a}: ${c}`))) }))];
export const policyEnd = vi`Cập nhật ngày ${POLICY_DATE}.`;
