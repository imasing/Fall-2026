const { populate } = require('dotenv');
const express = require('express');
const app = express();
app.use(express.json());
const mongoose = require('mongoose');

mongoose
    .connect(`${process.env.URL}${process.env.DBNAME}`)
    .then(() => console.log("Connected to mongodb using mongoose"))
    .catch((error) => console.log(`Connect fail because ${error}`));

app.get('/', async (req, res) => {
    try {
        res.send({ message: 'Welcome to Practical Exam!' });
    } catch (error) {
        res.send({ error: error.message });
    }
});



//neu khong load duoc .env, chay command node --env-file=.env index.js


//tao schema
const departmentsSchema = mongoose.Schema({
    name: {
        type: String,
    },
    description: {
        type: String,
    }
});

const jobsSchema = mongoose.Schema({
    name: {
        type: String,
    },
    issues: [
        {
            title: {
                type: String,
            },
            date: {
                type: Date,
                default: Date.now
            },
            isCompleted: {
                type: Boolean,
                default: false
            }
        }
    ],
    startDate: {
        type: Date,
    },
    endDate: {
        type: Date,
    }
});

const employeesSchema = mongoose.Schema({
    name: {
        firstName: String,
        lastName: String,
        middleName: String,
    },
    dateOfBirth: {
        type: Date,
    },
    gender: {
        type: String,
        enum: ['male', 'female', 'other'],
    },
    department: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Department',
    },
    account: {
        email: String,
        password: String,
    },
    manager: {
        type: String
    },
    dependents: [
        {
            fullName: String,
            relation: String,
        }
    ],
    jobs: [
        {
            type: mongoose.Schema.Types.ObjectId
        }
    ]
});


//Tao model
const Department = mongoose.model('Department', departmentsSchema, 'departments');
const Employee = mongoose.model('Employee', employeesSchema, 'employees');
const Job = mongoose.model('Job', jobsSchema, 'jobs');


//Q1
app.get("/employee/list", async (req, res) => {
    try {

        // list all employees
        const employeesData = await Employee.find().populate('department', 'name');

        if (!employeesData) {
            return res.status(404).json({
                error: `No employee found`
            });
        }

        // format
        const employees = employeesData
            .map(e => ({
                employeeId: e._id.toString(),
                fullName: `${e.name.firstName} ${e.name.middleName} ${e.name.lastName}`,
                dob: e.dateOfBirth.toString(),
                gender: e.gender,
                email: e.email,
                department: e.department?.name,
                manager: e.manager?.manager ?? '',
                dependents: (e.dependents ?? []).map(d => ({
                        name: d.fullname,
                        relation: d.relation
                    }))              
            }));

return res.status(200).json(employees);
    } catch (err) {
    res.status(500).json({ message: err.message });
}
}
);


//Q2
app.get("/department/:departmentId", async (req, res) => {
    try {
        const { departmentId } = req.params;

        // Validate ObjectId
        if (!mongoose.isValidObjectId(departmentId)) {
            return res.status(400).json({
                error: `Invalid departmentId: ${departmentId}`
            });
        }

        const departmentData = await Department.findById(departmentId);
        if (!departmentData) {
            return res.status(404).json({
                error: `Department with id ${departmentData} is not found`
            });
        }

        const employeesData = await Employee.find({ department: departmentId});
        const manager = employeesData.find(e => e.manager);
        const manaName = manager.name
        // format
        const employees = employeesData
            .map(e => ({
                id: e._id.toString(),
                fullName: `${e.name.firstName} ${e.name.middleName} ${e.name.lastName}`,
            }));

            
        const resut = {
            department: departmentData.name,
            manager: manaName.firstName + ' ' + manaName.middleName + ' ' + manaName.lastName,
            employees: employees,
        }
        return res.status(200).json(resut);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
}
);


//Q3
app.post("/department/create", async(req, res) => {
    try {
        //fields of new department
        const name = req.body.name;
        const description = req.body.description;

        //the one would be added
        const department = {
            name: name,
            description: description
        };

        const createDepartment = await Department.insertOne(department);

        const createEmployess = await Employee.insertMany(
            req.body.employees.map(e => ({
                name: e.name,
                dateOfBirth: e.dateOfBirth,
                gender: e.gender,
                department: department._id,
                account: e.account,
                manager: e.manager,
                dependents: e.dependents,
                jobs: e.jobs
            }))
        );

        return res.status(201).json({
            message: "Create a new department and add employees successfully",
            result
        });

    } catch (err) {
        res.status(500).json({
            message: err.message
        })
    }
})

app.use(express.json());

const host = process.env.HOST;
const port = process.env.PORT || 8888;
app.listen(port, host, () => {
    console.log(`Server dang chay tai http://${host}:${port}`);
})

