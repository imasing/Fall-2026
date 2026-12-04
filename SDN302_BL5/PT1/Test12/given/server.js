require('dotenv').config();

const express = require('express');
const data = require('./data');

const server = express();
server.use(express.json());

function isNonEmptyObject(value) {
    return value !== null
        && typeof value === 'object'
        && !Array.isArray(value)
        && Object.keys(value).length > 0;
}

// GET /users
server.get('/users', (req, res) => {
    const users = data.map((user) => ({
        id: user.id,
        account: user.account,
        password: user.password,
        name: user.name,
        gender: user.gender === 1 ? 'male' : 'female',
        email: user.email,
        phone: user.phone,
        status: user.status,
        role: user.role,
        profile: user.profile?.address?.city
    }));

    res.status(200).json(users);
});

// GET /users/:account
server.get('/users/:account', (req, res) => {
    const user = data.filter((item) => item.account.includes(req.params.account));

    if (!user) {
        return res.status(404).json({
            message: `Account '${req.params.account}' does not exist`
        });
    }

    return res.status(200).json({ message: 'USER FOUND!', user });
});

// POST /users
server.post('/users', (req, res) => {
    const user = req.body;

    if (!isNonEmptyObject(user)) {
        return res.status(400).json({ message: 'Request body must not be empty' });
    }

    const requiredFields = {
        id: 'User id',
        account: 'Account',
        password: 'Password',
        name: 'Name',
        email: 'Email',
        phone: 'Phone'
    };

    for (const [field, label] of Object.entries(requiredFields)) {
        if (typeof user[field] !== 'string' || user[field].trim() === '') {
            return res.status(400).json({ message: `${label} can not be empty` });
        }
    }

    if (user.gender !== 0 && user.gender !== 1) {
        return res.status(400).json({ message: 'Gender input must be 0 or 1' });
    }

    if (user.status !== 'Active' && user.status !== 'Unactive') {
        return res.status(400).json({
            message: "Status must be 'Active' or 'Unactive'"
        });
    }

    if (!isNonEmptyObject(user.role)) {
        return res.status(400).json({ message: 'Role can not be empty' });
    }

    if (!isNonEmptyObject(user.profile)) {
        return res.status(400).json({ message: 'Profile can not be empty' });
    }

    if (data.some((item) => item.account === user.account)) {
        return res.status(409).json({ message: 'Account already existed' });
    }

    if (data.some((item) => item.email === user.email)) {
        return res.status(409).json({ message: 'Email already existed' });
    }

    data.push(user);
    return res.status(201).json({ message: 'Insert user successfully', newUser: user });
});

// PUT /users/:account/:password
server.put('/users/:account/:password', (req, res) => {
    const user = data.find((item) => item.account === req.params.account);

    if (!user) {
        return res.status(404).json({
            message: `User with account '${req.params.account}' is not found`
        });
    }

    if (user.password !== req.params.password) {
        return res.status(400).json({ message: 'The password is not correct' });
    }

    if (!isNonEmptyObject(req.body)) {
        return res.status(400).json({ message: 'Request body must not be empty' });
    }

    Object.assign(user, req.body);
    return res.status(200).json({
        message: `The user with account '${req.params.account}' is updated`,
        result: user
    });
});

// DELETE /users/:account
server.delete('/users/:account', (req, res) => {
    const userIndex = data.findIndex((item) => item.account === req.params.account);

    if (userIndex === -1) {
        return res.status(404).json({
            message: `User with account '${req.params.account}' is not found`
        });
    }

    data.splice(userIndex, 1);
    return res.status(200).json({
        message: `The user with account '${req.params.account}' is deleted`
    });
});

const HOST = process.env.HOST;
const PORT = process.env.PORT;

server.listen(PORT, HOST, () => {
    console.log(`Server is running at http://${HOST}:${PORT}`);
});
