import List from './components/List';
import Enroll from './components/Enroll';
import ManageStudent from './components/ManageStudent';
import ManageCourses from './components/ManageCourses';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<List />}>
          <Route index element={<List />} />
          <Route path="enroll" element={<Enroll />} />
          <Route path="manageStudent" element={<ManageStudent />} />
          <Route path="manageCourses" element={<ManageCourses />} />
          {/* <Route path="*" element={<NoPage />} /> */}
        </Route>
      </Routes>
    </Router>

  );
}

export default App;
