import { Navigate, Route, Routes } from 'react-router-dom';
import { AdminApp } from './admin/AdminApp';
import { PublicApp } from './public/PublicApp';

export default function App() {
  return (
    <Routes>
      <Route path="/admin/*" element={<AdminApp />} />
      <Route path="/*" element={<PublicApp />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
