// Self-check gen-schema: code sinh ra phải chạy được, và đọc qua model phải ra ĐÚNG document gốc.
//   node tools/gen-schema.test.js      (cần MongoDB local + các DB đề luyện đã import)
const path = require('path');
const { execFileSync, spawnSync, spawn } = require('child_process');
const fs = require('fs');
const assert = require('assert');
const mongoose = require(path.join(__dirname, '..', '_given', 'node_modules', 'mongoose'));
const { EJSON } = mongoose.mongo.BSON;

const CASES = { '00-FA26-B1-Paper2': 'fall26db', '01-Library': 'lib26db', '02-Hotel': 'hotel26db', '03-Shop': 'shop26db', '04-League': 'league26db' };

(async () => {
    for (const [paper, db] of Object.entries(CASES)) {
        const code = execFileSync('node', [path.join(__dirname, 'gen-schema.js'), path.join(__dirname, '..', 'papers', paper, 'All')], { encoding: 'utf8' });
        const conn = await mongoose.createConnection(`mongodb://127.0.0.1:27017/${db}`).asPromise();
        const m = { Schema: mongoose.Schema, model: (n, s, c) => conn.model(n, s, c) };
        const names = [...code.matchAll(/^const (\w+) = mongoose\.model\('\w+', \w+, '(\w+)'\)/gm)].map(x => [x[1], x[2]]);
        const models = new Function('mongoose', `${code}\nreturn { ${names.map(n => n[0]).join(', ')} };`)(m);
        for (const [model, col] of names) {
            const raw = await conn.db.collection(col).find().sort({ _id: 1 }).toArray();
            const viaModel = await models[model].find().sort({ _id: 1 });
            assert.strictEqual(viaModel.length, raw.length, `${paper}.${col}: số document`);
            raw.forEach((r, i) => assert.deepStrictEqual(
                EJSON.serialize(viaModel[i].toObject({ minimize: false })), EJSON.serialize(r),
                `${paper}.${col}: document ${r._id} đọc qua model khác bản gốc`));
        }
        await conn.close();
        console.log(`✓ ${paper}: ${names.map(n => n[0]).join(', ')}`);
    }
    await testWriteIntoFile();
})().catch(e => { console.error('✗ ' + e.message); process.exit(1); });

// ---------- ghi vào file ----------
async function testWriteIntoFile() {
    const root = path.join(__dirname, '..');
    const tool = (...a) => spawnSync('node', [path.join(__dirname, 'gen-schema.js'), ...a], { encoding: 'utf8' });
    const all = p => path.join(root, 'papers', p, 'All');
    const file = path.join(root, 'papers', '02-Hotel', 'resource', '_gen_test.js');   // trong resource để require được express/mongoose
    const count = (t, s) => t.split(s).length - 1;
    try {
        fs.copyFileSync(path.join(root, '_given', 'server.js'), file);

        let r = tool(all('02-Hotel'), file);
        assert.strictEqual(r.status, 0, r.stderr);
        let t = fs.readFileSync(file, 'utf8');
        assert.strictEqual(count(t, 'SCHEMAS START'), 1);
        assert.strictEqual(count(t, "require('mongoose')"), 1, 'phải tự thêm require mongoose');
        assert.ok(t.indexOf("require('dotenv')") < t.indexOf('SCHEMAS START'), 'khối phải nằm sau các require');
        assert.ok(t.indexOf('SCHEMAS END') < t.indexOf('const app = express()'));
        assert.strictEqual(count(t, 'connectDb().catch('), 1, 'phải tự gọi connectDb() của dal/database');

        assert.strictEqual(tool(all('02-Hotel'), file).status, 0);
        assert.strictEqual(fs.readFileSync(file, 'utf8'), t, 'chạy lại lần 2 phải ra y hệt');

        assert.strictEqual(tool(all('01-Library'), file).status, 0);
        t = fs.readFileSync(file, 'utf8');
        assert.ok(t.includes("'loans'") && !t.includes("'hotels'"), 'đổi dữ liệu -> thay khối cũ');
        assert.strictEqual(count(t, 'SCHEMAS START'), 1);

        // server chèn xong phải khởi động, KẾT NỐI DB và query qua model được thật
        fs.writeFileSync(file, fs.readFileSync(file, 'utf8').replace("app.get('/api',", "app.get('/api/_count', async (req, res) => res.json(await Loan.countDocuments()));\napp.get('/api',"));
        const srv = spawn('node', [path.basename(file)], { cwd: path.dirname(file), env: { ...process.env, PORT: '9198', MONGO_URI: 'mongodb://127.0.0.1:27017/lib26db' } });
        let log = ''; srv.stdout.on('data', d => log += d); srv.stderr.on('data', d => log += d);
        for (let i = 0; i < 20 && !log.includes('Đã kết nối CSDL'); i++) await new Promise(r => setTimeout(r, 250));
        const n = await fetch('http://localhost:9198/api/_count', { signal: AbortSignal.timeout(5000) }).then(r => r.json()).catch(e => e.message);
        srv.kill();
        assert.ok(log.includes('localhost') && log.includes('Đã kết nối CSDL') && !/Error/.test(log), 'server không khởi động/kết nối được:\n' + log);
        assert.strictEqual(n, 24, 'query qua model phải chạy (lib26db.loans có 24 docs)');

        // file đã tự gọi connectDb() (starter) -> không thêm lần nữa
        const starter = path.join(path.dirname(file), '_gen_test_starter.js');
        fs.copyFileSync(path.join(root, '_template', 'server.js'), starter);
        assert.strictEqual(tool(all('01-Library'), starter).status, 0);
        const st = fs.readFileSync(starter, 'utf8');
        fs.unlinkSync(starter); fs.unlinkSync(starter + '.bak');
        assert.ok(!st.includes('connectDb().catch(') && count(st, "require('./dal/database')") === 1, 'không được thêm kết nối thứ 2');

        // lỗi -> file giữ nguyên
        const keep = fs.readFileSync(file, 'utf8');
        fs.writeFileSync(file, keep.replace('const app = express();', 'const Loan = 1;\nconst app = express();'));
        const dupText = fs.readFileSync(file, 'utf8');
        r = tool(all('01-Library'), file);
        assert.ok(r.status === 1 && r.stderr.includes('Loan'), 'phải báo trùng tên Loan');
        assert.strictEqual(fs.readFileSync(file, 'utf8'), dupText);

        fs.writeFileSync(file, keep.replace(/^.*SCHEMAS END.*$/m, ''));
        r = tool(all('01-Library'), file);
        assert.ok(r.status === 1 && r.stderr.includes('dòng đánh dấu'), 'thiếu dòng END phải báo lỗi');
        console.log('✓ ghi vào file: chèn mới + tự nối DB, chạy lại y hệt, thay khối, query qua model, không nối 2 lần, báo trùng tên, thiếu marker');
    } finally {
        for (const f of [file, file + '.bak']) if (fs.existsSync(f)) fs.unlinkSync(f);
    }
}
