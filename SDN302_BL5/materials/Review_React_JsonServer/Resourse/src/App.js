import { useEffect, useState } from 'react';
import './App.css';
import { Button, Form, Table } from 'react-bootstrap';

const API = 'http://localhost:3001';

function App() {
  const [students, setStudents] = useState([]);
  const [courses, setCourses] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [choosenStudent, setChoosenStudent] = useState(null);
  const [coursesEnrolled, setCoursesEnrolled] = useState([]);
  const [notice, setNotice] = useState('');
  const [studentForm, setStudentForm] = useState({ name: '', email: '' });
  const [courseForm, setCourseForm] = useState({ title: '', description: '' });
  const [enrollmentForm, setEnrollmentForm] = useState({ studentId: '', courseId: '' });

  // path là endpoint, ví dụ: "students" hoặc "courses/1".
  const getData = async (path) => {
    try {
      const response = await fetch(`${API}/${path}`);

      // fetch chỉ reject khi lỗi mạng; lỗi HTTP như 404 vẫn cần kiểm tra riêng.
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      return await response.json();
    } catch (e) {
      console.error('Không lấy được dữ liệu:', e);
      throw e;
    }
  };

  const sendData = async (path, method, body) => {
    const response = await fetch(`${API}/${path}`, {
      method,
      headers: { 'Content-Type': 'application/json' },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    return response;
  };

  const refreshData = async () => {
    const [studentsData, coursesData, enrollmentsData] = await Promise.all([
      getData('students'),
      getData('courses'),
      getData('enrollments'),
    ]);
    setStudents(studentsData);
    setCourses(coursesData);
    setEnrollments(enrollmentsData);
  };

  useEffect(() => {
    const loadData = async () => {
      try {
        const [studentsData, coursesData, enrollmentsData] = await Promise.all([
          getData('students'),
          getData('courses'),
          getData('enrollments'),
        ]);

        setStudents(studentsData);
        setCourses(coursesData);
        setEnrollments(enrollmentsData);
      } catch (e) {
        setError('Không thể tải dữ liệu.');
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, []);

  const chooseStudent = (id) => {
    console.log(courses);
    console.log(enrollments);
    const coursesId = new Set(
      enrollments
        .filter((e) => String(e.studentId) === String(id))
        .map((e) => String(e.courseId))
    );
    console.log(coursesId);
    console.log(coursesEnrolled);
    setCoursesEnrolled(courses.filter((c) => coursesId.has(String(c.id))));

    setChoosenStudent(students.find((s) => String(s.id) === String(id)));
  };

  const handleAction = async (action, successMessage) => {
    setError('');
    setNotice('');
    try {
      await action();
      await refreshData();
      setNotice(successMessage);
    } catch (e) {
      console.error(e);
      setError(`Thao tác thất bại: ${e.message}`);
    }
  };

  const addStudent = (event) => {
    event.preventDefault();
    handleAction(async () => {
      await sendData('students', 'POST', studentForm);
      setStudentForm({ name: '', email: '' });
    }, 'Đã thêm học viên.');
  };

  const addCourse = (event) => {
    event.preventDefault();
    handleAction(async () => {
      await sendData('courses', 'POST', courseForm);
      setCourseForm({ title: '', description: '' });
    }, 'Đã thêm khóa học.');
  };

  const addEnrollment = (event) => {
    event.preventDefault();
    const exists = enrollments.some((item) =>
      String(item.studentId) === enrollmentForm.studentId &&
      String(item.courseId) === enrollmentForm.courseId
    );
    if (exists) {
      setError('Học viên này đã đăng ký khóa học đó rồi.');
      setNotice('');
      return;
    }

    handleAction(async () => {
      await sendData('enrollments', 'POST', {
        studentId: Number(enrollmentForm.studentId),
        courseId: Number(enrollmentForm.courseId),
      });
      setEnrollmentForm({ studentId: '', courseId: '' });
    }, 'Đã đăng ký khóa học cho học viên.');
  };

  const deleteStudent = (id) => {
    handleAction(async () => {
      const related = enrollments.filter((item) => String(item.studentId) === String(id));
      for (const enrollment of related) {
        await sendData(`enrollments/${enrollment.id}`, 'DELETE');
      }
      await sendData(`students/${id}`, 'DELETE');
      if (String(choosenStudent?.id) === String(id)) {
        setChoosenStudent(null);
        setCoursesEnrolled([]);
      }
    }, 'Đã xóa học viên và các lượt đăng ký liên quan.');
  };

  const deleteCourse = (id) => {
    handleAction(async () => {
      const related = enrollments.filter((item) => String(item.courseId) === String(id));
      for (const enrollment of related) {
        await sendData(`enrollments/${enrollment.id}`, 'DELETE');
      }
      await sendData(`courses/${id}`, 'DELETE');
    }, 'Đã xóa khóa học và các lượt đăng ký liên quan.');
  };

  return (
    <main className="App container py-4">
      <h3>Danh sách sinh viên</h3>
      {loading && <p>Đang tải dữ liệu...</p>}
      {error && <p role="alert" className="text-danger">{error}</p>}
      {notice && <p role="status" className="text-success">{notice}</p>}
      {!loading && !error && (
        <Table striped bordered hover width={7} size="sm">
          <thead>
            <tr><th>ID</th><th>Tên</th><th>Email</th><th>Thao tác</th></tr>
          </thead>
          <tbody>
            {students.map((student) => (
              <tr key={student.id} className={choosenStudent?.id === student.id ? 'table-danger' : ''}>
                <td onClick={() => chooseStudent(student.id)} role="button">{student.id}</td>
                <td onClick={() => chooseStudent(student.id)} role="button">{student.name}</td>
                <td onClick={() => chooseStudent(student.id)} role="button">{student.email}</td>
                <td><Button size="sm" variant="danger" onClick={() => deleteStudent(student.id)}>Delete</Button></td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}

      {choosenStudent && (
        <>
          <h3>Các khóa học sinh viên {choosenStudent.name} đã đăng ký</h3>
          <Table striped bordered hover>
            <thead><tr><th>ID</th><th>Tên khóa học</th><th>Mô tả</th></tr></thead>
            <tbody>{coursesEnrolled.map((course) => (
              <tr key={course.id}><td>{course.id}</td><td>{course.title}</td><td>{course.description}</td></tr>
            ))}</tbody>
          </Table>
        </>
      )}

      <h3>Danh sách khóa học</h3>
      {!loading && !error && (
        <Table striped bordered hover>
          <thead><tr><th>ID</th><th>Tên khóa học</th><th>Mô tả</th><th>Thao tác</th></tr></thead>
          <tbody>{courses.map((course) => (
            <tr key={course.id}>
              <td>{course.id}</td><td>{course.title}</td><td>{course.description}</td>
              <td><Button size="sm" variant="danger" onClick={() => deleteCourse(course.id)}>Delete</Button></td>
            </tr>
          ))}</tbody>
        </Table>
      )}

      <section className="forms-grid mt-5">
        <Form onSubmit={addStudent} className="border rounded p-3">
          <h4>Thêm học viên</h4>
          <Form.Group className="mb-3">
            <Form.Label>Họ tên</Form.Label>
            <Form.Control required value={studentForm.name} onChange={(e) => setStudentForm({ ...studentForm, name: e.target.value })} />
          </Form.Group>
          <Form.Group className="mb-3">
            <Form.Label>Email</Form.Label>
            <Form.Control required type="email" value={studentForm.email} onChange={(e) => setStudentForm({ ...studentForm, email: e.target.value })} />
          </Form.Group>
          <Button type="submit">Thêm học viên</Button>
        </Form>

        <Form onSubmit={addCourse} className="border rounded p-3">
          <h4>Thêm khóa học</h4>
          <Form.Group className="mb-3">
            <Form.Label>Tên khóa học</Form.Label>
            <Form.Control required value={courseForm.title} onChange={(e) => setCourseForm({ ...courseForm, title: e.target.value })} />
          </Form.Group>
          <Form.Group className="mb-3">
            <Form.Label>Mô tả</Form.Label>
            <Form.Control required as="textarea" rows={2} value={courseForm.description} onChange={(e) => setCourseForm({ ...courseForm, description: e.target.value })} />
          </Form.Group>
          <Button type="submit">Thêm khóa học</Button>
        </Form>

        <Form onSubmit={addEnrollment} className="border rounded p-3">
          <h4>Đăng ký khóa học</h4>
          <Form.Group className="mb-3">
            <Form.Label>Học viên</Form.Label>
            <Form.Select required value={enrollmentForm.studentId} onChange={(e) => setEnrollmentForm({ ...enrollmentForm, studentId: e.target.value })}>
              <option value="">Chọn học viên</option>
              {students.map((student) => <option key={student.id} value={student.id}>{student.name}</option>)}
            </Form.Select>
          </Form.Group>
          <Form.Group className="mb-3">
            <Form.Label>Khóa học</Form.Label>
            <Form.Select required value={enrollmentForm.courseId} onChange={(e) => setEnrollmentForm({ ...enrollmentForm, courseId: e.target.value })}>
              <option value="">Chọn khóa học</option>
              {courses.map((course) => <option key={course.id} value={course.id}>{course.title}</option>)}
            </Form.Select>
          </Form.Group>
          <Button type="submit" disabled={!students.length || !courses.length}>Đăng ký</Button>
        </Form>
      </section>
    </main>
  );
}

export default App;
