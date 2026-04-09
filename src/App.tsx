import { Navigate, Route, Routes } from 'react-router-dom'
import AdvisorHome from './pages/AdvisorHome'
import ClientDashboard from './pages/ClientDashboard'
import MonthlyReport from './pages/MonthlyReport'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<AdvisorHome />} />
      <Route path="/client/:id" element={<ClientDashboard />} />
      <Route path="/client/:id/report" element={<MonthlyReport />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
