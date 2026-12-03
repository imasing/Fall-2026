class Toy {
    id = '';
    name = '';
    age = 0;
    tags = [];

    constructor(id, name, age, tags){
        this.id = id;
        this.name = name;
        this.age = age;
        this.tags = tags;
    };

    getId(){
        return this.id;
    };

    getName(){
        return this.name;
    };

    getAge(){
        return this.age;
    };

    getTags(){
        return this.tags;
    };

    setId(newId){
        newId = newId.trim();
        if(newId === ''){
            throw new Error('Id can not be empty');
        }
        this.id = newId;
    };

    setName(newName){
        newName = newName.trim();
        if(newName === ''){
            throw new Error('Name can not be empty');
        }
        this.name = newName;
    };

    setAge(newAge){
        const age = Number(newAge);
        if (!Number.isInteger(age) || age < 0) {
            throw new Error('Age must be a non-negative integer');
        }
        this.age = age;
    };

    setTags(newTags){
        if (!Array.isArray(newTags)) {
            throw new Error('Tags must be an array');
        }
        this.tags = [...newTags];
    };

};

export default Toy;
