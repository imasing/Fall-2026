const express = require('express');
const mongoose = require('mongoose');
require('dotenv').config();

//Ket noi toi DB
mongoose
    .connect(`${process.env.MONGO_URI}`)
    .then(() => console.log('Connecting to MongoDB using mongoose'))
    .catch((err) => console.log(`Connect fails: ${err}`));

const app = express();

//Tao schema
const attendanceSchema = mongoose.Schema({
    studentId: {
        type: mongoose.Schema.Types.ObjectId,
        require: true,
        ref: 'Student'
    },
    classId: {
        type: mongoose.Schema.Types.ObjectId,
        require: true,
        ref: 'Class'
    },
    date: {
        type: mongoose.Schema.Types.Date,
        require: true
    },
    status: {
        type: String,
        require: true,
        enum: ['PRESENT', 'ABSENT']
    }
});

const classeSchema = mongoose.Schema({
    className: {
        type: String,
        require: true
    },
    subjectId: {
        type: mongoose.Schema.Types.ObjectId,
        require: true,
        ref: 'Subject'
    },
    lecturerName: {
        type: String,
        require: true
    },
    status: {
        type: String,
        require: true,
        enum: ['OPEN', 'CLOSED']
    },
    enrollments: [{
        studentId: {
            type: mongoose.Schema.Types.ObjectId,
            require: true,
            ref: 'Student'
        },
        status: {
            type: String,
            require: true,
            enum: ['enrolled', 'dropped']
        }
    }]
});

const studentSchema = mongoose.Schema({
    studentCode: {
        type: String,
        require: true
    },
    fullName: {
        type: String,
        require: true
    },
    email: {
        type: String,
        require: true,
        trim: true,
        match: [
            /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
            'Please enter a valid email address'
        ]
    }
});

const subjectSchema = mongoose.Schema({
    code: {
        type: String,
        require: true
    },
    name: {
        type: String,
        require: true
    },
    credits: {
        type: Number,
        required: true,
        validate: {
            validator: Number.isInteger,
            message: 'Credits must be an integer'
        }
    },
    status: {
            type: String,
            require: true,
            enum: ['ACTIVE', 'INACTIVE']
        }
});

//models
const Attendance = mongoose.model('Attendance', attendanceSchema, 'attendances');
const Class = mongoose.model('Class', classeSchema, 'classes');
const Student = mongoose.model('Student', studentSchema, 'students');
const Subject = mongoose.model('Subject', subjectSchema, 'subjects');


app.get('/', async (req, res) => {
    try {
        res.send({ message: 'Welcome to Practical Exam!' });
    } catch (error) {
        res.send({ error: error.message });
    }
});

app.use(express.json());


const PORT = process.env.PORT || 9999;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));