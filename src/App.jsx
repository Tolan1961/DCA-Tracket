import { BrowserRouter, Routes, Route, NavLink } from 'react-router-dom';
import DCADashboard from './pages/DCADashboard';
import PutsCallsPage from './pages/PutsCallsPage';

function Nav() {
  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-gray-900 border-b border-gray-800 px-4 h-11 flex items-center gap-4">
      <span className="text-xs font-bold text-gray-500 uppercase tracking-widest mr-2">DCA Tracker</span>
      {[
        { to: '/', label: 'DCA Dashboard' },
        { to: '/options', label: 'Puts & Calls' },
      ].map(({ to, label }) => (
        <NavLink
          key={to}
          to={to}
          end
          className={({ isActive }) =>
            `text-sm font-medium px-3 py-1.5 rounded-lg transition-colors ${
              isActive ? 'bg-indigo-700 text-white' : 'text-gray-400 hover:text-white hover:bg-gray-800'
            }`
          }
        >
          {label}
        </NavLink>
      ))}
    </nav>
  );
}

function App() {
  return (
    <BrowserRouter>
      <Nav />
      <div className="pt-11">
        <Routes>
          <Route path="/" element={<DCADashboard />} />
          <Route path="/options" element={<PutsCallsPage />} />
        </Routes>
      </div>
    </BrowserRouter>
  );
}

export default App;
