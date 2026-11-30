import React, { useEffect, useState } from "react";
import { Button } from "react-bootstrap";

export default function ListEnrolled({ studentId, onClose }) {
    const [enrollments, setEnrollMents] = useState([]);
    const [courses, setCourses] = useState([]);
    const [students, setStudents] = useState([]);

    useEffect(() => {
        fetch('http://localhost:9999/enrollments')
            .then(response => response.json())
            .then(data => {
                console.log(data);
                setEnrollMents(data);
            })

        fetch('http://localhost:9999/courses')
            .then(response => response.json())
            .then(data => {
                console.log(data);
                setCourses(data);
            })

        fetch('http://localhost:9999/students')
            .then(response => response.json())
            .then(data => {
                console.log(data);
                setStudents(data);
            })
    }, [])

    console.log(studentId, typeof (studentId));

    const student = students.find((s) => s.id === studentId);
    console.log(student);
    const enrolled = enrollments.filter((enrollment) => enrollment.studentId === Number(studentId));
    const listCoursesEnrolled = enrolled.map(
        (e) => courses.find((c) => Number(c.id) === e.courseId)
    );

    console.log('enrolled:', enrolled);
    console.log('listCoursesEnrolled:', listCoursesEnrolled);

    return (
        <section>
            <h3>Enrolled Courses of {student?.name}</h3>
            {enrolled.length === 0 ? (
                <p>No courses enrolled.</p>
            ) : (
                <ul>
                    {listCoursesEnrolled
                    .filter(course => course)
                    .map((course) => (
                        <li key={course.id}>
                            <strong>{course.title}</strong>: {course.description}
                        </li>
                    ))}
                </ul>
            )}
            <Button type="button" onClick={onClose}>Close</Button>
        </section>
    );
}