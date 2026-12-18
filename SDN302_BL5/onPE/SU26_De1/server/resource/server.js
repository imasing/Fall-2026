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


//test 
app.get('/api/students/', async (req, res) => {

});


//Q1
app.get('/api/classes/:classId/students', async (req, res) => {
    try {
        const classIdParams = req.params.classId;
        const statusQuery = req.query.status;

        if (!mongoose.isValidObjectId(classIdParams)) {
            res.status(400).json({ error: `Invalid class Id: ${classIdParams}` });
            return;
        }

        if (!['enrolled', 'dropped'].includes(statusQuery)) {
            res.status(400).json({ error: `Invalid status: ${classIdParams}` });
            return;
        }

        const classData = await Class.findById(classIdParams).populate('enrollments.studentId');

        if (!classData) {
            return res.status(404).json({ error: `Class with id = ${classIdParams} is not found` });
        }

        const listStudent = classData.enrollments.filter((e) => e.status === statusQuery).map((e) => ({
            id: e.studentId.id,
            studentCode: e.studentId.studentCode,
            fullName: e.studentId.fullName,
            email: e.studentId.email
        }));

        return res.status(200).json(listStudent);
    } catch (e) {
        return res.status(500).json(e);
    }
});


//Q2
app.get('/api/classes/:classId/attendance-summary', async (req, res) => {
    try {
        const classIdParams = req.params.classId;

        if (!mongoose.isValidObjectId(classIdParams)) {
            return res.status(400).json({ error: `Invalid classId: ${classIdParams}` });
        }

        const classData = await Class.findById(classIdParams).populate('enrollments.studentId');

        if (!classData) {
            return res.status(404).json({ error: `Class with id = ${classIdParams} not found` });
        }

        const listStudent = classData.enrollments.filter(e => e.status === 'enrolled');

        const result = await Promise.all(listStudent.map(async (s) => {
            const totalSession = await Attendance.find({ classId: classIdParams, studentId: s.studentId._id });

            const present = totalSession.filter(s => s.status === 'PRESENT');
            const absent = totalSession.filter(s => s.status === 'ABSENT');

            const attendanceRate = ( present.length/ totalSession.length )*100;

            const warning = attendanceRate < 80;

            const format = {
                studentCode: s.studentId.studentCode,
                fullName: s.studentId.fullName,
                totalSessions: totalSession.length,
                present: present.length,
                absent: absent.length,
                attendanceRate: Number(attendanceRate.toFixed(1)),
                warning: warning
            }

            return format;
        }));

        return res.status(200).json(result);

    } catch (error) {
        return res.status(500).json(error);
    }
});


//Q3
app.get('/api/students/:studentId/attendances', async (req, res) => {
    try {
        const studentIdParams = req.params.studentId;

        if(!mongoose.isValidObjectId(studentIdParams)){
            return res.status(400).json({error: `Invalid studentId: ${studentIdParams}`});
        }

        const studentData = await Attendance.find({studentId: studentIdParams}).populate('studentId').populate('classId');

        if(studentData.length === 0){
            return res.status(404).json({error: `Studnet with id = ${studentIdParams} not found`});
        }

        const result = await Promise.all(studentData.map(async (s) => {

            const subject = await Subject.findById(s.classId.subjectId);

            const format = {
                id: s._id,
                className: s.classId.className,
                subjectName: subject.name,
                date: s.date,
                status: s.status
            }

            return format;
        }));

        return res.status(200).json(result);
        
    } catch(err){
        return res.status(500).json(err);
    }
});


//q4
app.post('api/classes/:classId/attendances', async (req, res) => {
    try {
        const classIdParams = req.params.classId;
        const { date, records } = req.body;

        if(!mongoose.isValidObjectId(classIdParams)){
            return res.status(400).json({message: `Invalid classId: ${classIdParams}`});
        }

        const classData = await Class.findById(classIdParams).populate('enrollments.studentId');

        if(!classData){
            return res.status(404).json({message: `Class with id '${classIdParams} is not found'`});
        }



    } catch (error) {
        return res.status(500).json(error);  
    }
});

const PORT = process.env.PORT || 9999;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));