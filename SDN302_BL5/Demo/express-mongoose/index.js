const express = require('express');
const data = require('./data');
require('dotenv').config();
const server = express();

//Ket noi toi DB
const mongoose = require('mongoose');
mongoose
    .connect(`${process.env.DBURL}${process.env.DBNAME}`)
    .then(() => console.log('Connecting to MongoDB using mongoose'))
    .catch((err) => console.log(`Connect fails: ${err}`));


//Tao schema
const departmentSchema = mongoose.Schema({
    depName: {
        type: String,
        required: true
    }
});
const employeeSchema = mongoose.Schema({
    name: {
        type: String,
        required: true
    },
    salary: {
        type: Number,
        required: true,
        min: 0
    },
    gender: {
        type: Boolean,
        required: true
    },
    dob: {
        type: String,
        required: true
    },
    depId: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
        ref: 'Department'
    }
});
const projectSchema = mongoose.Schema({
    proName: {
        type: String,
        required: true
    },
    depId: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
        ref: 'Department'
    }
});
const worksonSchema = mongoose.Schema({
    empId: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
        ref: 'Employee'
    },
    proId: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
        ref: 'Project'
    },
    workHours: {
        type: Number,
        required: true
    }
});





//Tao model
const Department = mongoose.model('Department', departmentSchema, 'departments');
const Employee = mongoose.model('Employee', employeeSchema, 'employees');
const Project = mongoose.model('Project', projectSchema, 'projects');
const Workson = mongoose.model('Workson', worksonSchema, 'worksons');




//1. API GET(/departments) get all department
server.get("/departments", async (req, res) => {

    const departmentData = await Department.find();

    res.status(200).json(departmentData);
});

server.use(express.json()); //middleware to parse JSON request body

// //Tao middleware check id ton tai
// const checkId = (req, res, next) => {
//     const toy = req.body;

//     const idToy = toy.id;

//     if(!idToy){
//         return next('id is empty');
//     }

//     const existId = data.find((d) => String(d.id) === String(idToy));

//     if(existId.length > 0){
//         return next('id existed'); //di chuyen den middleware show loi
//     }
//     else {
//         return next();
//     }
// };

// server.use((error, req, res, next) => {
//     res.status(404).json({message: error});
// });




//1.5 API GET(/employees) get all employees
server.get("/employees", async (req, res) => {

    const employeesData = await Employee.find();

    res.status(200).json(employeesData);
});


//2. API GET(/employees1) hien thi cac truong id name salary dob gender depName lay tu department
server.get("/employees1", async (req, res) => {

    // const employees1Data = await Employee.aggregate([
    //     {
    //         $lookup: {
    //             from: 'departments',
    //             localField: 'depId',
    //             foreignField: '_id',
    //             as: 'DepInfor'
    //         }
    //     },
    //     {
    //         $unwind: '$DepInfor'
    //     },
    //     {
    //         $project: {
    //             _id: 1,
    //             name: 1,
    //             salary: 1,
    //             dob: 1,
    //             gender: 1,
    //             depName: '$DepInfor.depName'
    //         }
    //     }
    // ]);

    const employees1Data = await Employee.find().populate('depId', 'depName');

    const result = employees1Data.map((e) => ({
        _id: e._id,
        name: e.name,
        salary: e.salary,
        dob: e.dob,
        gender: e.gender ? 'Male' : 'Female',
        depName: e.depId.depName
    }));

    res.status(200).json(result);
});


//---------------Practice------------:

//1. Tạo API GET: /worksons/:hour --> tim kiem danh sach worksons voi workhour >= hour,
//hien thi: id, empid, empname, proid, proname, workhour
server.get('/worksons/:hour', async (req, res) => {

    const hourParams = req.params.hour;

    if (hourParams <= 0) {
        res.status(400).json({ message: `Hour cant not be negative or 0`, recentInput: `${hourParams}` });
        return;
    }

    const worksonsData = await Workson.find();

    res.status(200).json(worksonsData.filter((w) => w.workHours >= hourParams));
});

