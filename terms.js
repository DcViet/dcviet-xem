// The terms of use of DCFrame (IOS-R58): the same words as in the two apps (dcviet.Mobile/chung/chu.json; app.test.mjs compares them). Google Play asks for an address of its own for them.
// Change both together, and the date with them.
import { vi } from './lang.js';
export const TERMS_DATE = '31/12/2026';
/** Each section: { title, text: [paragraph] }. */
export const TERMS = [
  { title: vi('App dùng để làm gì'), text: [
    vi('DCFrame giúp xem hồ sơ kết cấu và trao đổi trong dự án. App không thay bản vẽ, thuyết minh hay chỉ dẫn kỹ thuật đã phát hành.')] },
  { title: vi('Kết quả tính'), text: [
    vi('Kết quả do phần mềm DCFrame tính từ dữ liệu của đơn vị thiết kế. Kỹ sư có chứng chỉ hành nghề kiểm tra trước khi đưa vào hồ sơ.'),
    vi('Không thi công, nghiệm thu hay đặt hàng chỉ dựa vào app.')] },
  { title: vi('Tài khoản'), text: [
    vi('Quản lý thiết kế của dự án mời bạn. Mỗi người một tài khoản, không dùng chung, không đưa mật khẩu cho người khác.'),
    vi('Quản lý thiết kế có thể đổi vai trò hoặc dừng quyền xem của bạn trong dự án.')] },
  { title: vi('Dữ liệu dự án'), text: [
    vi('Dữ liệu thuộc về đơn vị thiết kế và chủ đầu tư của dự án. Không chụp, sao chép hay chuyển cho người ngoài khi chưa được họ đồng ý.')] },
  { title: vi('Báo lỗi và ảnh'), text: [
    vi('Chỉ gửi nội dung về công trình. Không gửi nội dung xúc phạm, trái pháp luật, hoặc ảnh người khác khi họ chưa đồng ý.'),
    vi('Thấy nội dung không phù hợp: Tài khoản, Báo nội dung không phù hợp. Chúng tôi xem và gỡ.')] },
  { title: vi('Trách nhiệm'), text: [
    vi('App có thể gián đoạn khi bảo trì hoặc mất mạng. Trong giới hạn pháp luật cho phép, chúng tôi không chịu trách nhiệm cho thiệt hại do dùng app thay cho hồ sơ đã phát hành.')] },
  { title: vi('Thay đổi và luật áp dụng'), text: [
    vi('Khi điều khoản đổi, chúng tôi công bố trên website hoặc ứng dụng trước khi áp dụng. Tranh chấp giải quyết theo pháp luật Việt Nam.')] }];
