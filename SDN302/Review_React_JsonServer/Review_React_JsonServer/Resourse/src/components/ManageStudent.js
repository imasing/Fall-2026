import React, { useState } from "react";
import { Form, Button } from "react-bootstrap";

const MangageStudent = ({ onClose }) => {
    const [student, setStudent] = useState({});

    const addStudent = (student) => {
        fetch("http://localhost:9999/students", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(student)
        })
            .then(res => res.json());
    };

    const handleAddStudent = async () => {
        try {
            await addStudent(student);
        } catch (error) {
            console.error(error);
        }
    };

    return (
        <section>
            <h3>Add Student</h3>
            <Form striped bordered hover variant="light">
                <Form.Group>
                    <Form.Label>Name</Form.Label>
                    <Form.Control required type='text' placeholder="name"
                        value={student.name || ""}
                        onChange={(e) =>
                            setStudent({
                                ...student,
                                name: e.target.value
                            })
                        }
                    />
                </Form.Group>
                <Form.Group>
                    <Form.Label>Gmail</Form.Label>
                    <Form.Control required type='email' placeholder="gmail"
                        value={student.email || ""}
                        onChange={(e) =>
                            setStudent({
                                ...student,
                                email: e.target.value
                            })
                        } />
                </Form.Group>
            </Form>
            <Button type="button" onClick={handleAddStudent}>Add Student</Button>
            <Button type="button" onClick={onClose}>Close</Button>
        </section>
    );
}

export default MangageStudent;