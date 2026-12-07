// Sinh assets/data/wdu203c.js từ scripts/src/WDU203c_SU26_FE_De3617.md (không sửa tay file đầu ra).
// Đề không chia chương nên chỉ có một học phần: cả đề câu 1 → 50.
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { questionNo } from "./lib/exam-cards.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const FILE = "WDU203c_SU26_FE_De3617.md";
const EXPECTED = 50;

const SUBJECT = { name: "WDU203c", description: `WDU203c · Đề SU26 FE #3617, ${EXPECTED} câu trắc nghiệm UX`, icon: "palette", color: "#f472b6" };

const lines = readFileSync(join(root, "scripts/src", FILE), "utf8").split(/\r?\n/);
const cards = [];
let q = null;

const flush = () => {
  if (!q) return;
  const m = q.answer.match(/^([A-F](?:\s*,\s*[A-F])*)$/);
  if (!m) throw new Error(`Câu ${q.no}: đáp án "${q.answer}" không đọc được`);
  if (q.options.length < 2) throw new Error(`Câu ${q.no}: thiếu phương án A–D`);
  if (!q.text.length) throw new Error(`Câu ${q.no}: thiếu nội dung câu hỏi`);
  const back = m[1]
    .split(/\s*,\s*/)
    .map((l) => {
      const opt = q.options.find((o) => o.key === l);
      if (!opt) throw new Error(`Câu ${q.no}: không có phương án ${l}`);
      return `${l}. ${opt.text}`;
    })
    .join("\n");
  // Đề bài có thể nhiều dòng (mô tả ảnh, danh sách I/II/III); các dòng nối bằng xuống dòng đơn trước dòng trống rồi phương án.
  const front = `Câu ${q.no}. ${q.text.join("\n")}\n\n${q.options.map((o) => `${o.key}. ${o.text}`).join("\n")}`;
  cards.push([front, q.notes.length ? `${back}\n\nGhi chú: ${q.notes.join(" ")}` : back]);
  q = null;
};

for (const line of lines) {
  let m;
  if ((m = line.match(/^## Câu (\d+)$/))) {
    flush();
    q = { no: m[1], text: [], options: [], answer: "", notes: [] };
  } else if (!q) continue;
  else if ((m = line.match(/^- ([A-F])\. (.+)$/))) q.options.push({ key: m[1], text: m[2] });
  else if ((m = line.match(/^\*\*Đáp án: (.+)\*\*$/))) q.answer = m[1];
  else if ((m = line.match(/^> Lưu ý: (.+)$/))) q.notes.push(m[1]);
  else if (line.trim() && !q.options.length) q.text.push(line.trim());
}
flush();

const nos = cards.map(([front]) => questionNo(front));
console.log(`${FILE}: ${cards.length} câu`);
if (cards.length !== EXPECTED || nos.some((n, i) => n !== i + 1)) throw new Error(`các câu phải liền mạch 1–${EXPECTED}`);

const note = "đáp án theo dòng Đáp án trong ảnh đề trên FUFLEX, không phải đáp án chính thức.";
const pack = {
  id: "wdu203c-v1",
  subject: SUBJECT,
  sets: [{ title: `Đề SU26 FE #3617 · Tổng hợp ${EXPECTED} câu`, description: `Cả đề WDU203c SU26 FE #3617, câu 1–${EXPECTED} · ${note}`, cards }],
};

const out = `// Bộ thẻ có sẵn: WDU203c, sinh từ scripts/src/WDU203c_SU26_FE_De3617.md bằng scripts/gen-wdu203c.mjs.
// Mặt trước: câu hỏi kèm các phương án. Mặt sau: đáp án. Được thêm một lần vào dữ liệu người dùng (store.js).
(window.App = window.App || {}).PACKS = (window.App.PACKS || []).concat(
${JSON.stringify(pack, null, 1)}
);
`;
writeFileSync(join(root, "assets/data/wdu203c.js"), out);

// Đổi URL file dữ liệu trong các trang để trình duyệt không dùng bản cũ trong cache.
await import("./version-assets.mjs");
