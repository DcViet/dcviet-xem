// The pages about dcviet itself (spec docs/specs/web-style.md, WST-R30...R50): what it is (a story in 3D, tale.js), the guide, the download, the contact, the privacy, and the word for an address nobody knows. Drawing sheets like the other pages in front of the console; no server, nothing of a project.
// The pictures anh-*.webp are the real windows of dcviet with a copy of a real project, its name and the names of its files replaced, the steel arranged for the picture; approved by the user one by one (WST-R37).
// What they claim is what docs/gitbook and docs/user-guide/mcp.md say of the program: change both together.
import { POINT, TRANSLATED, vi } from './lang.js';
import { account } from './account.js';
import { CONTACT, GET, GUIDE, HOME, LEAVE, PRIVACY, REMOVE, SAMPLE, SIGN_IN, cue, esc, pageLinks, siteFoot } from './nav.js';
import { demoHouse } from './demo-house.js';
import { install } from './offline.js';
import { LAWS, POLICY, POLICY_DATE, POLICY_INTRO } from './policy.js';
import { APP_OUT, CONTACT_INFO as WHO, DOWNLOAD, OPERATOR, SIGN_IN_AT } from './site-info.js';
import { AFTER, BEFORE, NEED } from './story-beam.js';
import { TERMS, TERMS_DATE } from './terms.js';
import { FACES, createTale } from './tale.js';
import { onPaper } from './theme.js';

