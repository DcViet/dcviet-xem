// The pages about dcviet itself (spec docs/specs/web-style.md, WST-R30...R50): what it is (a story in 3D, tale.js), the guide, the download, the contact, the privacy, and the word for an address nobody knows. Drawing sheets like the other pages in front of the console; no server, nothing of a project.
// The pictures anh-*.webp are the real windows of dcviet with a made-up building (dcvietTests/SitePicturesTests.cs, WST-R37): never a real project.
// What they claim is what docs/gitbook and docs/user-guide/mcp.md say of the program: change both together.
import { account } from './account.js';
import { CONTACT, GET, GUIDE, HOME, LEAVE, REMOVE, SAMPLE, SIGN_IN, cue, esc, pageLinks, siteFoot } from './nav.js';
import { demoHouse } from './demo-house.js';
import { install } from './offline.js';
import { LAWS, POLICY, POLICY_DATE, POLICY_INTRO } from './policy.js';
import { APP_OUT, CONTACT_INFO as WHO, DOWNLOAD, OPERATOR, SIGN_IN_AT } from './site-info.js';
import { AFTER, BEFORE, NEED } from './story-beam.js';
import { FACES, createTale } from './tale.js';
import { onPaper } from './theme.js';

const https = (url) => (/^https:\/\//.test(url) ? url : '');
/** One band of the sheet: its name in the margin, what it says beside it. */
const band = (name, body, more = '') => `<section class="band"><h2>${name}</h2><div>${body}</div>${more}</section>`;
/** The lowest story of the made-up house, as ink on paper. */
export function plan() {
  const s = demoHouse().stories[0], n = (v) => Math.round(v), y = (v) => n(21000 - v);
  return `<svg class="plan" viewBox="-900 -900 48600 22800" role="img" aria-label="Mặt bằng nhà minh họa"><g class="f">${s.slabs.map((p) => `<path d="M${p.Corners.map(([a, b]) => `${n(a)} ${y(b)}`).join('L')}Z"/>`).join('')}</g><g class="b">${s.beams.map((b) => `<path d="M${n(b.StartX)} ${y(b.StartY)}L${n(b.EndX)} ${y(b.EndY)}"/>`).join('')}</g><g class="w">${s.walls.map((w) => `<path d="M${n(w.StartX)} ${y(w.StartY)}L${n(w.EndX)} ${y(w.EndY)}"/>`).join('')}</g></svg>`;
}

/** The way of the data and of the orders: boxes and square lines. [x, y, w, h, title, words, kind]; wide or upright, the same boxes. */
function scheme(tall) {
  const B = tall
    ? { ai: [20, 10, 300, 62, 'AI của bạn', 'Claude Code, Claude Desktop, Codex', 'ai'], dcv: [20, 130, 300, 92, 'DCFrame', 'mô hình chung · bộ tính TCVN', 'dcv'], et: [20, 280, 128, 62, 'ETABS, SAFE', 'nội lực'], rv: [192, 280, 128, 62, 'Revit', 'vẽ 2D, dựng 3D'], you: [20, 404, 300, 62, 'Bạn duyệt', 'trước khi ghi ra ngoài', 'you'], out: [20, 506, 300, 62, 'Bản vẽ, báo cáo', 'PDF, DXF, Excel'] }
    : { ai: [410, 8, 300, 74, 'AI của bạn', 'Claude Code, Claude Desktop, Codex', 'ai'], dcv: [360, 150, 400, 104, 'DCFrame', 'mô hình chung · bộ tính TCVN', 'dcv'], et: [10, 165, 200, 74, 'ETABS, SAFE', 'nội lực, hình học'], rv: [910, 165, 200, 74, 'Revit', 'vẽ 2D, dựng 3D'], you: [410, 330, 300, 74, 'Bạn duyệt', 'trước khi ghi ra ngoài', 'you'], out: [910, 8, 200, 74, 'Bản vẽ, báo cáo', 'PDF, DXF, Excel'] };
  const L = tall
    ? [['M170 72V130', 'ra lệnh qua cổng MCP', 182, 105], ['M84 280V222', 'đọc', 94, 256], ['M256 280V222', 'đọc', 266, 256], ['M170 222V404', '', 0, 0], ['M84 404V342', 'ghi', 94, 378], ['M256 404V342', 'ghi', 266, 378], ['M320 176H334V537H320', '', 0, 0]]
    : [['M560 82V150', 'ra lệnh qua cổng MCP', 574, 120], ['M210 202H360', 'đọc', 272, 192], ['M910 202H760', 'đọc', 822, 192], ['M560 254V330', 'thao tác ghi', 574, 296], ['M410 367H110V239', 'ghi', 250, 357], ['M710 367H1010V239', 'ghi', 850, 357], ['M735 150V45H910', 'xuất', 808, 35]];
  return `<svg class="scheme ${tall ? 'tall' : 'wide'}" viewBox="${tall ? '0 0 340 578' : '0 0 1120 416'}" role="img" aria-label="AI của bạn ra lệnh cho DCFrame; DCFrame đọc ETABS, SAFE và Revit, tính, xuất bản vẽ và báo cáo; việc ghi vào ETABS, Revit chờ bạn duyệt"><defs><marker id="${tall ? 'mt' : 'mw'}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto"><path d="M0 1L9 5L0 9z"/></marker></defs>`
    + L.map(([d, t, x, y]) => `<path class="l" d="${d}" marker-end="url(#${tall ? 'mt' : 'mw'})"/>${t ? `<text class="t" x="${x}" y="${y}">${t}</text>` : ''}`).join('')
    + Object.values(B).map(([x, y, w, h, a, b, k = '']) => `<g class="${k}"><rect x="${x}" y="${y}" width="${w}" height="${h}"/><text class="n" x="${x + w / 2}" y="${y + h / 2 - 9}">${a}</text><text class="s" x="${x + w / 2}" y="${y + h / 2 + 14}">${b}</text></g>`).join('') + '</svg>';
}

/** A made-up order, step by step, with the box dcviet shows before it writes: the reader answers it. */
const order = `<div class="order" aria-label="Minh họa một lần AI vận hành DCFrame"><header><b>AI của bạn → DCFrame</b><span>minh họa</span></header>
  <p class="ask"><small>Bạn nói</small>Dựng thép tầng 7 vào Revit. Chỉ những dầm đã đạt.</p>
  <ol><li><span>Đọc trạng thái dự án</span><code>workspace.state</code></li><li><span>Tầng 7 có 14 dầm: 12 đạt, 2 không đạt</span><code>beam.table</code></li><li><span>12 dầm đạt đã gán với dầm Revit</span><code>match.rows</code></li><li><span>Dựng thép: chờ bạn duyệt</span><code>revit.build-rebar</code></li></ol>
  <div class="box" role="group" aria-label="Hộp xác nhận minh họa"><b>claude-code đề nghị — Dựng thép 3D trong Revit</b><p>12 dầm tầng 7 đã đạt. Bỏ qua 2 dầm chưa đạt.</p><span><button type="button" data-do="no">Không</button><button type="button" class="yes" data-do="yes">Đồng ý</button></span></div><p class="end" role="status"></p></div>`;

/** A real window of dcviet. Pressed, it opens as large as it was taken. */
const shot = (name, w, h, alt, lazy = true) => `<img src="./anh-${name}.webp" width="${w}" height="${h}" alt="${alt}"${lazy ? ' loading="lazy"' : ''} decoding="async">`;
const MADE = 'Ảnh chụp DCFrame với công trình minh họa';

/** What is asked of the beam and what it can take, a line each; the mark stands where the two are equal. The numbers are the ones of the design engine (story-beam.js). */
const gauge = (r) => `<dl class="gauge">${[['Uốn', NEED.M, r.Mu, 'kN·m', 0, 'thiếu', 'nội lực / khả năng'], ['Cắt', NEED.Q, r.Qu, 'kN', 0, 'thiếu', 'nội lực / khả năng'], ['Nứt', r.crack, NEED.crackLimit, 'mm', 2, 'vượt giới hạn', 'bề rộng / giới hạn']].map(([name, need, can, unit, n, short, what]) => { const v = (x) => (n ? x.toFixed(n).replace('.', ',') : String(Math.floor(x))), ok = need <= can; return `<div class="${ok ? 'ok' : 'bad'}"><dt>${name}</dt><dd><i style="--w:${Math.min(100, (need / can) * 80).toFixed(1)}%"></i><span>${v(need)} / ${v(can)} ${unit}<small>${what}</small></span><b>${ok ? 'đạt' : short}</b></dd></div>`; }).join('')}</dl>`;
/** The story: name, one line, the real window that does it, the numbers if any. */
const TALE = [
  ['Đọc mô hình', 'Dữ liệu ETABS, Revit, SAFE về chung một mô hình.', ['cua-so', 2397, 1437, 'Cửa sổ DCFrame: cây dự án, mặt bằng, mô hình 3D và thuộc tính']],
  ['Nội lực', 'Mô men, lực cắt, mô men xoắn theo từng vùng của dầm.', ['bo-tri', 2247, 1305, 'Biểu đồ mô men, lực cắt và ba mặt cắt của một dầm']],
  ['Kiểm tra TCVN', 'So nội lực với khả năng chịu lực. Dầm này thiếu về uốn, vết nứt quá rộng.', ['kiem-tra', 1882, 921, 'Bảng thiết kế trực quan của một dầm không đạt ở gối trái'], BEFORE],
  ['Bố trí thép', 'Thêm 2Ø20 ở lớp dưới, tính lại: đạt cả uốn, cắt và nứt.', ['thep-3d', 1620, 690, 'Lồng thép 3D của một dầm'], AFTER],
  ['Bản vẽ', 'Xuất PDF, DXF.<br>Dựng 2D, 3D trực tiếp vào dự án Revit.', ['ban-ve', 2600, 1840, 'Tờ bản vẽ thép dầm'], null, ['khai-trien', 1942, 818, 'Bảng khai triển thanh thép']]];
const pic = (p, kind = '') => `<button type="button" class="pic ${kind || p[0]}" data-do="zoom" aria-label="Xem lớn: ${p[3]}">${shot(...p)}</button>`;
const about = () => `<section class="tale" data-face="0" aria-label="DCFrame thiết kế một dầm"><div class="stage">
    <div class="leaf first" data-i="0"><h1>Môi trường<br>thiết kế <span>kết cấu</span><br>cho kỹ sư và AI.</h1><p>Liền mạch từ mô hình tính toán đến bản vẽ thi công theo tiêu chuẩn Việt Nam.</p><p class="go2">${https(DOWNLOAD.url) ? `<a class="main" href="${GET}">Tải về DCFrame</a>` : `<a class="main" href="${CONTACT}">Đăng ký dùng thử</a>`}<a href="${SAMPLE}">Xem dự án mẫu</a></p></div>${cue('data-do="scene" data-i="1"')}
    ${TALE.map(([name, words, p, r, more], i) => `<article class="leaf${r ? ' sums' : ''}" data-i="${i + 1}"><header><i>${i + 1}</i><h2>${name}</h2></header><p>${words}</p>${r ? gauge(r) : ''}${more ? pic(more, 'more') : ''}${pic(p)}</article>`).join('')}
    <nav class="strip" aria-label="Các bước">${TALE.map(([name], i) => `<button type="button" data-do="scene" data-i="${i + 1}" aria-label="${name}"><i>${i + 1}</i><em>${name}</em></button>`).join('')}</nav></div></section>
  <div class="sheet"><p class="made">Dầm và nội lực minh họa; kết quả do bộ tính DCFrame cho ra. Ảnh chụp DCFrame với công trình minh họa.</p>
  <section class="talk"><div><h2>Bạn nói.<br>AI làm.<br>Bạn duyệt.</h2><p>Nối Claude Code, Claude Desktop hoặc Codex với DCFrame để hỏi về mô hình và giao việc thiết kế.</p><p>Theo mặc định, DCFrame chờ bạn duyệt trước khi ghi vào ETABS, Revit.</p><p class="go2"><a href="${GUIDE}">Cách nối AI</a></p></div>${order}</section>
  <section class="pair two"><a href="${SAMPLE}">${plan()}<b>Chia sẻ trên web</b><span>Chủ đầu tư, nhà thầu xem trên máy tính, điện thoại, không cần cài DCFrame. Mỗi bên thấy phần được cấp quyền.</span></a><div>${pic(['cot-vach', 728, 890, 'Mặt bằng cột, vách đọc từ ETABS'])}<b>Cột, vách, sàn</b><span>Đọc và đối chiếu mô hình. Phần tính toán đang được phát triển.</span></div></section>
  <p class="made">Kỹ sư có chứng chỉ hành nghề kiểm tra kết quả trước khi đưa vào hồ sơ.</p>${siteFoot()}</div>`;

/** The head of an ordinary page: its name, one line. */
const top = (name, words) => `<section class="hero short"><div><h1>${name}</h1><p>${words}</p></div></section>`;
const steps = (list) => `<ol class="steps">${list.map(([name, words, code]) => `<li><b>${name}</b><span>${words}</span>${code ? `<code>${code}</code>` : ''}</li>`).join('')}</ol>`;
const table = (rows) => `<table><tbody>${rows.map(([a, b]) => `<tr><th scope="row">${a}</th><td>${b}</td></tr>`).join('')}</tbody></table>`;

const downloads = () => `<div class="sheet">${top('Tải về', 'Thiết kế trên Windows. Xem trên mọi máy.')}
  ${band('DCFrame cho Windows', `${https(DOWNLOAD.url)
    ? `<p class="go2"><a class="main" href="${esc(https(DOWNLOAD.url))}" rel="noopener">Tải DCFrame ${esc(DOWNLOAD.version)}</a><span>${esc([DOWNLOAD.date, DOWNLOAD.size].filter(Boolean).join(' · '))}</span><a href="${GUIDE}">Cách cài</a></p>${DOWNLOAD.sha256 ? `<p>SHA-256 <code>${esc(DOWNLOAD.sha256)}</code></p>` : ''}<p>Mỗi máy cần một giấy phép. Mở chương trình, sao chép mã máy rồi gửi để nhận.</p>`
    : `${steps([['Đăng ký', 'Gửi yêu cầu dùng thử qua email. Trang Liên hệ soạn sẵn thư cho bạn.'], ['Nhận bộ cài', 'Một tệp ZIP, giải nén là chạy. Không cần quyền quản trị.'], ['Lấy giấy phép', 'Mở chương trình, sao chép mã máy rồi gửi lại. Mỗi máy một giấy phép.']])}<p class="go2"><a class="main" href="${CONTACT}">Đăng ký dùng thử</a><a href="${GUIDE}">Cách cài</a></p>`}`)}
  ${band('Máy cần có', table([['Windows', '10 (từ bản 1903) hoặc 11, 64-bit'], ['ETABS', '2016, hoặc từ 18 trở lên'], ['Revit', 'Nhiều phiên bản. Bộ cài hiện kèm add-in cho Revit 2024.'], ['SAFE', '22'], ['AI', 'Không bắt buộc. Cầu nối MCP có sẵn trong bộ cài.']]) + '<p>Không có ETABS hay Revit vẫn mở xem được dự án đã lưu.</p>')}
  ${band('Phạm vi tính', table([['Đã có', 'Dầm: uốn, cắt, xoắn, vết nứt theo TCVN 5574:2018; neo, nối, cắt thép.'], ['Đang phát triển', 'Cột, vách, sàn.'], ['Chưa có', 'Độ võng, kháng chấn TCVN 9386:2012, lực dọc trong dầm, tiết diện chữ T.']]))}
  ${band('Xem trên web', `<p>Mở bằng trình duyệt trên máy tính, điện thoại. Cần internet để xem.</p><p class="go2"><a class="main" href="${SAMPLE}">Xem dự án mẫu</a><button type="button" data-do="install" hidden>Cài lên máy này</button></p>`)}${siteFoot()}</div>`;

/** The guide: what docs/gitbook (bat-dau/quy-trinh.md, huong-dan) says at length, in the fewest words. */
const guide = () => { const parts = [
  ['Xem dự án', table([['Có lời mời', 'Mở đường dẫn trong lời mời, đặt mật khẩu, rồi chọn dự án.'], ['Có tệp .dcvview', `Ở trang <a href="${SIGN_IN}">Đăng nhập</a>, bấm Mở tệp .dcvview. Không cần tài khoản, tệp ở lại trên máy bạn.`], ['Muốn xem thử', `Mở <a href="${SAMPLE}">dự án mẫu</a>, chọn tầng, rồi bấm một dầm.`], ['Thấy chỗ sai', 'Trong dự án được chia sẻ, chọn cấu kiện rồi bấm Báo lỗi. Ghi ý kiến, kèm ảnh nếu có.']])],
  ['Cài lần đầu', steps([['Giải nén', 'Chuột phải tệp ZIP › Properties, tích Unblock, rồi giải nén. Không cần quyền quản trị.'], ['Mở chương trình', `Chạy dcvietUI.exe trong thư mục app. Nếu Windows cảnh báo và bạn chưa chắc nguồn tệp, hãy dừng lại và <a href="${CONTACT}">hỏi chúng tôi</a>.`], ['Nhập giấy phép', 'Sao chép thông tin có mã máy, gửi người cấp phép. Nhận giấy phép thì dán vào chương trình.'], ['Cài add-in Revit', 'Nếu dùng Revit: đóng Revit, chạy Install-RevitAddin.cmd, rồi mở lại Revit.']])],
  ['Thiết kế dầm', steps([['Kết nối mô hình', 'Nối ETABS, Revit với DCFrame. Mô hình ETABS cần phân tích xong để lấy nội lực.'], ['Thiết lập', 'Vật liệu, lớp bê tông bảo vệ, giới hạn bề rộng vết nứt.'], ['Tính toán', 'Xem phương án thép và kết quả kiểm tra của từng dầm, rồi áp dụng.'], ['Khai triển', 'Xem lại neo, nối, cắt thép và vùng đai.'], ['Xuất bản vẽ', 'Xuất PDF, DXF và báo cáo. Dựng 2D, 3D trực tiếp vào dự án Revit.']])],
  ['Nối AI', `${scheme(false)}${scheme(true)}<p>Trước khi nối, kiểm tra dự án có cho phép gửi dữ liệu tới nhà cung cấp AI không.</p>${steps([['Bật cổng', 'Trong DCFrame, mở Cài đặt › Điều khiển từ ngoài (MCP) và tích cho phép. Cổng tắt sẵn, chỉ mở trên máy bạn.'], ['Nối', 'Bấm nút sao chép dành cho AI bạn dùng. Claude Code, Codex: dán vào cửa sổ lệnh. Claude Desktop: dán vào tệp cấu hình.'], ['Giao việc', '“Tính lại tầng 7 và cho tôi biết dầm nào không đạt.”'], ['Duyệt', 'Đọc hộp xác nhận của DCFrame trước khi cho ghi vào ETABS, Revit.']])}<p>Nối được: Claude Code, Claude Desktop, Codex, OpenAI Agents SDK. Chưa nối được: ChatGPT.</p>`],
  ['Chia sẻ trên web', steps([['Xuất gói', 'Trong DCFrame: Báo cáo › Xem trên web › Xuất gói xem… Chọn một hoặc nhiều tầng.'], ['Đăng lên', 'Quản lý thiết kế đăng nhập, bấm Đăng các tệp .dcvview. Chọn được nhiều tệp.'], ['Mời người xem', 'Thêm email, chọn vai trò, rồi gửi đường dẫn mời cho người đó.'], ['Phát hành', 'Bấm Phát hành thì đơn vị thi công mới xem được bản đó. Các bên khác luôn xem bản mới nhất.']])],
  ['Hỏi đáp', `<div class="faq">${[
    ['AI có tự ghi vào ETABS, Revit không?', 'Mặc định là không, mọi thao tác ghi chờ bạn duyệt. Nếu bạn bật chế độ tự động, AI ghi mà không hỏi lại.'],
    ['Dữ liệu dự án có bị gửi ra ngoài không?', 'DCFrame không tự gửi dữ liệu dự án. Dự án bạn đăng để chia sẻ thì nằm trên máy chủ. Nối AI thì phần AI đọc được sẽ tới nhà cung cấp AI đó.'],
    ['Không có Revit thì dùng được không?', 'Được. Có ETABS là đủ để tính, khai triển và xuất bản vẽ. Vài báo cáo cần tên dầm từ Revit.'],
    ['Người xem có phải cài DCFrame không?', 'Không. Mở bằng trình duyệt trên máy tính hoặc điện thoại.'],
    ['Kết quả đưa thẳng vào hồ sơ được không?', 'Không. Kỹ sư có chứng chỉ hành nghề phải kiểm tra trước.']].map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('')}</div><p class="go2"><a href="${CONTACT}">Hỏi điều khác</a></p>`]];
  return `<div class="sheet"><section class="hero short"><div><h1>Hướng dẫn</h1><nav class="jump" aria-label="Các mục">${parts.map(([name], i) => `<button type="button" data-do="jump" data-i="${i}">${name}</button>`).join('')}</nav></div></section>${parts.map(([name, body]) => band(name, body)).join('')}${siteFoot()}</div>`; };

/** The words are in policy.js, the same for the apps; here they get their links. */
const policyWords = (t) => LAWS.reduce((s, [name, url]) => s.replace(name, `<a href="${esc(url)}" rel="noopener">${name}</a>`), esc(t)).replace(esc(OPERATOR.email), (m) => `<a href="mailto:${m}">${m}</a>`).replace('trang Xóa tài khoản', `trang <a href="${REMOVE}">Xóa tài khoản</a>`);
const policyBlock = (b) => (typeof b === 'string' ? `<p>${policyWords(b)}</p>` : b.list ? `<ul>${b.list.map((t) => `<li>${policyWords(t)}</li>`).join('')}</ul>` : `<div class="law">${table(b.rows.map((r) => r.map(policyWords)))}</div>`);
const privacy = () => `<div class="sheet">${top('Chính sách quyền riêng tư', `${POLICY_INTRO.join(' ')} Cập nhật ngày ${POLICY_DATE}.`)}
  ${POLICY.map(([name, ...blocks], i) => band(`${i + 1}. ${name}`, blocks.map(policyBlock).join(''))).join('')}${siteFoot()}</div>`;

/** Where an account is deleted: on this server, or on the one that holds the accounts when these pages stand on a plain web host; '' without any. */
const leaveAt = () => (account.state !== 'none' ? LEAVE : https(SIGN_IN_AT) ? new URL(LEAVE, SIGN_IN_AT).href : '');
/** Deleting an account without the app at hand: the address that Google Play asks for (docs/specs/ios-app.md, IOS-R35). It says what kho.mjs does (forget): change both together. */
const remove = () => `<div class="sheet">${top('Xóa tài khoản', 'Dành cho tài khoản DCFrame, phần mềm của dcviet.')}
  ${band('Tự xóa', `<p>Đăng nhập, nhập lại mật khẩu, rồi bấm Xóa tài khoản. Tài khoản mất ngay và không lấy lại được.</p>${APP_OUT ? '<p>Trong ứng dụng: Tài khoản, rồi Xóa tài khoản.</p>' : ''}${leaveAt() ? `<p class="go2"><a class="main" href="${esc(leaveAt())}">Xóa tài khoản</a></p>` : ''}`)}
  ${WHO.email ? band('Quên mật khẩu', `<p>Gửi email từ địa chỉ của tài khoản tới <a href="mailto:${esc(WHO.email)}?subject=${encodeURIComponent('Xóa tài khoản DCFrame')}">${esc(WHO.email)}</a>, ghi “Xóa tài khoản DCFrame”. Chúng tôi xóa giúp và trả lời bạn.</p>`) : ''}
  ${band('Xóa và giữ', table([['Xóa ngay', 'Họ tên, email, mật khẩu, quyền xem mọi dự án, các máy đã nhận ra. Mọi báo lỗi, ý kiến và ảnh bạn đã gửi, cùng các trả lời trong báo lỗi của bạn.'], ['Ở lại', 'Dự án bạn đã đăng: thuộc hồ sơ của đơn vị thiết kế, không còn tên và email của bạn. Quản lý thiết kế muốn xóa cả dự án thì xóa dự án trước.'], ['Nhật ký', 'Email, lần đăng nhập, địa chỉ mạng: giữ để bảo vệ máy chủ, tới khi bị dòng mới thay.'], ['Bản sao lưu', 'Nơi đặt máy chủ giữ thêm tối đa 30 ngày.']]))}${siteFoot()}</div>`;

const lost = () => `<div class="sheet">${top('Không có trang này', 'Địa chỉ sai, hoặc trang đã đổi chỗ.')}<div class="back2"><p class="go2"><a class="main" href="${HOME}">Về trang chủ</a><a href="${SAMPLE}">Xem dự án mẫu</a><a href="${SIGN_IN}">Đăng nhập</a></p></div>${siteFoot()}</div>`;

/** What can be asked for: its name, how the letter begins, what the writer is reminded to say. */
const NEEDS = [['Đăng ký dùng thử DCFrame', 'Tôi muốn dùng thử DCFrame trên Windows. Nhờ gửi giúp bộ cài. Mở chương trình xong, tôi sẽ gửi mã máy để nhận giấy phép.', 'Đơn vị, loại công trình, phiên bản ETABS và Revit đang dùng…'],
  ['Đưa dự án lên web để chia sẻ', 'Tôi muốn đưa dự án lên web để chia sẻ với các bên. Nhờ mở giúp tài khoản Quản lý thiết kế.', 'Đơn vị, số dự án, số người xem…'],
  ['Không mở được dự án trên web', 'Tôi không mở được dự án được chia sẻ trên web.', 'Quên mật khẩu, hoặc trang báo gì, trên máy nào…'],
  ['Góp ý, báo lỗi phần mềm', 'Tôi muốn góp ý hoặc báo lỗi về DCFrame.', 'Đang làm gì, thấy gì, phiên bản nào…']];
const contact = () => {
  const zalo = https(WHO.zalo) || (WHO.zalo ? 'https://zalo.me/' + WHO.zalo.replace(/\D/g, '') : '');
  const rows = [WHO.name && ['Phụ trách', esc(WHO.name)], WHO.email && ['Email', `<a href="mailto:${esc(WHO.email)}">${esc(WHO.email)}</a>`], WHO.phone && ['Điện thoại', `<a href="tel:${esc(WHO.phone.replace(/[^\d+]/g, ''))}">${esc(WHO.phone)}</a>`], zalo && ['Zalo', `<a href="${esc(zalo)}" rel="noopener">${esc(WHO.zalo)}</a>`], WHO.address && ['Địa chỉ', esc(WHO.address)]].filter(Boolean);
  return `<div class="sheet">${top('Liên hệ', 'Đăng ký dùng thử, chia sẻ dự án trên web, góp ý hoặc báo lỗi.')}
  ${band(rows.length > 1 ? 'Liên lạc' : 'Email', rows.length === 1 && WHO.email ? `<p>${rows[0][1]}</p>` : rows.length ? `<table><tbody>${rows.map(([a, b]) => `<tr><th scope="row">${a}</th><td>${b}</td></tr>`).join('')}</tbody></table>` : '<p class="soon"><b>Địa chỉ liên hệ đang được cập nhật.</b> Nếu đã có người gửi DCFrame cho bạn, hãy nhắn người đó.</p>')}
  ${band('Soạn thư', `<form class="write" novalidate><div><label for="cNeed">Việc cần hỗ trợ</label><select id="cNeed">${NEEDS.map(([n]) => `<option>${n}</option>`).join('')}</select><label for="cName">Họ và tên</label><input id="cName" autocomplete="name"><label for="cMail">Email</label><input id="cMail" type="email" autocomplete="email" autocapitalize="none" spellcheck="false"><label for="cTel">Số điện thoại</label><input id="cTel" type="tel" autocomplete="tel"><label for="cText">Thông tin thêm</label><textarea id="cText" rows="4"></textarea></div>
    <div><label for="cOut">Thư của bạn</label><textarea id="cOut" rows="14" readonly></textarea><p>${WHO.email ? 'Bấm Soạn email, xem lại rồi bấm Gửi trong ứng dụng email.' : 'Sao chép rồi dán vào Zalo hoặc email.'} Trang này không tự gửi, không lưu gì. Đừng ghi mật khẩu vào thư.</p><p class="go2">${WHO.email ? '<button type="button" class="main" data-do="mail">Soạn email</button>' : ''}<button type="button"${WHO.email ? '' : ' class="main"'} data-do="copy">Sao chép</button></p><p class="told" role="status"></p></div></form>`)}${siteFoot()}</div>`;
};
const PAGES = { about: ['Giới thiệu', about], guide: ['Hướng dẫn', guide], get: ['Tải về', downloads], contact: ['Liên hệ', contact], privacy: ['Chính sách quyền riêng tư', privacy], remove: ['Xóa tài khoản', remove], lost: ['Không có trang này', lost] };
export const SITE_PAGES = Object.keys(PAGES);

/** on: { open() } the project on the screen behind, if any. open(name): one of SITE_PAGES. */
export function createSite(host, on) {
  const q = (s) => host.querySelector(s); let title = '', story = null;
  /** The story goes with the scrolling; without 3D its steps stand one under the other as an ordinary page. */
  function tell() {
    const t = q('.tale'), cards = [...t.querySelectorAll('.leaf')], flat = () => { t.classList.add('flat'); cards.forEach((c) => { c.inert = false; }); };
    t.querySelectorAll('img').forEach((m) => { m.decoding = 'sync'; m.loading = 'eager'; }); // a card never comes with an empty picture; the pictures of the next scene are made ready ahead
    const face = (i) => { cards[i + 1]?.querySelectorAll('img').forEach((m) => m.decode().catch(() => {})); t.dataset.face = i; cards.forEach((c, j) => { c.inert = j !== i; c.classList.toggle('on', j === i); }); t.querySelectorAll('.strip [data-do=scene]').forEach((b) => { const on = +b.dataset.i === i; b.classList.toggle('on', on); if (on) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); }); };
    if (cards.length !== FACES) throw new Error('site: a scene without its words'); face(0);
    try { story = createTale(t, host, { face, lost: () => { story = null; flat(); } }); } catch (e) { console.warn('tale:', e.message); flat(); }
  }
  function zoom(img) {
    const d = document.createElement('dialog'); d.className = 'big paper'; d.innerHTML = `<div><img src="${img.getAttribute('src')}" alt="${esc(img.alt)}" width="${img.getAttribute('width')}" height="${img.getAttribute('height')}"></div><footer><span>${esc(img.alt)} · dữ liệu minh họa</span><button type="button">Đóng</button></footer>`;
    d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('button')) d.close(); }); d.addEventListener('close', () => d.remove()); host.append(d); d.showModal();
  }
  function open(name) {
    const [text, body] = PAGES[name]; story?.stop(); story = null; title = `${text} · DCFrame`;
    host.innerHTML = `${pageLinks(name, on.open(), false)}<main tabindex="-1">${body()}</main>`; host.hidden = false; host.scrollTop = 0; document.body.classList.add('sited'); onPaper();
    q('.pages [aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); q('main').focus({ preventScroll: true }); offer(); if (name === 'about') tell(); if (name === 'contact') { q('.write').addEventListener('input', write); write(); }
  }
  function close() { if (host.hidden) return; story?.stop(); story = null; host.hidden = true; host.innerHTML = ''; document.body.classList.remove('sited'); onPaper(); }
  function offer() { const b = q('[data-do=install]'); if (b) b.hidden = !install.possible; }
  const v = (id) => q('#' + id).value.trim();
  function write() { const [, words, hint] = NEEDS.find(([n]) => n === v('cNeed')), who = [['Họ và tên', 'cName'], ['Email', 'cMail'], ['Điện thoại', 'cTel']].filter(([, id]) => v(id)).map(([name, id]) => `${name}: ${v(id)}`).join('\n'); q('#cText').placeholder = hint; q('#cOut').value = ['Chào DCFrame,', words, v('cText'), who].filter(Boolean).join('\n\n'); q('.told').textContent = ''; }
  host.addEventListener('submit', (e) => e.preventDefault());
  host.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-do]'); if (!b) return; const what = b.dataset.do, i = +b.dataset.i;
    if (what === 'scene') { story?.go(i); return; }
    if (what === 'jump') { const h = host.querySelectorAll('.band>h2')[i]; h.tabIndex = -1; h.focus({ preventScroll: true }); h.parentElement.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); return; }
    if (what === 'zoom') { zoom(b.querySelector('img')); return; }
    if (what === 'yes' || what === 'no') { const o = q('.order'); o.dataset.said = what; q('.order .end').innerHTML = (what === 'yes' ? 'Đã dựng thép cho 12 dầm trong Revit. AI báo lại 2 dầm còn phải sửa.' : 'Không có gì được ghi vào Revit. AI nhận câu trả lời: từ chối.') + ' <button type="button" data-do="again">Xem lại</button>'; q('.order .end button').focus({ preventScroll: true }); }
    else if (what === 'again') { q('.order').outerHTML = order; }
    else if (what === 'install') { await install.ask(); offer(); }
    else if (what === 'copy') { const t = q('#cOut'); t.select(); try { await navigator.clipboard.writeText(t.value); q('.told').textContent = WHO.email ? `Đã sao chép. Dán vào email, gửi tới ${WHO.email}.` : 'Đã sao chép. Dán vào email hoặc Zalo để gửi.'; } catch { q('.told').textContent = 'Trình duyệt không cho sao chép. Chọn nội dung thư rồi chép bằng tay.'; } }
    else if (what === 'mail') { location.href = `mailto:${WHO.email}?subject=${encodeURIComponent('DCFrame: ' + v('cNeed'))}&body=${encodeURIComponent(q('#cOut').value.replace(/\n/g, '\r\n'))}`; q('.told').textContent = 'Không thấy ứng dụng email mở ra thì bấm Sao chép.'; }
  });
  return { open, close, offer, repaint() { story?.repaint(); }, get isOpen() { return !host.hidden; }, get title() { return title; } };
}
