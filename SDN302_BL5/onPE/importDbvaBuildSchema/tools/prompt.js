// Hỏi đáp trong terminal, dùng chung cho các tool.
// Tự xếp hàng các dòng nhập: rl.question() làm rơi dòng khi dán nhiều dòng một lúc,
// và treo/thoát im lặng khi stdin đóng.
const readline = require('readline');

const red = s => `\x1b[31m${s}\x1b[0m`;

function createPrompter() {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    const lines = [], waiting = [];
    let closed = false;
    rl.on('line', l => (waiting.length ? waiting.shift()(l) : lines.push(l)));
    rl.on('close', () => { closed = true; while (waiting.length) waiting.shift()(null); });
    rl.on('SIGINT', () => { console.log('\nĐã huỷ.'); process.exit(130); });
    return {
        question(q) {
            process.stdout.write(q);
            if (lines.length) { const l = lines.shift(); if (!process.stdin.isTTY) console.log(l); return Promise.resolve(l); }
            if (closed) return Promise.resolve(null);
            return new Promise(res => waiting.push(l => { if (l !== null && !process.stdin.isTTY) console.log(l); res(l); }));
        },
        close: () => rl.close(),
    };
}

// Hỏi lại tới khi validate() không trả { error }. stdin đóng -> thoát với lỗi.
async function askUntilValid(rl, question, validate) {
    for (;;) {
        const raw = await rl.question(question);
        if (raw === null) {
            console.error(red('\n✗ Không còn dữ liệu nhập (stdin đã đóng). Đã huỷ.'));
            process.exit(1);
        }
        const result = validate(raw.trim());
        if (!result.error) return result;
        console.log(red('  ✗ ' + result.error));
    }
}

// "Copy as path" của Windows thêm dấu ngoặc kép; kéo thả vào terminal có thể thêm '...'
const cleanPath = p => String(p ?? '').trim().replace(/^["']|["']$/g, '').trim();

module.exports = { createPrompter, askUntilValid, cleanPath };
