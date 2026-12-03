import toys from '../utils/db.js';
import readline from 'readline';

// Create interface for input/output
const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    prompt: 'Nhập lựa chọn: '
});


function service(){

    function listAllToys(){
        if (toys.length === 0) {
            console.log("Không có đồ chơi nào!");
            return;
        }

        console.log('Danh sách đồ chơi:');
        toys.forEach((toy) => {
            console.log(
                `- ${toy.name} (ID: ${toy.id}) - Trẻ ${toy.age}+ - Tags: ${toy.tags.join(", ")}`
            );
        });
    };

    function addToy(){
         newName = '';
         age = 0;
         tags = [];

        rl.question('Tên đồ chơi: ', (newToyName) => {newName = newToyName});
        rl.question('Độ tuổi: ', (newToyAge) => {age = newToyAge});
        rl.question('Tags (phân cách bằng dấu phẩy): ', (newTags) => {tags = newTags});

        const lastId = toys.sort((a, b) => a -b);


    }


    return {
        listAllToys
    };
};

export default service;



