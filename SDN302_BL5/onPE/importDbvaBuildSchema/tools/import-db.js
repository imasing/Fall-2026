// Import mọi file *.json (export từ Compass: $oid, $date) vào 1 database MongoDB local.
// Thay cho Compass "Import JSON" khi ôn ở nhà. Trong phòng thi vẫn dùng Compass.
//
// Cách 1 — hỏi đáp (chạy không tham số):
//   node tools/import-db.js
//   -> hỏi tên database -> hỏi thư mục chứa file json -> (nếu đã có dữ liệu) hỏi có xoá cũ không
//
// Cách 2 — một dòng, không hỏi gì:
//   node tools/import-db.js <thư mục json> <tên DB> [--drop]
//
// Tên collection = tên file bỏ ".json" và bỏ tiền tố kiểu "spr25db." (spr25db.movies.json -> movies).
const path = require('path');
const fs = require('fs');
const { createPrompter, askUntilValid, cleanPath } = require('./prompt');

const MONGO_HOST = process.env.MONGO_HOST || 'mongodb://127.0.0.1:27017';
const c = { red: s => `\x1b[31m${s}\x1b[0m`, green: s => `\x1b[32m${s}\x1b[0m`, yellow: s => `\x1b[33m${s}\x1b[0m`, dim: s => `\x1b[2m${s}\x1b[0m` };
const fail = msg => { console.error(c.red('✗ ' + msg)); process.exit(1); };

let mongoose;
try {
    mongoose = require(path.join(__dirname, '..', '_given', 'node_modules', 'mongoose'));
} catch {
    fail('Không tìm thấy mongoose trong PE/_given/node_modules. Chạy "npm install" trong thư mục PE/_given trước.');
}
const { EJSON } = mongoose.mongo.BSON;

