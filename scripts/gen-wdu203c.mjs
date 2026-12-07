// Sinh assets/data/wdu203c.js từ các đề scripts/src/WDU203c_*.md (không sửa tay file đầu ra).
// Đề không chia chương nên mỗi đề là một học phần: cả đề câu 1 → 50. Đề đầu tạo môn; các đề sau nối vào môn đó (extends).
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { questionNo, keyOf, labelOf } from "./lib/exam-cards.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const EXPECTED = 50;

// Gói đã phát hành không được đổi id/nội dung, kể cả mô tả môn.
const SUBJECT = { name: "WDU203c", description: `WDU203c · Đề SU26 FE #3617, ${EXPECTED} câu trắc nghiệm UX`, icon: "palette", color: "#f472b6" };

const EXAMS = [
  { file: "WDU203c_SU26_FE_De3617.md", code: "SU26 FE #3617", id: "wdu203c-v1" },
  { file: "WDU203c_SU26_RE_De3616.md", code: "SU26 RE #3616", id: "wdu203c-re-v1", extends: "wdu203c-v1" },
];

function parseExam({ file }) {
  const lines = readFileSync(join(root, "scripts/src", file), "utf8").split(/\r?\n/);
  const cards = [];
  let q = null;

  const flush = () => {
    if (!q) return;
    const m = q.answer.match(/^([A-F](?:\s*,\s*[A-F])*)$/);
    if (!m) throw new Error(`${file} Câu ${q.no}: đáp án "${q.answer}" không đọc được`);
    if (q.options.length < 2) throw new Error(`${file} Câu ${q.no}: thiếu phương án A–D`);
    if (!q.text.length) throw new Error(`${file} Câu ${q.no}: thiếu nội dung câu hỏi`);
    const back = m[1]
      .split(/\s*,\s*/)
      .map((l) => {
        const opt = q.options.find((o) => o.key === l);
        if (!opt) throw new Error(`${file} Câu ${q.no}: không có phương án ${l}`);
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
  console.log(`${file}: ${cards.length} câu`);
  if (cards.length !== EXPECTED || nos.some((n, i) => n !== i + 1)) throw new Error(`${file}: các câu phải liền mạch 1–${EXPECTED}`);
  return cards;
}

const note = "đáp án theo dòng Đáp án trong ảnh đề trên FUFLEX, không phải đáp án chính thức.";
const packs = [];
const seen = new Map();
for (const exam of EXAMS) {
  const cards = parseExam(exam);
  // Chỉ báo cáo câu trùng giữa các đề (không loại bỏ: mỗi đề là một học phần đủ 50 câu).
  const dups = [];
  for (const c of cards) {
    const k = keyOf(c);
    if (seen.has(k)) dups.push(`${labelOf(exam.code, c[0])} = ${seen.get(k)}`);
    else seen.set(k, labelOf(exam.code, c[0]));
  }
  console.log(`  câu trùng giống hệt với đề trước: ${dups.length ? dups.join("; ") : "không có"}`);
  packs.push({
    id: exam.id,
    ...(exam.extends && { extends: exam.extends }),
    subject: SUBJECT,
    sets: [{ title: `Đề ${exam.code} · Tổng hợp ${EXPECTED} câu`, description: `Cả đề WDU203c ${exam.code}, câu 1–${EXPECTED} · ${note}`, cards }],
  });
}

const out = `// Bộ thẻ có sẵn: WDU203c, sinh từ scripts/src/WDU203c_*.md bằng scripts/gen-wdu203c.mjs.
// Mặt trước: câu hỏi kèm các phương án. Mặt sau: đáp án. Được thêm một lần vào dữ liệu người dùng (store.js).
(window.App = window.App || {}).PACKS = (window.App.PACKS || []).concat(
${packs.map((p) => JSON.stringify(p, null, 1)).join(",\n")}
);
`;
writeFileSync(join(root, "assets/data/wdu203c.js"), out);

// Đổi URL file dữ liệu trong các trang để trình duyệt không dùng bản cũ trong cache.
await import("./version-assets.mjs");
