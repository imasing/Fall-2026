// Sinh code Mongoose schema + model từ thư mục chứa file *.json export từ Compass.
//   node tools/gen-schema.js                          -> hỏi thư mục json, rồi hỏi file .js để ghi vào
//   node tools/gen-schema.js <thư mục json>           -> in ra màn hình
//   node tools/gen-schema.js <thư mục json> <file.js> -> ghi vào file
// Ghi vào file: code nằm giữa 2 dòng SCHEMAS START / SCHEMAS END. Chạy lại tool thì chỉ khối này
// bị thay; chưa có khối thì chèn sau dòng require cuối cùng ở đầu file. Có file .bak trước khi ghi.
// Kiểu lấy từ DỮ LIỆU: $oid -> ObjectId, $date -> Date. ref tìm bằng cách so ObjectId với _id
// của các collection khác trong thư mục. required = field có giá trị (khác null) ở MỌI document.
const path = require('path');
const fs = require('fs');
const { execFileSync } = require('child_process');
const { createPrompter, askUntilValid, cleanPath } = require('./prompt');
const mongoose = require(path.join(__dirname, '..', '_given', 'node_modules', 'mongoose'));
const { EJSON, ObjectId } = mongoose.mongo.BSON;

const collectionOf = f => f.replace(/\.json$/i, '').split('.').pop();
const modelOf = col => {
    let s = col;
    if (/[^vk]ies$/i.test(s)) s = s.slice(0, -3) + 'y';                 // categories -> category (movies giữ nguyên)
    else if (/(ss|sh|ch|x|z)es$/i.test(s)) s = s.slice(0, -2);          // classes, matches -> class, match
    else if (/[^s]s$/i.test(s)) s = s.slice(0, -1);                     // books -> book
    return s.charAt(0).toUpperCase() + s.slice(1);
};

const kindOf = v => {
    if (v === null || v === undefined) return null;
    if (v instanceof ObjectId) return 'ObjectId';
    if (v instanceof Date) return 'Date';
    if (Array.isArray(v)) return 'Array';
    if (typeof v === 'object') return 'Object';
    return { string: 'String', number: 'Number', boolean: 'Boolean' }[typeof v] || 'Mixed';
};
const HINT = '\u0000';   // ngăn cách code và comment gợi ý
const TYPE = { String: 'String', Number: 'Number', Boolean: 'Boolean', Date: 'Date', ObjectId: 'mongoose.Schema.Types.ObjectId', Mixed: 'mongoose.Schema.Types.Mixed' };

// ---------- sinh định nghĩa cho 1 tập document (dùng lại cho subdocument) ----------
function fields(docs, refOf, indent) {
    const keys = [...new Set(docs.flatMap(d => Object.keys(d)))].filter(k => k !== '_id');
    const pad = ' '.repeat(indent);
    return keys.map((k, i) => {
        const vals = docs.map(d => d[k]);
        const present = vals.filter(v => v !== null && v !== undefined);
        const required = present.length === docs.length;
        const [code, hint = ''] = field(present, required, refOf, indent).split(HINT);
        return `${pad}${k}: ${code}${i < keys.length - 1 ? ',' : ''}${hint}`;   // comment phải đứng SAU dấu phẩy
    }).join('\n');
}

function field(vals, required, refOf, indent) {
    const kinds = [...new Set(vals.map(kindOf))];
    const req = required ? ', required: true' : '';
    if (kinds.length !== 1) return `{ type: ${TYPE.Mixed}${req} }${kinds.length > 1 ? `${HINT} // nhiều kiểu: ${kinds.join(' | ')}` : ''}`;
    const kind = kinds[0];

    if (kind === 'Array') {
        const items = vals.flat();
        if (!items.length) return '[]';
        const ik = [...new Set(items.map(kindOf).filter(Boolean))];
        if (ik.length !== 1) return `[${TYPE.Mixed}]`;
        if (ik[0] === 'Object') return `[new mongoose.Schema({\n${fields(items, refOf, indent + 4)}\n${' '.repeat(indent)}}, { _id: ${items.every(i => i._id) ? 'true' : 'false'} })]`;
        if (ik[0] === 'ObjectId') return `[{ type: ${TYPE.ObjectId}${refPart(items, refOf)} }]`;
        return `[${TYPE[ik[0]]}]`;
    }
    if (kind === 'Object') return `{\n${fields(vals, refOf, indent + 4)}\n${' '.repeat(indent)}}`;
    if (kind === 'ObjectId') return `{ type: ${TYPE.ObjectId}${refPart(vals, refOf)}${req} }`;

    let hint = '';
    if (kind === 'String') {
        const distinct = [...new Set(vals)];
        if (distinct.length <= 6 && distinct.length < vals.length && distinct.every(s => s.length <= 20)) hint = `${HINT} // ${distinct.join(' | ')}`;
    }
    return `{ type: ${TYPE[kind]}${req} }${hint}`;
}

