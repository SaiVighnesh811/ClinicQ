// Maps browser paths to the pages available in the initial application.
import { Route, Routes } from 'react-router-dom'
import ProtectedRoute from './components/ProtectedRoute'
import Layout from './components/Layout'
import ChangePassword from './pages/ChangePassword'
import Dashboard from './pages/Dashboard'
import Home from './pages/Home'
import Login from './pages/Login'
import NotFound from './pages/NotFound'
import Register from './pages/Register'
import StaffManagement from './pages/admin/StaffManagement'
import FlagsReview from './pages/admin/FlagsReview'
import ReportStaff from './pages/doctor/ReportStaff'
import MySchedule from './pages/doctor/MySchedule'
import Doctors from './pages/patient/Doctors'
import DoctorDetail from './pages/patient/DoctorDetail'
import MyAppointments from './pages/patient/MyAppointments'
import FrontDesk from './pages/receptionist/FrontDesk'
import TodayQueue from './pages/doctor/TodayQueue'
import Board from './pages/Board'
import Insights from './pages/admin/Insights'

function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/board" element={<Board />} />
      <Route
        path="/change-password"
        element={
          <ProtectedRoute allowPending>
            <ChangePassword />
          </ProtectedRoute>
        }
      />
      <Route
        element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route path="/dashboard" element={<Dashboard />} />
        <Route
          path="/admin/staff"
          element={
            <ProtectedRoute roles={['admin']}>
              <StaffManagement />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/flags"
          element={
            <ProtectedRoute roles={['admin']}>
              <FlagsReview />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/insights"
          element={
            <ProtectedRoute roles={['admin']}>
              <Insights />
            </ProtectedRoute>
          }
        />
        <Route
          path="/doctor/report"
          element={
            <ProtectedRoute roles={['doctor']}>
              <ReportStaff />
            </ProtectedRoute>
          }
        />
        <Route
          path="/doctor/schedule"
          element={
            <ProtectedRoute roles={['doctor']}>
              <MySchedule />
            </ProtectedRoute>
          }
        />
        <Route
          path="/doctor/today"
          element={
            <ProtectedRoute roles={['doctor']}>
              <TodayQueue />
            </ProtectedRoute>
          }
        />
        <Route
          path="/doctors"
          element={
            <ProtectedRoute roles={['patient']}>
              <Doctors />
            </ProtectedRoute>
          }
        />
        <Route
          path="/doctors/:id"
          element={
            <ProtectedRoute roles={['patient']}>
              <DoctorDetail />
            </ProtectedRoute>
          }
        />
        <Route
          path="/appointments"
          element={
            <ProtectedRoute roles={['patient']}>
              <MyAppointments />
            </ProtectedRoute>
          }
        />
        <Route
          path="/reception"
          element={
            <ProtectedRoute roles={['receptionist']}>
              <FrontDesk />
            </ProtectedRoute>
          }
        />
        {/* Later chapters can wrap routes with <ProtectedRoute roles={["admin"]}>. */}
      </Route>
      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}

export default App
