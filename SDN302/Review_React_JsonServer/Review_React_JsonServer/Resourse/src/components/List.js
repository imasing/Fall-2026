import { Button, Table } from "react-bootstrap";
import React, { useState, useEffect } from "react";
import ListEnrolled from './ListEnrolled';
import MangageStudent from "./ManageStudent";

const List = () => {
    //states
    const [students, setStudents] = useState([]);
    const [courses, setCourses] = useState([]);
    const [selectedStudent, setSelectedStudent] = useState(0);
    const [addStudent, setAddStudent] = useState(false);

    const deleteStudent = (studentId) => {
        return fetch("http://localhost:9999/students/${studentId}", {
            method: "DELETE"
        })
            .then(res => res.json());
    };

    useEffect(() => {
        fetch('http://localhost:9999/students')
            .then(response => response.json())
            .then(data => {
                console.log(data);
                setStudents(data);
            })
    }, [])

    useEffect(() => {
        fetch('http://localhost:9999/courses')
            .then(response => response.json())
            .then(data => {
                console.log(data);
                setCourses(data);
            })
    }, [])

    return (
        <>
            <section id='studentTable'>
                <h3>Students List</h3>
                <Table striped bordered hover variant="dark">
                    <thead>
                        <tr>
                            <th>id</th>
                            <th>Name</th>
                            <th>Email</th>
                            <th></th>
                            <th></th>
                        </tr>
                    </thead>
                    <tbody>
                        {students.map((student) => (
                            <tr key={student.id}>
                                <td>{student.id}</td>
                                <td>{student.name}</td>
                                <td>{student.email}</td>
                                <td>
                                    <Button onClick={() => setSelectedStudent(student.id)}>View Courses</Button>
                                </td>
                                <td>

                                </td>
                                <td>
                                    <Button onClick={() => deleteStudent(student.id)}>-</Button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </Table>
                <Button onClick={() => setAddStudent(true)}>Click to add student</Button>
                {selectedStudent !== 0 && (<ListEnrolled studentId={selectedStudent} onClose={() => setSelectedStudent(0)} />)}
                {addStudent && (<MangageStudent onClose={() => setAddStudent(false)} />)}
            </section>

            <section id='coursesTable'>
                <h3>Courses List</h3>
                <Table striped bordered hover variant="light">
                    <thead>
                        <tr>
                            <th>id</th>
                            <th>Title</th>
                            <th>Description</th>
                        </tr>
                    </thead>
                    <tbody>
                        {courses.map((course, id) => (
                            <tr key={id}>
                                <td>{course.id}</td>
                                <td>{course.title}</td>
                                <td>{course.description}</td>
                            </tr>
                        ))}
                    </tbody>
                </Table>
            </section>
        </>
    );
}

export default List;