function refPart(ids, refOf) {
    const models = [...new Set(ids.map(id => refOf.get(String(id))).filter(Boolean))];
    return models.length === 1 ? `, ref: '${models[0]}'` : '';
}

// ---------- đọc thư mục -> code ----------
function checkFolder(input) {
    const dir = path.resolve(cleanPath(input));
    if (!input) return { error: 'Đường dẫn không được để trống' };
    if (!fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) return { error: `Không phải thư mục: ${dir}` };
    const files = fs.readdirSync(dir).filter(f => f.toLowerCase().endsWith('.json')).sort();
    if (!files.length) return { error: `Không có file .json nào trong ${dir}` };
    return { dir, files };
}

function checkTarget(input) {
    if (!input) return { file: null };   // Enter bỏ trống -> chỉ in ra màn hình
    const file = path.resolve(cleanPath(input));
    if (!fs.existsSync(file) || !fs.statSync(file).isFile()) return { error: `Không tìm thấy file: ${file}` };
    if (!/\.(c?js)$/i.test(file)) return { error: 'Chỉ ghi vào file .js' };
    return { file };
}

function generate({ dir, files }) {
    const cols = [];
    for (const f of files) {
        const text = fs.readFileSync(path.join(dir, f), 'utf8').replace(/^\uFEFF/, '').trim();
        try {
            const data = EJSON.parse(text, { relaxed: true });
            cols.push({ col: collectionOf(f), model: modelOf(collectionOf(f)), docs: Array.isArray(data) ? data : [data] });
        } catch (e) {
            console.error(`✗ Bỏ qua ${f}: ${e.message}`);
        }
    }
    if (!cols.length) throw new Error('Không đọc được file .json nào');

    const refOf = new Map();   // _id -> tên model
    for (const c of cols) for (const d of c.docs) if (d._id) refOf.set(String(d._id), c.model);

    const schemaVar = m => m.charAt(0).toLowerCase() + m.slice(1) + 'Schema';
    const out = ['//create schema'];
    for (const c of cols) out.push(`const ${schemaVar(c.model)} = new mongoose.Schema({\n${fields(c.docs, refOf, 4)}\n}, { versionKey: false });\n`);
    out.push('//create model');
    for (const c of cols) out.push(`const ${c.model} = mongoose.model('${c.model}', ${schemaVar(c.model)}, '${c.col}');`);
    return { code: out.join('\n'), names: cols.flatMap(c => [c.model, schemaVar(c.model)]), models: cols.map(c => `${c.model} (${c.col})`) };
}