const https = (url) => (/^https:\/\//.test(url) ? url : '');
/** One band of the sheet: its name in the margin, what it says beside it. */
const band = (name, body, more = '') => `<section class="band"><h2>${name}</h2><div>${body}</div>${more}</section>`;
/** The lowest story of the made-up house, as ink on paper. */
export function plan() {
  const s = demoHouse().stories[0], n = (v) => Math.round(v), y = (v) => n(21000 - v);
  return vi`<svg class="plan" viewBox="-900 -900 48600 22800" role="img" aria-label="Mặt bằng nhà minh họa"><g class="f">${s.slabs.map((p) => `<path d="M${p.Corners.map(([a, b]) => `${n(a)} ${y(b)}`).join('L')}Z"/>`).join('')}</g><g class="b">${s.beams.map((b) => `<path d="M${n(b.StartX)} ${y(b.StartY)}L${n(b.EndX)} ${y(b.EndY)}"/>`).join('')}</g><g class="w">${s.walls.map((w) => `<path d="M${n(w.StartX)} ${y(w.StartY)}L${n(w.EndX)} ${y(w.EndY)}"/>`).join('')}</g></svg>`;
}

/** The way of the data and of the orders: boxes and square lines. [x, y, w, h, title, words, kind]; wide or upright, the same boxes. */
function scheme(tall) {
  const B = tall
    ? { ai: [20, 10, 300, 62, vi('AI của bạn'), 'Claude Code, Claude Desktop, Codex', 'ai'], dcv: [20, 130, 300, 92, 'DCFrame', vi('mô hình chung · bộ tính TCVN'), 'dcv'], et: [20, 280, 128, 62, 'ETABS, SAFE', vi('nội lực')], rv: [192, 280, 128, 62, 'Revit', vi('vẽ 2D, dựng 3D')], you: [20, 404, 300, 62, vi('Bạn duyệt'), vi('trước khi ghi ra ngoài'), 'you'], out: [20, 506, 300, 62, vi('Bản vẽ, báo cáo'), 'PDF, DXF, Excel'] }
    : { ai: [410, 8, 300, 74, vi('AI của bạn'), 'Claude Code, Claude Desktop, Codex', 'ai'], dcv: [360, 150, 400, 104, 'DCFrame', vi('mô hình chung · bộ tính TCVN'), 'dcv'], et: [10, 165, 200, 74, 'ETABS, SAFE', vi('nội lực, hình học')], rv: [910, 165, 200, 74, 'Revit', vi('vẽ 2D, dựng 3D')], you: [410, 330, 300, 74, vi('Bạn duyệt'), vi('trước khi ghi ra ngoài'), 'you'], out: [910, 8, 200, 74, vi('Bản vẽ, báo cáo'), 'PDF, DXF, Excel'] };
  const L = tall
    ? [['M170 72V130', vi('ra lệnh qua cổng MCP'), 182, 105], ['M84 280V222', vi('đọc'), 94, 256], ['M256 280V222', vi('đọc'), 266, 256], ['M170 222V404', '', 0, 0], ['M84 404V342', 'ghi', 94, 378], ['M256 404V342', 'ghi', 266, 378], ['M320 176H334V537H320', '', 0, 0]]
    : [['M560 82V150', vi('ra lệnh qua cổng MCP'), 574, 120], ['M210 202H360', vi('đọc'), 272, 192], ['M910 202H760', vi('đọc'), 822, 192], ['M560 254V330', vi('thao tác ghi'), 574, 296], ['M410 367H110V239', 'ghi', 250, 357], ['M710 367H1010V239', 'ghi', 850, 357], ['M735 150V45H910', vi('xuất'), 808, 35]];
  return vi`<svg class="scheme ${tall ? 'tall' : 'wide'}" viewBox="${tall ? '0 0 340 578' : '0 0 1120 416'}" role="img" aria-label="AI của bạn ra lệnh cho DCFrame; DCFrame đọc ETABS, SAFE và Revit, tính, xuất bản vẽ và báo cáo; việc ghi vào ETABS, Revit chờ bạn duyệt"><defs><marker id="${tall ? 'mt' : 'mw'}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto"><path d="M0 1L9 5L0 9z"/></marker></defs>`
    + L.map(([d, t, x, y]) => `<path class="l" d="${d}" marker-end="url(#${tall ? 'mt' : 'mw'})"/>${t ? `<text class="t" x="${x}" y="${y}">${t}</text>` : ''}`).join('')
    + Object.values(B).map(([x, y, w, h, a, b, k = '']) => `<g class="${k}"><rect x="${x}" y="${y}" width="${w}" height="${h}"/><text class="n" x="${x + w / 2}" y="${y + h / 2 - 9}">${a}</text><text class="s" x="${x + w / 2}" y="${y + h / 2 + 14}">${b}</text></g>`).join('') + '</svg>';
}

/** A made-up order, step by step, with the box dcviet shows before it writes: the reader answers it. */
const order = vi`<div class="order" aria-label="Minh họa một lần AI vận hành DCFrame"><header><b>AI của bạn → DCFrame</b><span>minh họa</span></header>
  <p class="ask"><small>Bạn nói</small>Dựng thép tầng 7 vào Revit. Chỉ những dầm đã đạt.</p>
  <ol><li><span>Đọc trạng thái dự án</span><code>workspace.state</code></li><li><span>Tầng 7 có 14 dầm: 12 đạt, 2 không đạt</span><code>beam.table</code></li><li><span>12 dầm đạt đã gán với dầm Revit</span><code>match.rows</code></li><li><span>Dựng thép: chờ bạn duyệt</span><code>revit.build-rebar</code></li></ol>
  <div class="box" role="group" aria-label="Hộp xác nhận minh họa"><b>claude-code đề nghị — Dựng thép 3D trong Revit</b><p>12 dầm tầng 7 đã đạt. Bỏ qua 2 dầm chưa đạt.</p><span><button type="button" data-do="no">Không</button><button type="button" class="yes" data-do="yes">Đồng ý</button></span></div><p class="end" role="status"></p></div>`;

/** A real window of dcviet. Pressed, it opens as large as it was taken. */
const shot = (name, w, h, alt, lazy = true) => `<img src="./anh-${name}.webp" width="${w}" height="${h}" alt="${alt}"${lazy ? ' loading="lazy"' : ''} decoding="async">`;
const MADE = vi('dự án thật, thép bố trí thử');

/** What is asked of the beam and what it can take, a line each; the mark stands where the two are equal. The numbers are the ones of the design engine (story-beam.js). */
const gauge = (r) => `<dl class="gauge">${[[vi('Uốn'), NEED.M, r.Mu, 'kN·m', 0, vi('thiếu'), vi('nội lực / khả năng')], [vi('Cắt'), NEED.Q, r.Qu, 'kN', 0, vi('thiếu'), vi('nội lực / khả năng')], [vi('Nứt'), r.crack, NEED.crackLimit, 'mm', 2, vi('vượt giới hạn'), vi('bề rộng / giới hạn')]].map(([name, need, can, unit, n, short, what]) => { const v = (x) => (n ? x.toFixed(n).replace('.', POINT) : String(Math.floor(x))), ok = need <= can; return `<div class="${ok ? 'ok' : 'bad'}"><dt>${name}</dt><dd><i style="--w:${Math.min(100, (need / can) * 80).toFixed(1)}%"></i><span>${v(need)} / ${v(can)} ${unit}<small>${what}</small></span><b>${ok ? vi('đạt') : short}</b></dd></div>`; }).join('')}</dl>`;
/** The story: name, one line, the real window that does it, the numbers if any. */
const TALE = [
  [vi('Đọc mô hình'), vi('Dữ liệu ETABS, Revit, SAFE về chung một mô hình.'), ['cua-so', 2400, 1440, vi('Cửa sổ DCFrame: cây dự án, mặt bằng, mô hình 3D và thuộc tính')]],
  [vi('Nội lực'), vi('Mô men, lực cắt, mô men xoắn theo từng vùng của dầm.'), ['bo-tri', 2250, 1380, vi('Biểu đồ mô men, lực cắt và ba mặt cắt của một dầm')]],
  [vi('Kiểm tra TCVN'), vi('So nội lực với khả năng chịu lực. Dầm này thiếu về uốn.'), ['kiem-tra', 2058, 914, vi('Bảng thiết kế trực quan của một dầm không đạt ở gối trái')], BEFORE],
  [vi('Bố trí thép'), vi('Thêm 2Ø20, tính lại: đạt cả uốn, cắt và nứt.'), ['thep-3d', 2700, 1120, vi('Lồng thép 3D của một dầm')], AFTER],
  [vi('Bản vẽ'), vi('Xuất PDF, DXF.<br>Dựng 2D, 3D trực tiếp vào dự án Revit.'), ['ban-ve', 2600, 1840, vi('Tờ bản vẽ thép dầm')], null, ['khai-trien', 1656, 1550, vi('Sơ đồ khai triển từng thanh thép của một dầm')]]];
const pic = (p, kind = '') => vi`<button type="button" class="pic ${kind || p[0]}" data-do="zoom" aria-label="Xem lớn: ${p[3]}">${shot(...p)}</button>`;
const about = () => vi`<section class="tale" data-face="0" aria-label="DCFrame thiết kế một dầm"><div class="stage">
    <div class="leaf first" data-i="0"><h1>Môi trường<br>thiết kế <span>kết cấu</span><br>cho kỹ sư và AI.</h1><p>Liền mạch từ mô hình tính toán đến bản vẽ thi công theo tiêu chuẩn Việt Nam.</p><p class="go2">${https(DOWNLOAD.url) ? vi`<a class="main" href="${GET}">Tải về DCFrame</a>` : vi`<a class="main" href="${CONTACT}">Đăng ký dùng thử</a>`}<a href="${SAMPLE}">Xem dự án mẫu</a></p></div>${cue('data-do="scene" data-i="1"')}
    ${TALE.map(([name, words, p, r, more], i) => `<article class="leaf${r ? ' sums' : ''}" data-i="${i + 1}"><header><i>${i + 1}</i><h2>${name}</h2></header><p>${words}</p>${r ? gauge(r) : ''}${more ? pic(more, 'more') : ''}${pic(p)}</article>`).join('')}
    <nav class="strip" aria-label="Các bước">${TALE.map(([name], i) => `<button type="button" data-do="scene" data-i="${i + 1}" aria-label="${name}"><i>${i + 1}</i><em>${name}</em></button>`).join('')}</nav></div></section>
  <div class="sheet"><p class="made">Dầm 3D và số kèm theo là minh họa; kết quả do bộ tính DCFrame cho ra. Ảnh chụp DCFrame từ dự án thật, thép bố trí thử.</p>
  <section class="talk"><div><h2>Bạn nói.<br>AI làm.<br>Bạn duyệt.</h2><p>Nối Claude Code, Claude Desktop hoặc Codex với DCFrame để hỏi về mô hình và giao việc thiết kế.</p><p>Theo mặc định, DCFrame chờ bạn duyệt trước khi ghi vào ETABS, Revit.</p><p class="go2"><a href="${GUIDE}">Cách nối AI</a></p></div>${order}</section>
  <section class="pair two"><a href="${SAMPLE}">${plan()}<b>Chia sẻ trên web</b><span>Chủ đầu tư, nhà thầu xem trên máy tính, điện thoại, không cần cài DCFrame. Mỗi bên thấy phần được cấp quyền.</span></a><div>${pic(['cot-vach', 1736, 1330, vi('Mặt bằng vách đọc từ ETABS, tô màu chỗ lệch với Revit')])}<b>Cột, vách, sàn</b><span>Đọc và đối chiếu mô hình. Phần tính toán đang được phát triển.</span></div></section>
  <p class="made">Kỹ sư có chứng chỉ hành nghề kiểm tra kết quả trước khi đưa vào hồ sơ.</p>${siteFoot()}</div>`;

/** The head of an ordinary page: its name, one line. */
const top = (name, words) => `<section class="hero short"><div><h1>${name}</h1><p>${words}</p></div></section>`;
const steps = (list) => `<ol class="steps">${list.map(([name, words, code]) => `<li><b>${name}</b><span>${words}</span>${code ? `<code>${code}</code>` : ''}</li>`).join('')}</ol>`;
const table = (rows) => `<table><tbody>${rows.map(([a, b]) => `<tr><th scope="row">${a}</th><td>${b}</td></tr>`).join('')}</tbody></table>`;

const downloads = () => `<div class="sheet">${top(vi('Tải về'), vi('Thiết kế trên Windows. Xem trên mọi máy.'))}
  ${band(vi('DCFrame cho Windows'), `${https(DOWNLOAD.url)
    ? vi`<p class="go2"><a class="main" href="${esc(https(DOWNLOAD.url))}" rel="noopener">Tải DCFrame ${esc(DOWNLOAD.version)}</a><span>${esc([DOWNLOAD.date, DOWNLOAD.size].filter(Boolean).join(' · '))}</span><a href="${GUIDE}">Cách cài</a></p>${DOWNLOAD.sha256 ? `<p>SHA-256 <code>${esc(DOWNLOAD.sha256)}</code></p>` : ''}<p>Mỗi máy cần một giấy phép. Mở chương trình, sao chép mã máy rồi gửi để nhận.</p>`
    : vi`${steps([[vi('Đăng ký'), vi('Gửi yêu cầu dùng thử qua email. Trang Liên hệ soạn sẵn thư cho bạn.')], [vi('Nhận bộ cài'), vi('Một tệp ZIP, giải nén là chạy. Không cần quyền quản trị.')], [vi('Lấy giấy phép'), vi('Mở chương trình, sao chép mã máy rồi gửi lại. Mỗi máy một giấy phép.')]])}<p class="go2"><a class="main" href="${CONTACT}">Đăng ký dùng thử</a><a href="${GUIDE}">Cách cài</a></p>`}`)}
  ${band(vi('Máy cần có'), table([['Windows', vi('10 (từ bản 1903) hoặc 11, 64-bit')], ['ETABS', vi('2016, hoặc từ 18 trở lên')], ['Revit', vi('Nhiều phiên bản. Bộ cài hiện kèm add-in cho Revit 2024.')], ['SAFE', '22'], ['AI', vi('Không bắt buộc. Cầu nối MCP có sẵn trong bộ cài.')]]) + vi('<p>Không có ETABS hay Revit vẫn mở xem được dự án đã lưu.</p>'))}
  ${band(vi('Phạm vi tính'), table([[vi('Đã có'), vi('Dầm: uốn, cắt, xoắn, vết nứt theo TCVN 5574:2018; neo, nối, cắt thép.')], [vi('Đang phát triển'), vi('Cột, vách, sàn.')], [vi('Chưa có'), vi('Độ võng, kháng chấn TCVN 9386:2012, lực dọc trong dầm, tiết diện chữ T.')]]))}
  ${band(vi('Xem trên web'), vi`<p>Mở bằng trình duyệt trên máy tính, điện thoại. Cần internet để xem.</p><p class="go2"><a class="main" href="${SAMPLE}">Xem dự án mẫu</a><button type="button" data-do="install" hidden>Cài lên máy này</button></p>`)}${siteFoot()}</div>`;

/** The guide: what docs/gitbook (bat-dau/quy-trinh.md, huong-dan) says at length, in the fewest words. */
const guide = () => { const parts = [
  [vi('Xem dự án'), table([[vi('Có lời mời'), vi('Mở đường dẫn trong lời mời, đặt mật khẩu, rồi chọn dự án.')], [vi('Có tệp .dcvview'), vi`Ở trang <a href="${SIGN_IN}">Đăng nhập</a>, bấm Mở tệp .dcvview. Không cần tài khoản, tệp ở lại trên máy bạn.`], [vi('Muốn xem thử'), vi`Mở <a href="${SAMPLE}">dự án mẫu</a>, chọn tầng, rồi bấm một dầm.`], [vi('Thấy chỗ sai'), vi('Trong dự án được chia sẻ, chọn cấu kiện rồi bấm Báo lỗi. Ghi ý kiến, kèm ảnh nếu có.')]])],
  [vi('Cài lần đầu'), steps([[vi('Giải nén'), vi('Chuột phải tệp ZIP › Properties, tích Unblock, rồi giải nén. Không cần quyền quản trị.')], [vi('Mở chương trình'), vi`Trong thư mục app, chạy tệp có đuôi UI.exe. Nếu Windows cảnh báo và bạn chưa chắc nguồn tệp, hãy dừng lại và <a href="${CONTACT}">hỏi chúng tôi</a>.`], [vi('Nhập giấy phép'), vi('Sao chép thông tin có mã máy, gửi người cấp phép. Nhận giấy phép thì dán vào chương trình.')], [vi('Cài add-in Revit'), vi('Nếu dùng Revit: đóng Revit, chạy Install-RevitAddin.cmd, rồi mở lại Revit.')]])],
  [vi('Thiết kế dầm'), steps([[vi('Kết nối mô hình'), vi('Nối ETABS, Revit với DCFrame. Mô hình ETABS cần phân tích xong để lấy nội lực.')], [vi('Thiết lập'), vi('Vật liệu, lớp bê tông bảo vệ, giới hạn bề rộng vết nứt.')], [vi('Tính toán'), vi('Xem phương án thép và kết quả kiểm tra của từng dầm, rồi áp dụng.')], [vi('Khai triển'), vi('Xem lại neo, nối, cắt thép và vùng đai.')], [vi('Xuất bản vẽ'), vi('Xuất PDF, DXF và báo cáo. Dựng 2D, 3D trực tiếp vào dự án Revit.')]])],
  [vi('Nối AI'), vi`${scheme(false)}${scheme(true)}<p>Trước khi nối, kiểm tra dự án có cho phép gửi dữ liệu tới nhà cung cấp AI không.</p>${steps([[vi('Bật cổng'), vi('Trong DCFrame, mở Cài đặt › Điều khiển từ ngoài (MCP) và tích cho phép. Cổng tắt sẵn, chỉ mở trên máy bạn.')], [vi('Nối'), vi('Bấm nút sao chép dành cho AI bạn dùng. Claude Code, Codex: dán vào cửa sổ lệnh. Claude Desktop: dán vào tệp cấu hình.')], [vi('Giao việc'), vi('“Tính lại tầng 7 và cho tôi biết dầm nào không đạt.”')], [vi('Duyệt'), vi('Đọc hộp xác nhận của DCFrame trước khi cho ghi vào ETABS, Revit.')]])}<p>Nối được: Claude Code, Claude Desktop, Codex, OpenAI Agents SDK. Chưa nối được: ChatGPT.</p>`],
  [vi('Chia sẻ trên web'), steps([[vi('Xuất gói'), vi('Trong DCFrame: Báo cáo › Xem trên web › Xuất gói xem… Chọn một hoặc nhiều tầng.')], [vi('Đăng lên'), vi('Quản lý thiết kế đăng nhập, bấm Đăng các tệp .dcvview. Chọn được nhiều tệp.')], [vi('Mời người xem'), vi('Thêm email, chọn vai trò, rồi gửi đường dẫn mời cho người đó.')], [vi('Phát hành'), vi('Bấm Phát hành thì đơn vị thi công mới xem được bản đó. Các bên khác luôn xem bản mới nhất.')]])],
  [vi('Hỏi đáp'), vi`<div class="faq">${[
    [vi('AI có tự ghi vào ETABS, Revit không?'), vi('Mặc định là không, mọi thao tác ghi chờ bạn duyệt. Nếu bạn bật chế độ tự động, AI ghi mà không hỏi lại.')],
    [vi('Dữ liệu dự án có bị gửi ra ngoài không?'), vi('DCFrame không tự gửi dữ liệu dự án. Dự án bạn đăng để chia sẻ thì nằm trên máy chủ. Nối AI thì phần AI đọc được sẽ tới nhà cung cấp AI đó.')],
    [vi('Không có Revit thì dùng được không?'), vi('Được. Có ETABS là đủ để tính, khai triển và xuất bản vẽ. Vài báo cáo cần tên dầm từ Revit.')],
    [vi('Người xem có phải cài DCFrame không?'), vi('Không. Mở bằng trình duyệt trên máy tính hoặc điện thoại.')],
    [vi('Kết quả đưa thẳng vào hồ sơ được không?'), vi('Không. Kỹ sư có chứng chỉ hành nghề phải kiểm tra trước.')]].map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('')}</div><p class="go2"><a href="${CONTACT}">Hỏi điều khác</a></p>`]];
  return vi`<div class="sheet"><section class="hero short"><div><h1>Hướng dẫn</h1><nav class="jump" aria-label="Các mục">${parts.map(([name], i) => `<button type="button" data-do="jump" data-i="${i}">${name}</button>`).join('')}</nav></div></section>${parts.map(([name, body]) => band(name, body)).join('')}${siteFoot()}</div>`; };

/** The words are in policy.js, the same for the apps; here they get their links. */
const policyWords = (t) => LAWS.reduce((s, [name, url]) => s.replace(name, `<a href="${esc(url)}" rel="noopener">${name}</a>`), esc(t)).replace(esc(OPERATOR.email), (m) => `<a href="mailto:${m}">${m}</a>`).replace(vi('trang Xóa tài khoản'), vi`trang <a href="${REMOVE}">Xóa tài khoản</a>`);
const policyBlock = (b) => (typeof b === 'string' ? `<p>${policyWords(b)}</p>` : b.list ? `<ul>${b.list.map((t) => `<li>${policyWords(t)}</li>`).join('')}</ul>` : `<div class="law">${table(b.rows.map((r) => r.map(policyWords)))}</div>`);
const privacy = () => `<div class="sheet">${top(vi('Chính sách quyền riêng tư'), vi`${POLICY_INTRO.join(' ')} Cập nhật ngày ${POLICY_DATE}.` + TRANSLATED)}
  ${POLICY.map(([name, ...blocks], i) => band(`${i + 1}. ${name}`, blocks.map(policyBlock).join(''))).join('')}${siteFoot()}</div>`;

/** Where an account is deleted: on this server, or on the one that holds the accounts when these pages stand on a plain web host; '' without any. */
const leaveAt = () => (account.state !== 'none' ? LEAVE : https(SIGN_IN_AT) ? new URL(LEAVE, SIGN_IN_AT).href : '');
/** Deleting an account without the app at hand: the address that Google Play asks for (docs/specs/ios-app.md, IOS-R35). It says what kho.mjs does (forget): change both together. */
const remove = () => `<div class="sheet">${top(vi('Xóa tài khoản'), vi('Dành cho tài khoản DCFrame.'))}
  ${band(vi('Tự xóa'), vi`<p>Đăng nhập, nhập lại mật khẩu, rồi bấm Xóa tài khoản. Tài khoản mất ngay và không lấy lại được.</p>${APP_OUT ? vi('<p>Trong ứng dụng: Tài khoản, rồi Xóa tài khoản.</p>') : ''}${leaveAt() ? vi`<p class="go2"><a class="main" href="${esc(leaveAt())}">Xóa tài khoản</a></p>` : ''}`)}
  ${WHO.email ? band(vi('Quên mật khẩu'), vi`<p>Gửi email từ địa chỉ của tài khoản tới <a href="mailto:${esc(WHO.email)}?subject=${encodeURIComponent(vi('Xóa tài khoản DCFrame'))}">${esc(WHO.email)}</a>, ghi “Xóa tài khoản DCFrame”. Chúng tôi xóa giúp và trả lời bạn.</p>`) : ''}
  ${band(vi('Xóa và giữ'), table([[vi('Xóa ngay'), vi('Họ tên, email, mật khẩu, quyền xem mọi dự án, các máy đã nhận ra. Mọi báo lỗi, ý kiến và ảnh bạn đã gửi, cùng các trả lời trong báo lỗi của bạn.')], [vi('Ở lại'), vi('Dự án bạn đã đăng: thuộc hồ sơ của đơn vị thiết kế, không còn tên và email của bạn. Quản lý thiết kế muốn xóa cả dự án thì xóa dự án trước.')], [vi('Nhật ký'), vi('Email, lần đăng nhập, địa chỉ mạng: giữ để bảo vệ máy chủ, tới khi bị dòng mới thay.')], [vi('Bản sao lưu'), vi('Nơi đặt máy chủ giữ thêm tối đa 30 ngày.')]]))}${siteFoot()}</div>`;

const lost = () => vi`<div class="sheet">${top(vi('Không có trang này'), vi('Địa chỉ sai, hoặc trang đã đổi chỗ.'))}<div class="back2"><p class="go2"><a class="main" href="${HOME}">Về trang chủ</a><a href="${SAMPLE}">Xem dự án mẫu</a><a href="${SIGN_IN}">Đăng nhập</a></p></div>${siteFoot()}</div>`;

/** The words are in terms.js, the same for the apps; here who stands behind them is added. */
const terms = () => `<div class="sheet">${top(vi('Điều khoản sử dụng'), vi`Áp dụng khi bạn dùng DCFrame trên iOS, Android và website. Cập nhật ngày ${TERMS_DATE}.` + TRANSLATED)}
  ${TERMS.map(({ title, text }, i) => band(`${i + 1}. ${esc(title)}`, text.map((t) => `<p>${esc(t)}</p>`).join(''))).join('')}${band(vi`${TERMS.length + 1}. Liên hệ`, vi`<p>${esc(OPERATOR.name)}, ${esc(OPERATOR.place)}, Việt Nam vận hành DCFrame. Email: <a href="mailto:${esc(OPERATOR.email)}">${esc(OPERATOR.email)}</a>. Dữ liệu cá nhân: <a href="${PRIVACY}">Chính sách quyền riêng tư</a>.</p>`)}${siteFoot()}</div>`;

/** What can be asked for: its name, how the letter begins, what the writer is reminded to say. */
const NEEDS = [[vi('Đăng ký dùng thử DCFrame'), vi('Tôi muốn dùng thử DCFrame trên Windows. Nhờ gửi giúp bộ cài. Mở chương trình xong, tôi sẽ gửi mã máy để nhận giấy phép.'), vi('Đơn vị, loại công trình, phiên bản ETABS và Revit đang dùng…')],
  [vi('Đưa dự án lên web để chia sẻ'), vi('Tôi muốn đưa dự án lên web để chia sẻ với các bên. Nhờ mở giúp tài khoản Quản lý thiết kế.'), vi('Đơn vị, số dự án, số người xem…')],
  [vi('Không mở được dự án trên web'), vi('Tôi không mở được dự án được chia sẻ trên web.'), vi('Quên mật khẩu, hoặc trang báo gì, trên máy nào…')],
  [vi('Góp ý, báo lỗi phần mềm'), vi('Tôi muốn góp ý hoặc báo lỗi về DCFrame.'), vi('Đang làm gì, thấy gì, phiên bản nào…')]];
const contact = () => {
  const zalo = https(WHO.zalo) || (WHO.zalo ? 'https://zalo.me/' + WHO.zalo.replace(/\D/g, '') : '');
  const rows = [WHO.name && [vi('Phụ trách'), esc(WHO.name)], WHO.email && ['Email', `<a href="mailto:${esc(WHO.email)}">${esc(WHO.email)}</a>`], WHO.phone && [vi('Điện thoại'), `<a href="tel:${esc(WHO.phone.replace(/[^\d+]/g, ''))}">${esc(WHO.phone)}</a>`], zalo && ['Zalo', `<a href="${esc(zalo)}" rel="noopener">${esc(WHO.zalo)}</a>`], WHO.address && [vi('Địa chỉ'), esc(WHO.address)]].filter(Boolean);
  return `<div class="sheet">${top(vi('Liên hệ'), vi('Đăng ký dùng thử, chia sẻ dự án trên web, góp ý hoặc báo lỗi.'))}
  ${band(rows.length > 1 ? vi('Liên lạc') : 'Email', rows.length === 1 && WHO.email ? `<p>${rows[0][1]}</p>` : rows.length ? `<table><tbody>${rows.map(([a, b]) => `<tr><th scope="row">${a}</th><td>${b}</td></tr>`).join('')}</tbody></table>` : vi('<p class="soon"><b>Địa chỉ liên hệ đang được cập nhật.</b> Nếu đã có người gửi DCFrame cho bạn, hãy nhắn người đó.</p>'))}
  ${band(vi('Soạn thư'), vi`<form class="write" novalidate><div><label for="cNeed">Việc cần hỗ trợ</label><select id="cNeed">${NEEDS.map(([n]) => `<option>${n}</option>`).join('')}</select><label for="cName">Họ và tên</label><input id="cName" autocomplete="name"><label for="cMail">Email</label><input id="cMail" type="email" autocomplete="email" autocapitalize="none" spellcheck="false"><label for="cTel">Số điện thoại</label><input id="cTel" type="tel" autocomplete="tel"><label for="cText">Thông tin thêm</label><textarea id="cText" rows="4"></textarea></div>
    <div><label for="cOut">Thư của bạn</label><textarea id="cOut" rows="14" readonly></textarea><p>${WHO.email ? vi('Bấm Soạn email, xem lại rồi bấm Gửi trong ứng dụng email.') : vi('Sao chép rồi dán vào Zalo hoặc email.')} Trang này không tự gửi, không lưu gì. Đừng ghi mật khẩu vào thư.</p><p class="go2">${WHO.email ? vi('<button type="button" class="main" data-do="mail">Soạn email</button>') : ''}<button type="button"${WHO.email ? '' : ' class="main"'} data-do="copy">Sao chép</button></p><p class="told" role="status"></p></div></form>`)}${siteFoot()}</div>`;
};
const PAGES = { about: [vi('Giới thiệu'), about], guide: [vi('Hướng dẫn'), guide], get: [vi('Tải về'), downloads], contact: [vi('Liên hệ'), contact], privacy: [vi('Chính sách quyền riêng tư'), privacy], terms: [vi('Điều khoản sử dụng'), terms], remove: [vi('Xóa tài khoản'), remove], lost: [vi('Không có trang này'), lost] };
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
    const d = document.createElement('dialog'); d.className = 'big paper'; d.innerHTML = vi`<div><img src="${img.getAttribute('src')}" alt="${esc(img.alt)}" width="${img.getAttribute('width')}" height="${img.getAttribute('height')}"></div><footer><span>${esc(img.alt)} · ${MADE}</span><button type="button">Đóng</button></footer>`;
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
  function write() { const [, words, hint] = NEEDS.find(([n]) => n === v('cNeed')), who = [[vi('Họ và tên'), 'cName'], ['Email', 'cMail'], [vi('Điện thoại'), 'cTel']].filter(([, id]) => v(id)).map(([name, id]) => `${name}: ${v(id)}`).join('\n'); q('#cText').placeholder = hint; q('#cOut').value = [vi('Chào DCFrame,'), words, v('cText'), who].filter(Boolean).join('\n\n'); q('.told').textContent = ''; }
  host.addEventListener('submit', (e) => e.preventDefault());
  host.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-do]'); if (!b) return; const what = b.dataset.do, i = +b.dataset.i;
    if (what === 'scene') { story?.go(i); return; }
    if (what === 'jump') { const h = host.querySelectorAll('.band>h2')[i]; h.tabIndex = -1; h.focus({ preventScroll: true }); h.parentElement.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); return; }
    if (what === 'zoom') { zoom(b.querySelector('img')); return; }
    if (what === 'yes' || what === 'no') { const o = q('.order'); o.dataset.said = what; q('.order .end').innerHTML = (what === 'yes' ? vi('Đã dựng thép cho 12 dầm trong Revit. AI báo lại 2 dầm còn phải sửa.') : vi('Không có gì được ghi vào Revit. AI nhận câu trả lời: từ chối.')) + vi(' <button type="button" data-do="again">Xem lại</button>'); q('.order .end button').focus({ preventScroll: true }); }
    else if (what === 'again') { q('.order').outerHTML = order; }
    else if (what === 'install') { await install.ask(); offer(); }
    else if (what === 'copy') { const t = q('#cOut'); t.select(); try { await navigator.clipboard.writeText(t.value); q('.told').textContent = WHO.email ? vi`Đã sao chép. Dán vào email, gửi tới ${WHO.email}.` : vi('Đã sao chép. Dán vào email hoặc Zalo để gửi.'); } catch { q('.told').textContent = vi('Trình duyệt không cho sao chép. Chọn nội dung thư rồi chép bằng tay.'); } }
    else if (what === 'mail') { location.href = `mailto:${WHO.email}?subject=${encodeURIComponent('DCFrame: ' + v('cNeed'))}&body=${encodeURIComponent(q('#cOut').value.replace(/\n/g, '\r\n'))}`; q('.told').textContent = vi('Không thấy ứng dụng email mở ra thì bấm Sao chép.'); }
  });
  return { open, close, offer, repaint() { story?.repaint(); }, get isOpen() { return !host.hidden; }, get title() { return title; } };
}