//2. Tao API POST: /employees --> insert employee vao db
//co middleware check input kieu so cho salary, kieu date cho dob
server.post("/employees", async (req, res) => {

    const salaryBody = req.body.salary;
    const dobBody = req.body.dob;

    if (salaryBody.trim() === '') {
        res.status(400).json({ message: `salary dang bi de trong` });
        return;
    }

    if (typeof salaryBody != 'number'){
        res.status(400).json({ message: `salary phai duoc nhap so` });
        return;
    }

    if (dobBody.trim() === '') {
        res.status(400).json({ message: `dob dang bi de trong` });
        return;
    }

    const employeesData = await Employee.find();

    res.status(200).json(employeesData);
});

//3. Tao API DELETE: /employees/:id --> delete employee theo id, check id ton tai

//4. Tao API PUT: /employees/:id --> update employee theo id, check id ton tai

//5. Tao API GET: /employees/:keyword --> search employee theo name dua vao contain keyword



//3. API GET(/toys/:name) get a toy by name contains keyword
server.get('/toys/:name', (req, res) => {
    const nameParams = req.params.name;

    const result = data.filter((d) => d.name.toLocaleLowerCase().includes(nameParams.toLocaleLowerCase()));

    if (result.length === 0) {
        res.status(404).json({ message: `The ${nameParams} toy not found` });
    } else {
        if (result.length === 1) {
            res.status(200).json({ message: `Found ${result.length} of the '${nameParams}' toy:`, result: result });
        }
        else {
            res.status(200).json({ message: `Found ${result.length} of the '${nameParams}' toys:`, result: result });
        }
    }
});

//4. API PUT(/toys/:id) update a toy by id
server.put('/toys/:id', (req, res) => {
    const idParams = req.params.id;
    const updateInfor = req.body;

    const findingToy = data.find((d) => String(d.id) === String(idParams));
    if (!findingToy) {
        res.status(404).json({ message: `Toy with id '${idParams}' is not found` });
    } else {
        Object.assign(findingToy, updateInfor);
        res.status(200).json({ message: `The toy ${findingToy.name} is updated`, result: findingToy });
    }
});

//5. API DELETE(/toys/:id) delete a toy by id
server.delete('/toys/:id', (req, res) => {
    const idParams = req.params.id;

    const findingToy = data.findIndex((d) => String(d.id) === String(idParams));

    if (findingToy === -1) {
        res.status(404).json({ message: `Toy with id '${idParams}' is not found` });
    }
    else {
        data.splice(findingToy, 1);
        res.status(200).json({ message: `The toy with id '${idParams}' is deleted` })
    }
});


//6. API POST(/toyMany) insert 1 danh sach toy vao data, co kiem tra id va du lieu dau vao
server.post('/toyMany', (req, res) => {
    const toys = req.body;

    console.log(toys);

    const idToys = toys.map((t) => t.id);
    const idData = data.map((d) => d.id);
    const existedIds = idToys.filter((t) => idData.includes(t));
    const uniqueIds = new Set(idToys);
    const hasDuplicate = uniqueIds.size !== idToys.length;

    if (toys.length === 0) {
        res.status(400).json({
            message: `There is no data to insert`
        });
    }

    for (t of toys) {
        if (typeof t.id != 'number' || !Number.isInteger(t.id) || !Number.isFinite(t.id)) {
            res.status(400).json({
                message: `id have to be an interger number, not '${t.id}'`
            });
            return;
        }
    }

    if (hasDuplicate === true) {
        res.status(409).json({
            message: `There are Ids that duplicated from body request`
        });
    };

    if (existedIds.length > 0) {
        if (existedIds.length === 1) {
            res.status(409).json({
                message: `There is an existed Id: ${existedIds.join(', ')}`
            });
        }
        else {
            res.status(409).json({
                message: `There some existed Ids: ${existedIds.join(', ')}`
            });
        }
    }
    else {
        data.push(toys);
        res.status(201).json({ message: "insert successfully", newToys: toys });
    };

    console.log(idToys);
    console.log(idData);
    console.log(existedIds.join(', '));
});

//7. APT GET(/toy/:min/:max) filter do choi co age tu min den max
//8. update API GET all toys khi hien thi tag theo format: tags: "danh sach tag cach nhau dau phay"



const HOST = process.env.HOST;
const PORT = process.env.PORT;

server.listen(PORT, HOST, () => {
    console.log(`server is running at http://${HOST}:${PORT}`);
});
