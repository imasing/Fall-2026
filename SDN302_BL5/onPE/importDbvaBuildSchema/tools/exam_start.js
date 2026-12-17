// Mở đề: import database + ghi schemas vào file js, trong 1 lần chạy.
//   node tools/exam_start.js
// Hỏi: tên database -> thư mục chứa các file .json -> file .js đích (vd resource/server.js).
// Nếu DB đã có dữ liệu thì hỏi thêm có xoá dữ liệu cũ không. Cuối cùng tự sửa MONGO_URI trong .env cạnh file đích.
const path = require('path');
const fs = require('fs');
const { createPrompter, askUntilValid } = require('./prompt');
const { checkDbName, checkFolder, importFolder } = require('./import-db');
const { checkTarget, generate, writeIntoFile } = require('./gen-schema');

const green = s => `\x1b[32m${s}\x1b[0m`, red = s => `\x1b[31m${s}\x1b[0m`, bold = s => `\x1b[1m${s}\x1b[0m`;

// Đặt tên DB trong MONGO_URI của .env (sai/thiếu là 0 điểm). Giữ nguyên host, query và các dòng khác.
function updateEnv(envFile, dbName) {
    if (!fs.existsSync(envFile)) {
        fs.writeFileSync(envFile, `PORT=9999\nMONGO_URI=mongodb://127.0.0.1:27017/${dbName}\n`);
        return `Tạo ${envFile} (PORT=9999, MONGO_URI=.../${dbName})`;
    }
    const text = fs.readFileSync(envFile, 'utf8');
    const eol = text.includes('\r\n') ? '\r\n' : '\n';
    const lines = text.split(/\r?\n/);
    const i = lines.findIndex(l => /^\s*MONGO_URI\s*=/.test(l));
    const old = i === -1 ? '' : lines[i].replace(/^\s*MONGO_URI\s*=\s*/, '').trim().replace(/^["']|["']$/g, '');
    const m = old.match(/^(mongodb(?:\+srv)?:\/\/[^/?]+)(?:\/[^?]*)?(\?.*)?$/);
    const uri = m ? `${m[1]}/${dbName}${m[2] || ''}` : `mongodb://127.0.0.1:27017/${dbName}`;
    if (uri === old) return `.env đã đúng: MONGO_URI=${uri}`;
    if (i === -1) {
        if (lines[lines.length - 1] === '') lines.splice(lines.length - 1, 0, `MONGO_URI=${uri}`);
        else lines.push(`MONGO_URI=${uri}`);
    } else lines[i] = `MONGO_URI=${uri}`;
    fs.writeFileSync(envFile, lines.join(eol));
    return `.env: MONGO_URI=${uri}` + (old ? `  (cũ: ${old})` : '  (thêm mới)');
}

async function main() {
    const rl = createPrompter();
    console.log(bold('=== EXAM START: import DB + tạo schemas ==='));
    const { value: dbName } = await askUntilValid(rl, '1) Tên database: ', a => {
        const err = checkDbName(a);
        return err ? { error: err } : { value: a };
    });
    const folder = await askUntilValid(rl, '2) Thư mục chứa các file .json: ', checkFolder);
    const target = await askUntilValid(rl, '3) File .js đích (vd resource/server.js): ',
        a => (a ? checkTarget(a) : { error: 'Đường dẫn không được để trống' }));

    console.log(bold('\n--- Import database ---'));
    const bad = await importFolder(dbName, folder, { rl });
    rl.close();

    console.log(bold('\n--- Ghi schemas ---'));
    let schemaOk = true;
    try {
        const gen = generate({ dir: folder.abs, files: folder.files });
        const r = writeIntoFile(target.file, gen);
        console.log(green(`✓ Đã ghi ${gen.models.length} model vào ${target.file} (${r.mode})`));
        console.log(`  ${gen.models.join(', ')}`);
        if (r.addedRequire) console.log("  + thêm const mongoose = require('mongoose') trong khối");
        if (r.connect) console.log(`  + thêm kết nối DB trong khối: ${r.connect}`);
        console.log(`  Bản cũ: ${r.bak}`);
    } catch (e) {
        schemaOk = false;
        console.log(red('✗ ' + e.message));
    }

    let envMsg;
    try {
        envMsg = green('✓') + ' ' + updateEnv(path.join(path.dirname(target.file), '.env'), dbName);
    } catch (e) {
        envMsg = red('✗') + ` Không sửa được .env: ${e.message}`;
    }
    console.log(bold('\n--- Kết quả ---'));
    console.log((bad ? red('✗') : green('✓')) + ` Database "${dbName}"` + (bad ? ` — ${bad} file lỗi (xem phía trên)` : ''));
    console.log((schemaOk ? green('✓') : red('✗')) + ' Schemas');
    console.log(envMsg);
    process.exit(bad || !schemaOk || envMsg.includes('✗') ? 1 : 0);
}

module.exports = { updateEnv };
if (require.main === module) main().catch(e => { console.error(red('✗ ' + (e.stack || e.message))); process.exit(1); });
