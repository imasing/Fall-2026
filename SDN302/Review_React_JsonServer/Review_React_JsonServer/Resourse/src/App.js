// import logo from './logo.svg';
import './App.css';
import List from './components/List';
import Enroll from './components/Enroll';
import ManageStudent from './components/ManageStudent';
import ManageCourses from './components/ManageCourses';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';

function App() {
  return (
    // <div className="App">
    //   <header className="App-header">
    //     <img src={logo} className="App-logo" alt="logo" />
    //     <p>
    //       Edit <code>src/App.js</code> and save to reload.
    //     </p>
    //     <a
    //       className="App-link"
    //       href="https://reactjs.org"
    //       target="_blank"
    //       rel="noopener noreferrer"
    //     >
    //       Learn React
    //     </a>
    //   </header>
    // </div>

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
