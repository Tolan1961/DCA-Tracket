import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import DCADashboard from './pages/DCADashboard';
import LearnPage from './pages/LearnPage';

function App() {
  return (
    <HashRouter>
      <Routes>
        <Route path="/" element={<DCADashboard />} />
        <Route path="/learn" element={<LearnPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </HashRouter>
  );
}

export default App;
