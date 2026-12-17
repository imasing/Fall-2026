// Self-check updateEnv: node tools/exam_start.test.js
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { updateEnv } = require('./exam_start');

const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'env-')), '.env');
const run = (before, db = 'lib26db') => { fs.writeFileSync(f, before); updateEnv(f, db); return fs.readFileSync(f, 'utf8'); };

assert.strictEqual(run('PORT=9999\nMONGO_URI=mongodb://127.0.0.1:27017/databaseName\n'), 'PORT=9999\nMONGO_URI=mongodb://127.0.0.1:27017/lib26db\n');
assert.strictEqual(run('PORT=9999\r\nMONGO_URI=mongodb://127.0.0.1:27017/x\r\n'), 'PORT=9999\r\nMONGO_URI=mongodb://127.0.0.1:27017/lib26db\r\n', 'giữ CRLF');
assert.strictEqual(run('MONGO_URI=mongodb://localhost:27017/old?retryWrites=true\nJWT=a'), 'MONGO_URI=mongodb://localhost:27017/lib26db?retryWrites=true\nJWT=a', 'giữ host + query');
assert.strictEqual(run('MONGO_URI=mongodb://127.0.0.1:27017'), 'MONGO_URI=mongodb://127.0.0.1:27017/lib26db', 'URI chưa có tên DB');
assert.strictEqual(run('MONGO_URI="mongodb://127.0.0.1:27017/old"'), 'MONGO_URI=mongodb://127.0.0.1:27017/lib26db', 'bỏ ngoặc kép');
assert.strictEqual(run('PORT=9999\n'), 'PORT=9999\nMONGO_URI=mongodb://127.0.0.1:27017/lib26db\n', 'thiếu dòng -> thêm');
assert.strictEqual(run('PORT=9999\nMONGO_URI=rác'), 'PORT=9999\nMONGO_URI=mongodb://127.0.0.1:27017/lib26db', 'giá trị hỏng -> mặc định');
assert.match(updateEnv(f, 'lib26db'), /đã đúng/);
fs.unlinkSync(f); updateEnv(f, 'lib26db');
assert.strictEqual(fs.readFileSync(f, 'utf8'), 'PORT=9999\nMONGO_URI=mongodb://127.0.0.1:27017/lib26db\n', 'chưa có file -> tạo');
fs.rmSync(path.dirname(f), { recursive: true });
console.log('✓ updateEnv: 9 trường hợp');
