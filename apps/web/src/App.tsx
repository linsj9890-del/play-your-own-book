import { Routes, Route, Navigate } from 'react-router-dom';
import { SetupPage } from './routes/SetupPage.js';
import { GamePage } from './routes/GamePage.js';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<SetupPage />} />
      <Route path="/game" element={<GamePage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
