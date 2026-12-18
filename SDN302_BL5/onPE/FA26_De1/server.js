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

//Q1
///api/subjects?minCredits=4&maxCredits=4
app.get('/api/subjects', async (req, res) => {
    try {

        let minCreditsQuery = req.query.minCredits;
        let maxCreditsQuery = req.query.maxCredits;

        if (!minCreditsQuery && !maxCreditsQuery) {
            return res.status(400).json({ message: `minCredits and maxCredits are required and must be positive integers` });
        }

        minCreditsQuery = Number(minCreditsQuery);
        maxCreditsQuery = Number(maxCreditsQuery);

        if (!Number.isInteger(minCreditsQuery) || !Number.isInteger(maxCreditsQuery)) {
            return res.status(400).json({ message: `minCredits and maxCredits are required and must be positive integers` });
        }

        if (minCreditsQuery < 1 || maxCreditsQuery < 1) {
            return res.status(400).json({ message: `minCredits and maxCredits must be positive integers` });
        }

        if (minCreditsQuery > maxCreditsQuery) {
            return res.status(400).json({ message: `minCredits must be less than or equal to maxCredits` });
        }

        const subjectData = await Subject.find({ credits: { $lte: maxCreditsQuery, $gte: minCreditsQuery } });

        const format = subjectData.map((s) => ({
            id: s._id,
            code: s.code,
            name: s.name,
            credits: s.credits,
            status: s.status
        }));

        return res.status(200).json(format);

    } catch (error) {
        return res.status(500).json(error);
    }
});

//Q2
///api/classes/workload-summary?lecturer=Dr. Nguyen Minh Tuan
app.get('/api/classes/workload-summary', async (req, res) => {
    try {
        const lecturerQuery = req.query.lecturer;

        if (!lecturerQuery || lecturerQuery.trim() === '') {
            return res.status(400).json({ error: `Query param lecturer is required` });
        }

        const classData = await Class.find({ lecturerName: lecturerQuery }).populate('subjectId');

        if (classData.length === 0) {
            return res.status(404).json({ error: `No classes found for lecturer "${lecturerQuery}"` });
        }

        const result = await Promise.all(classData.map(async (c) => {
            const enrollments = c.enrollments.filter((e) => e.status === 'enrolled');
            const enrolledCount = enrollments.length;

            const totalEnrolled = await Class.find({ lecturerName: lecturerQuery, 'enrollments.status': 'enrolled' });
            let totalEnrolledCount = totalEnrolled.map(e => e.enrollments.filter(e => e.status === 'enrolled').length);
            totalEnrolledCount = totalEnrolledCount.reduce((sum, n) => sum + n, 0);

            const totalClasses = classData.length;

            const totalCredits = classData.map((c) => c.subjectId.credits).reduce((sum, n) => sum + n, 0);

            const format = {
                lecturerName: c.lecturerName,
                totalClasses: totalClasses,
                totalCredits: totalCredits,
                totalEnrolledStudents: totalEnrolledCount,
                classes: [
                    {
                        className: c.className,
                        subjectName: c.subjectId.name,
                        subjectCredits: c.subjectId.credits,
                        status: c.status,
                        enrolledCount: enrolledCount
                    }
                ]
            }

            return format;

        }));

        return res.status(200).json(result);
    } catch (error) {
        return res.status(500).json(error);
    }
});


//q3
//"65aa00000000000000000001"*
app.get('/api/subjects/:subjectId/curriculum', async (req, res) => {
    try {

        const subjectIdParams = req.params.subjectId;

        if (!mongoose.isValidObjectId(subjectIdParams)) {
            return res.status(400).json({ error: `Invalid subjectId: ${subjectIdParams}` });
        };

        const subjectData = await Subject.findById(subjectIdParams);

        if (!subjectData) {
            return res.status(404).json({ error: `Subject with id = ${subjectIdParams} not found` });
        };

        const classData = await Class.find({ subjectId: subjectIdParams });
        const classes = classData.map((c) => {
            const enrolledCount = c.enrollments.filter((e) => e.status === 'enrolled').length;
            const droppedCount = c.enrollments.filter((e) => e.status === 'dropped').length;
            return {
                className: c.className,
                lecturerName: c.lecturerName,
                status: c.status,
                enrolledCount: enrolledCount,
                droppedCount: droppedCount
            }
        });

        const result = {
            id: subjectData._id,
            code: subjectData.code,
            name: subjectData.name,
            credits: subjectData.credits,
            status: subjectData.status,
            classes: classes
        };
        return res.status(200).json(result);
    } catch (error) {
        return res.status(500).json(error);
    }
});

const PORT = process.env.PORT || 9999;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));