// ---------- ghi vào file ----------
// File đề phát có dal/database.js nhưng server.js KHÔNG gọi connectDb() -> model treo "buffering timed out".
// Thêm lời gọi vào trong khối (mongoose tự xếp hàng query tới khi kết nối xong). File đã tự kết nối thì thôi.
function connectLines(dir, outsideText) {
    const code = outsideText.split('\n').filter(l => !/^\s*\/\//.test(l)).join('\n');   // dòng đã comment không tính
    if (/\bconnect(Db|DB)\s*\(|mongoose\.connect\s*\(/.test(code)) return { lines: [], note: null };
    const declared = n => new RegExp(`\\b${n}\\b[^\\n]*=\\s*require\\(`).test(outsideText);
    const fail = "err => { console.error('Không kết nối được CSDL:', err.message); process.exit(1); }";
    const dal = path.join(dir, 'dal', 'database.js');
    if (fs.existsSync(dal) && /connectDb/.test(fs.readFileSync(dal, 'utf8'))) return {
        lines: [...(declared('connectDb') ? [] : ["const { connectDb } = require('./dal/database');"]), `connectDb().catch(${fail});`],
        note: 'connectDb() từ ./dal/database',
    };
    if (fs.existsSync(path.join(dir, 'config', 'db.js'))) return {
        lines: [...(declared('connectDB') ? [] : ["const connectDB = require('./config/db');"]), 'connectDB();'],
        note: 'connectDB() từ ./config/db',
    };
    return {
        lines: [`mongoose.connect(process.env.MONGO_URI).then(() => console.log('MongoDB connected:', mongoose.connection.name)).catch(${fail});`],
        note: 'mongoose.connect(process.env.MONGO_URI)',
    };
}

const START = '// ======== SCHEMAS START (tools/gen-schema.js) — chạy lại tool sẽ ghi đè khối này ========';
const END = '// ======== SCHEMAS END ========';
const isStart = l => l.trim().startsWith('// ======== SCHEMAS START');
const isEnd = l => l.trim().startsWith('// ======== SCHEMAS END');

function writeIntoFile(file, gen) {
    const eol = fs.readFileSync(file, 'utf8').includes('\r\n') ? '\r\n' : '\n';
    const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);
    const s = lines.findIndex(isStart), e = lines.findIndex(isEnd);
    if ((s === -1) !== (e === -1) || e < s) throw new Error(`File chỉ có 1 trong 2 dòng đánh dấu, hoặc sai thứ tự. Sửa tay rồi chạy lại:\n  ${START}\n  ${END}`);

    const before = s === -1 ? null : lines.slice(0, s), after = s === -1 ? null : lines.slice(e + 1);
    let insertAt = s;
    if (s === -1) {   // chưa có khối: chèn sau dòng require cuối cùng ở cấp ngoài cùng
        insertAt = 0;
        // cả dòng dotenv.config(): khối có gọi connect, phải chạy SAU khi đọc .env
        lines.forEach((l, i) => { if (/^(const|let|var)\s.*\brequire\(|^require\(|^\w+\.config\(/.test(l)) insertAt = i + 1; });
    }
    const outside = s === -1 ? lines : [...before, ...after];
    const outsideText = outside.join('\n');

    // tên trùng với khai báo sẵn có trong file -> app sẽ chết vì khai báo 2 lần
    const dup = gen.names.filter(n => new RegExp(`\\b(const|let|var|class|function)\\s+${n}\\b`).test(outsideText));
    if (dup.length) throw new Error(`File đã tự khai báo: ${dup.join(', ')}. Xoá các khai báo đó (hoặc đổi tên) rồi chạy lại.`);

    // file chưa require mongoose -> thêm vào trong khối; có rồi thì phải nằm TRƯỚC khối
    const reqIdx = outside.findIndex(l => /require\(\s*['"]mongoose['"]\s*\)/.test(l));
    if (reqIdx >= insertAt) throw new Error('require(\'mongoose\') đang nằm SAU vị trí khối schemas. Chuyển nó lên đầu file rồi chạy lại.');
    const connect = connectLines(path.dirname(file), outsideText);
    const block = [START, ...(reqIdx === -1 ? ["const mongoose = require('mongoose');"] : []), ...connect.lines, '', ...gen.code.split('\n'), END];

    const result = s === -1
        ? [...lines.slice(0, insertAt), '', ...block, '', ...lines.slice(insertAt)]
        : [...before, ...block, ...after];

    const bak = file + '.bak';
    fs.copyFileSync(file, bak);
    fs.writeFileSync(file, result.join(eol));
    try {
        execFileSync(process.execPath, ['--check', file], { stdio: 'pipe' });
    } catch (err) {
        fs.copyFileSync(bak, file);
        throw new Error(`File sau khi ghi bị lỗi cú pháp nên đã khôi phục bản cũ:\n${String(err.stderr).trim()}`);
    }
    return { bak, mode: s === -1 ? `chèn mới sau dòng ${insertAt}` : 'thay khối cũ', addedRequire: reqIdx === -1, connect: connect.note };
}

// ---------- main ----------
async function main() {
    let folder, target;
    if (process.argv[2]) {
        folder = checkFolder(process.argv[2]);
        target = checkTarget(process.argv[3]);
        for (const r of [folder, target]) if (r.error) throw new Error(r.error);
    } else {
        const rl = createPrompter();
        folder = await askUntilValid(rl, 'Thư mục chứa các file .json: ', checkFolder);
        target = await askUntilValid(rl, 'File .js để ghi schemas vào (Enter = chỉ in ra màn hình): ', checkTarget);
        rl.close();
    }

    const gen = generate(folder);
    if (!target.file) return console.log(gen.code);

    const r = writeIntoFile(target.file, gen);
    console.log(`\x1b[32m✓ Đã ghi ${gen.models.length} model vào ${target.file} (${r.mode})\x1b[0m`);
    console.log(`  ${gen.models.join(', ')}`);
    if (r.addedRequire) console.log("  + thêm const mongoose = require('mongoose') trong khối");
    if (r.connect) console.log(`  + thêm kết nối DB trong khối: ${r.connect}`);
    console.log(`  Bản cũ: ${r.bak}`);
}

module.exports = { checkTarget, generate, writeIntoFile };
if (require.main === module) main().catch(e => { console.error('\x1b[31m✗ ' + e.message + '\x1b[0m'); process.exit(1); });
