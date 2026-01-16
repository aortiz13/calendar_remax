import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Welcome from './pages/Welcome';
import CalendarSelection from './pages/CalendarSelection';
import Form from './pages/Form';
import Success from './pages/Success';
import AdminSetup from './pages/AdminSetup';

export default function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen bg-slate-50 py-8 px-4 flex justify-center">
        <Routes>
          <Route path="/" element={<Welcome />} />
          <Route path="/calendar" element={<CalendarSelection />} />
          <Route path="/form" element={<Form />} />
          <Route path="/success" element={<Success />} />
          <Route path="/admin/setup" element={<AdminSetup />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
    </BrowserRouter>
  );
}
