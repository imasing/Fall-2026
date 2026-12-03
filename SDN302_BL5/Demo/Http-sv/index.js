const http = require('http');

//khoi tao danh sach do choi tre em
const data = [
    { id: 1, name: 'lego', age: 6, tags: ['lắp ghép', 'sáng tạo'] },
    { id: 2, name: 'pistol', age: 10, tags: ['bắn nhau', 'hành động'] },
    { id: 3, name: 'doll', age: 3, tags: ['trang trí', 'con gái'] }
];

const server = http.createServer((req, res) => {
    // res.end(`Đức đẹp trai`);


    const { url, method } = req;

    //get all toys
    if (url === '/toys' && method === 'GET') {
        res.setHeader('content-type', 'application/json');
        res.end(JSON.stringify(data));
    }
    //post (/toys) insert a new childen toy into the data
    else if (url === '/toys' && method === 'POST') {
        let body = '';
        req.on('data', item => {
            body += item;
        });
        req.on('end', () => {
            const toy = JSON.parse(body);
            data.push(toy);
        })

        res.statusCode = 201;
        res.setHeader('content-type', 'application/json');
        res.end(JSON.stringify(data));
    }

    //get (/toys/:name) search toy by name contain keyword
    //put (/toys/:id) update toy by id
    // detelte (/toys/:id) delete toy by id


    //search toy by name       
    else if (method === 'GET' && url.startsWith('/toys/')) {
        let nameParams = decodeURIComponent(url.split('/')[2]);

        let toyByName = data.filter(d => d.name.includes(nameParams));

        console.log(nameParams); 

        res.statusCode = 200;
        res.setHeader('content-type', 'application/json');
        res.end(JSON.stringify(toyByName));
    }

    //update toy by id
      else if (method === 'PUT' && url.startsWith('/toys/')) {
        const idParams = decodeURIComponent(url.split('/')[2]);

        let body = '';
        req.on('data', item => {
            body += item;
        });
        req.on('end', () => {
            const matchingIndexes = data
                .map((toy, index) => String(toy.id) === idParams ? index : -1)
                .filter(index => index !== -1);

            res.setHeader('content-type', 'application/json');

            if (matchingIndexes.length === 0) {
                res.statusCode = 404;
                res.end(JSON.stringify({ message: 'Toy not found' }));
                return;
            }

            if (matchingIndexes.length > 1) {
                res.statusCode = 409;
                res.end(JSON.stringify({ message: 'Duplicate toy IDs found' }));
                return;
            }

            let toy;
            try {
                toy = JSON.parse(body);
            } catch {
                res.statusCode = 400;
                res.end(JSON.stringify({ message: 'Invalid JSON body' }));
                return;
            }

            if (!toy || typeof toy !== 'object' || Array.isArray(toy)) {
                res.statusCode = 400;
                res.end(JSON.stringify({ message: 'Request body must be a toy object' }));
                return;
            }

            const toyIndex = matchingIndexes[0];
            data[toyIndex] = { ...data[toyIndex], ...toy, id: data[toyIndex].id };

            res.statusCode = 200;
            res.end(JSON.stringify(data[toyIndex]));
        });
    }

    //delete toy by id
    else if (method === 'DELETE' && url.startsWith('/toys/')) {
        const idParams = decodeURIComponent(url.split('/')[2]);
        const matchingIndexes = data
            .map((toy, index) => String(toy.id) === idParams ? index : -1)
            .filter(index => index !== -1);

        res.setHeader('content-type', 'application/json');

        if (matchingIndexes.length === 0) {
            res.statusCode = 404;
            res.end(JSON.stringify({ message: 'Toy not found' }));
        } else if (matchingIndexes.length > 1) {
            res.statusCode = 409;
            res.end(JSON.stringify({ message: 'Duplicate toy IDs found; nothing was deleted' }));
        } else {
            const [deletedToy] = data.splice(matchingIndexes[0], 1);
            res.statusCode = 200;
            res.end(JSON.stringify(deletedToy));
        }
    }









});

server.listen(3000, 'localhost', () => {
    console.log(`Server dang chay tai http://localhost:3000`);
});
