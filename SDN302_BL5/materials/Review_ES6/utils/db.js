import Toy from '../models/Toy.js';

const toys = [
    new Toy(1, 'Lego', 6, ['xây dựng', 'tư duy']),
    new Toy(2, 'Barbie', 4, ['búp bê', 'tưởng tượng']),
    new Toy(3, 'Gấu bông', 2, ['mềm mại', 'ngủ ngon'])
];

// Dữ liệu mẫu giả lập phản hồi từ server.
const serverToys = [
    { name: 'Xe điều khiển', age: 5, tags: ['điều khiển', 'vận động'] },
    { name: 'Bộ xếp hình', age: 3, tags: ['xếp hình', 'sáng tạo'] }
];

export { serverToys };
export default toys;
