import service from './services/ToyServices.js';
import readline from 'readline';

// Create interface for input/output
const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    prompt: 'Nhập lựa chọn: '
});

//UI
const UI = () => {
    console.log(`
        Hệ thống quản lý đồ chơi trẻ em
 
    `);

        console.log(`
        =====MENU=====
        1. Xem danh sách đồ chơi
        2. Thêm đồ chơi mới
        3. Tìm đồ chơi theo từ khóa
        4. Tải thêm đồ chơi từ "server"
        0. Thoát    
    `);

        rl.question('Nhập lựa chọn: ', (answer) => {
            switch (answer) {

                case '1':
                    service().listAllToys();
                    UI();
                    break;


                case '2':
                    UI();
                    break;


                case '3':
                    UI();
                    break;


                case '4':
                    UI();
                    break;


                case '0':
                    rl.close();
                    break;


                default:
                    console.log('Nhập sai rồi nhập lại đi');
                    UI();
                    break;

            }
            // rl.close();
        }
        )

}


UI();