// ---------- kiểm tra input ----------
function checkDbName(name) {
    if (!name) return 'Tên database không được để trống';
    if (/[\/\\. "$*<>:|?]/.test(name)) return 'Tên database không được chứa khoảng trắng hoặc các ký tự / \\ . " $ * < > : | ?';
    if (Buffer.byteLength(name) > 63) return 'Tên database tối đa 63 ký tự';
    return null;
}


function checkFolder(dir) {
    if (!dir) return { error: 'Đường dẫn không được để trống' };
    const abs = path.resolve(cleanPath(dir));
    if (!fs.existsSync(abs)) return { error: `Không tồn tại: ${abs}` };
    if (!fs.statSync(abs).isDirectory()) return { error: `Không phải thư mục: ${abs}` };
    const files = fs.readdirSync(abs).filter(f => f.toLowerCase().endsWith('.json')).sort();
    if (!files.length) return { error: `Không có file .json nào trong ${abs}` };
    return { abs, files };
}

const collectionOf = f => f.replace(/\.json$/i, '').split('.').pop();

// ---------- đọc 1 file: mảng JSON (Compass) hoặc mỗi dòng 1 document (mongoexport) ----------
function readDocs(file) {
    const text = fs.readFileSync(file, 'utf8').replace(/^﻿/, '').trim();
    if (!text) throw new Error('File rỗng');
    try {
        const data = EJSON.parse(text, { relaxed: false });
        if (Array.isArray(data)) return data;
        if (data && typeof data === 'object') return [data];
        throw new Error('Nội dung không phải object/mảng JSON');
    } catch (e) {
        const lines = text.split(/\r?\n/).filter(l => l.trim());
        if (lines.length > 1) {
            return lines.map((l, i) => {
                try { return EJSON.parse(l, { relaxed: false }); }
                catch (err) { throw new Error(`JSON sai ở dòng ${i + 1}: ${err.message}`); }
            });
        }
        throw new Error(`JSON không hợp lệ: ${e.message}`);
    }
}

// Import 1 thư mục vào DB, in báo cáo, trả về số file lỗi. Có rl và DB đã có dữ liệu -> hỏi có xoá không.
async function importFolder(dbName, folder, { drop = false, rl = null } = {}) {
    console.log(`\nSẽ import ${folder.files.length} file vào database "${dbName}":`);
    for (const f of folder.files) console.log(`  ${f.padEnd(32)} -> ${collectionOf(f)}`);

    // ----- kết nối -----
    try {
        await mongoose.connect(`${MONGO_HOST}/${dbName}`, { serverSelectionTimeoutMS: 4000 });
    } catch (e) {
        fail(`Không kết nối được MongoDB tại ${MONGO_HOST}. MongoDB đã chạy chưa? (${e.message})`);
    }
    const db = mongoose.connection.db;

    // ----- dữ liệu cũ -----
    const existing = [];
    for (const f of folder.files) {
        const name = collectionOf(f);
        const n = await db.collection(name).countDocuments();
        if (n) existing.push(`${name} (${n})`);
    }
    if (existing.length && rl && !drop) {
        console.log(c.yellow(`\nCác collection đã có dữ liệu: ${existing.join(', ')}`));
        const raw = await rl.question('Xoá dữ liệu cũ trước khi import? (Y/n): ');
        if (raw === null) { await mongoose.disconnect(); fail('\nKhông còn dữ liệu nhập (stdin đã đóng). Đã huỷ.'); }
        const a = raw.trim().toLowerCase();
        drop = a === '' || a === 'y' || a === 'yes';
        if (!drop) console.log(c.dim('  Giữ dữ liệu cũ: document trùng _id sẽ bị bỏ qua và báo lỗi.'));
    }

    // ----- import từng file, lỗi file này không chặn file khác -----
    console.log('');
    const report = [];
    for (const f of folder.files) {
        const name = collectionOf(f);
        const row = { file: f, name, read: 0, inserted: 0, errors: [] };
        report.push(row);
        let docs;
        try {
            docs = readDocs(path.join(folder.abs, f));
            row.read = docs.length;
        } catch (e) {
            row.errors.push(e.message);
            continue;
        }
        try {
            if (drop) await db.collection(name).deleteMany({});
            if (docs.length) {
                const r = await db.collection(name).insertMany(docs, { ordered: false });
                row.inserted = r.insertedCount;
            }
        } catch (e) {
            row.inserted = e.result?.insertedCount ?? e.insertedCount ?? 0;
            const writeErrors = e.writeErrors ? [].concat(e.writeErrors) : [];
            const dup = writeErrors.filter(w => (w.code ?? w.err?.code) === 11000).length;
            if (dup) row.errors.push(`${dup} document trùng _id (đã có sẵn trong collection)`);
            if (writeErrors.length > dup) row.errors.push(`${writeErrors.length - dup} document lỗi khi ghi: ${writeErrors.find(w => (w.code ?? w.err?.code) !== 11000)?.errmsg ?? ''}`);
            if (!writeErrors.length) row.errors.push(e.message);
        }
    }
    await mongoose.disconnect();

    // ----- báo cáo -----
    let bad = 0;
    for (const r of report) {
        if (r.errors.length) {
            bad++;
            console.log(c.red(`✗ ${dbName}.${r.name}`) + `  ${r.inserted}/${r.read} docs  ` + c.dim(`(${r.file})`));
            for (const e of r.errors) console.log(c.red(`    - ${e}`));
        } else {
            console.log(c.green(`✓ ${dbName}.${r.name}`) + `  ${r.inserted} docs`);
        }
    }
    console.log(bad
        ? c.red(`\n${bad}/${report.length} file có lỗi.`)
        : c.green(`\nXong: ${report.length} collection${drop ? ' (đã xoá dữ liệu cũ)' : ''}.`) +
          c.dim(`  .env: MONGO_URI=${MONGO_HOST}/${dbName}`));
    return bad;
}

async function main() {
    const args = process.argv.slice(2).filter(a => !a.startsWith('--'));
    const interactive = args.length < 2;
    let rl = null;
    let dbName, folder, drop = process.argv.includes('--drop');

    if (interactive) {
        rl = createPrompter();
        console.log('=== Import JSON vào MongoDB ===  ' + c.dim(MONGO_HOST));
        ({ value: dbName } = await askUntilValid(rl, 'Tên database: ', a => {
            const err = checkDbName(a);
            return err ? { error: err } : { value: a };
        }));
        folder = await askUntilValid(rl, 'Thư mục chứa các file .json: ', checkFolder);
    } else {
        [folder, dbName] = args;
        const err = checkDbName(dbName);
        if (err) fail(err);
        folder = checkFolder(folder);
        if (folder.error) fail(folder.error);
    }

    const bad = await importFolder(dbName, folder, { drop, rl: interactive ? rl : null });
    if (rl) rl.close();
    process.exit(bad ? 1 : 0);
}

module.exports = { checkDbName, checkFolder, importFolder };
if (require.main === module) main().catch(e => fail(e.stack || e.message));
