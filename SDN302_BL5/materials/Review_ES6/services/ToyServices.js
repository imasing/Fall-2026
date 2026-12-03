import Toy from '../models/Toy.js';
import toys, { serverToys } from '../utils/db.js';

function service() {
    const listAllToys = () => [...toys];

    const addToy = (name, age, tags) => {
        const normalizedName = name.trim();
        const normalizedAge = Number(age);
        const normalizedTags = tags
            .split(',')
            .map(tag => tag.trim())
            .filter(Boolean);

        if (!normalizedName) {
            throw new Error('Tên đồ chơi không được để trống.');
        }
        if (age.trim() === '' || !Number.isInteger(normalizedAge) || normalizedAge < 0) {
            throw new Error('Độ tuổi phải là số nguyên không âm.');
        }

        const nextId = toys.reduce((maxId, toy) => Math.max(maxId, Number(toy.id) || 0), 0) + 1;
        const toy = new Toy(nextId, normalizedName, normalizedAge, normalizedTags);
        toys.push(toy);
        return toy;
    };

    const searchToys = keyword => {
        const normalizedKeyword = keyword.trim().toLocaleLowerCase();
        if (!normalizedKeyword) return [...toys];

        return toys.filter(({ name, tags }) =>
            name.toLocaleLowerCase().includes(normalizedKeyword) ||
            tags.some(tag => tag.toLocaleLowerCase().includes(normalizedKeyword))
        );
    };

    const loadToysFromServer = async () => {
        const serverResults = await new Promise(resolve => {
            setTimeout(() => resolve(serverToys), 800);
        });

        const addedToys = serverResults.map(({ name, age, tags }) => {
            const nextId = toys.reduce((maxId, toy) => Math.max(maxId, Number(toy.id) || 0), 0) + 1;
            const toy = new Toy(nextId, name, age, [...tags]);
            toys.push(toy);
            return toy;
        });

        return addedToys;
    };

    return { listAllToys, addToy, searchToys, loadToysFromServer };
}

export default service;
