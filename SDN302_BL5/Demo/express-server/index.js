const express = require('express');
const data = require('./data');

const server = express();
// res.end("hello");

//1. API GET(/toys) get all toys
server.get("/toys", (req, res) => {
    res.status(200).json(data);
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

//2. API POST(/toys) insert a toy into data
server.post("/toys", (req, res) => {
    try {
        const toys = req.body;

        if (toys.length === 0) {
            res.status(400).json({
                message: `There is no data to insert`
            });
        }

        data.push(toys);
        res.status(201).json({ message: "insert successfully", newToy: toys });
    } catch (e) {
        throw e
    }
});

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


require('dotenv').config();
const HOST = process.env.HOST;
const PORT = process.env.PORT;

server.listen(PORT, HOST, () => {
    console.log(`server is running at http://${HOST}:${PORT}`);
});
