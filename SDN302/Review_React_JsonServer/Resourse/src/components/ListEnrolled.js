import React, { useEffect, useState } from "react";

export default function ListEnrolled({ studentId, onClose }) {
    const [enrollments, setEnrollMents] = useState([]);
    const [courses, setCourses] = useState([]);

    useEffect(() => {
        fetch('http://localhost:9999/enrollments')
            .then(response => response.json())
            .then(data => {
                console.log(data);
                setEnrollMents(data);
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

    const enrolled = enrollments.filter((enrollment) => enrollment.studentId === studentId);
    const enrolledCourseIds = new Set(enrolled.map((enrollment) => enrollment.courseId));
    const coursesEnrolled = courses.filter((course) => enrolledCourseIds.has(course.id));

    return (
        <section>
            <h3>Enrolled Courses</h3>
            <button type="button" onClick={onClose}>Close</button>
            {coursesEnrolled.length === 0 ? (
                <p>No courses enrolled.</p>
            ) : (
                <ul>
                    {coursesEnrolled.map((course) => (
                        <li key={course.id}>
                            <strong>{course.title}</strong>: {course.description}
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
}