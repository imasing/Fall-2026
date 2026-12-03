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
        return this.id;
    };

    getAge(){
        return this.id;
    };

    getTags(){
        return this.id;
    };

    setId(newId){
        newId = newId.trim();
        if(newId === ''){
            throw 'Id can not be empty';
        }
        this.id = newId;
    };

    setName(newName){
        newName = newName.trim();
        if(newName === ''){
            throw 'Name can not be empty';
        }
        this.name = newName;
    };

    setAge(newAge){
        this.age = newAge;
    };

    setTags(newTags){
        this.tags = newTags;
    };

};

export default Toy;