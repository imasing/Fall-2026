import { createInterface } from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import service from './services/ToyServices.js';

const rl = createInterface({ input, output });
const toyService = service();

function showMenu() {
    console.log(`
===== HỆ THỐNG QUẢN LÝ ĐỒ CHƠI =====
1. Xem danh sách đồ chơi
2. Thêm đồ chơi mới
3. Tìm đồ chơi theo từ khóa
4. Tải thêm đồ chơi từ "server"
0. Thoát`);
}

function showToys(toys) {
    if (toys.length === 0) {
        console.log('Không tìm thấy đồ chơi nào.');
        return;
    }

    toys.forEach(({ id, name, age, tags }) => {
        console.log(`- ${name} (ID: ${id}) - Độ tuổi: ${age}+ - Tags: ${tags.join(', ')}`);
    });
}

async function run() {
    let isRunning = true;

    try {
        while (isRunning) {
            showMenu();
            const answer = (await rl.question('Nhập lựa chọn: ')).trim();

            switch (answer) {
                case '1':
                    showToys(toyService.listAllToys());
                    break;

                case '2': {
                    const name = await rl.question('Tên đồ chơi: ');
                    const age = await rl.question('Độ tuổi phù hợp: ');
                    const tags = await rl.question('Tags (phân cách bằng dấu phẩy): ');

                    try {
                        const toy = toyService.addToy(name, age, tags);
                        console.log(`Đã thêm đồ chơi: ${toy.name} (ID: ${toy.id})`);
                    } catch (error) {
                        console.log(`Không thể thêm đồ chơi: ${error.message}`);
                    }
                    break;
                }

                case '3': {
                    const keyword = await rl.question('Nhập từ khóa tìm kiếm: ');
                    showToys(toyService.searchToys(keyword));
                    break;
                }

                case '4':
                    console.log('Đang tải dữ liệu từ server...');
                    showToys(await toyService.loadToysFromServer());
                    break;

                case '0':
                    isRunning = false;
                    console.log('Đã thoát chương trình.');
                    break;

                default:
                    console.log('Lựa chọn không hợp lệ, vui lòng nhập lại.');
            }
        }
    } catch (error) {
        if (error.code !== 'ERR_USE_AFTER_CLOSE') {
            console.error('Đã xảy ra lỗi:', error.message);
        }
    } finally {
        rl.close();
    }
}

run();
