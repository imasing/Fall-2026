import { Button } from "bootstrap";
import React, { useState } from "react";
import ListEnrolled from './ListEnrolled';

export default List = () => {
    //states
    const [students, setStudents] = useState([]);
    const [courses, setCourses] = useState([]);
    const [selectedStudent, setSelectedStudent] = useState('');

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
                        </tr>
                    </thead>
                    <tbody>
                        {students.map((student, id) => (
                            <tr key={id}>
                                <td>{student.id}</td>
                                <td>{student.name}</td>
                                <td>{student.email}</td>
                                <td>
                                    <Button onClick={() => setSelectedStudent(student.id)}>View Courses</Button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </Table>
                {selectedStudent && (<ListEnrolled studentId={selectedStudent} onClose={() => setSelectedStudent('')}/>)};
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