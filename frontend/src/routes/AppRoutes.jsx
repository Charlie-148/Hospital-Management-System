import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

// Layout & Guards
import AppLayout from '../components/layout/AppLayout';
import ProtectedRoute from './ProtectedRoute';
import RoleRoute from './RoleRoute';

// Auth Pages
import Login from '../pages/auth/Login';
import Unauthorized from '../pages/auth/Unauthorized';

// Dashboards
import AdminDashboard from '../pages/admin/Dashboard';
import DoctorDashboard from '../pages/doctor/Dashboard';
import PatientDashboard from '../pages/patient/Dashboard';
import ReceptionistDashboard from '../pages/receptionist/Dashboard';

// Resource Pages
import PatientsList from '../pages/patients/PatientsList';
import PatientDetails from '../pages/patients/PatientDetails';
import DoctorsList from '../pages/doctors/DoctorsList';
import DoctorDetails from '../pages/doctors/DoctorDetails';
import AppointmentsList from '../pages/appointments/AppointmentsList';
import AppointmentDetails from '../pages/appointments/AppointmentDetails';
import MedicalRecordsList from '../pages/medical-records/MedicalRecordsList';
import MedicalRecordDetails from '../pages/medical-records/MedicalRecordDetails';
import NotificationsList from '../pages/notifications/NotificationsList';
import BillingList from '../pages/billing/BillingList';
import BillDetails from '../pages/billing/BillDetails';
import AiAssistant from '../pages/ai/AiAssistant';

// Root Redirect Helper
const RootRedirect = () => {
  const { user, isAuthenticated, loading } = useAuth();

  if (loading) return null;
  if (!isAuthenticated) return <Navigate to="/login" replace />;

  switch (user?.role?.toUpperCase()) {
    case 'ADMIN':
      return <Navigate to="/admin/dashboard" replace />;
    case 'DOCTOR':
      return <Navigate to="/doctor/dashboard" replace />;
    case 'PATIENT':
      return <Navigate to="/patient/dashboard" replace />;
    case 'RECEPTIONIST':
      return <Navigate to="/receptionist/dashboard" replace />;
    default:
      return <Navigate to="/login" replace />;
  }
};

export const AppRoutes = () => {
  return (
    <Routes>
      {/* Public Routes */}
      <Route path="/login" element={<Login />} />
      <Route path="/unauthorized" element={<Unauthorized />} />

      {/* Root Route -> Redirect based on Auth & Role */}
      <Route path="/" element={<RootRedirect />} />

      {/* Protected App Routes inside Layout */}
      <Route
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        {/* Role-specific Dashboards */}
        <Route
          path="/admin/dashboard"
          element={
            <RoleRoute allowedRoles={['ADMIN']}>
              <AdminDashboard />
            </RoleRoute>
          }
        />
        <Route
          path="/doctor/dashboard"
          element={
            <RoleRoute allowedRoles={['DOCTOR']}>
              <DoctorDashboard />
            </RoleRoute>
          }
        />
        <Route
          path="/patient/dashboard"
          element={
            <RoleRoute allowedRoles={['PATIENT']}>
              <PatientDashboard />
            </RoleRoute>
          }
        />
        <Route
          path="/receptionist/dashboard"
          element={
            <RoleRoute allowedRoles={['RECEPTIONIST']}>
              <ReceptionistDashboard />
            </RoleRoute>
          }
        />

        {/* Patients Module */}
        <Route
          path="/patients"
          element={
            <RoleRoute allowedRoles={['ADMIN', 'DOCTOR', 'RECEPTIONIST']}>
              <PatientsList />
            </RoleRoute>
          }
        />
        <Route
          path="/patients/:id"
          element={
            <RoleRoute allowedRoles={['ADMIN', 'DOCTOR', 'PATIENT', 'RECEPTIONIST']}>
              <PatientDetails />
            </RoleRoute>
          }
        />

        {/* Doctors Module */}
        <Route
          path="/doctors"
          element={
            <RoleRoute allowedRoles={['ADMIN', 'DOCTOR', 'PATIENT', 'RECEPTIONIST']}>
              <DoctorsList />
            </RoleRoute>
          }
        />
        <Route
          path="/doctors/:id"
          element={
            <RoleRoute allowedRoles={['ADMIN', 'DOCTOR', 'PATIENT', 'RECEPTIONIST']}>
              <DoctorDetails />
            </RoleRoute>
          }
        />

        {/* Appointments Module */}
        <Route
          path="/appointments"
          element={
            <RoleRoute allowedRoles={['ADMIN', 'DOCTOR', 'PATIENT', 'RECEPTIONIST']}>
              <AppointmentsList />
            </RoleRoute>
          }
        />
        <Route
          path="/appointments/:id"
          element={
            <RoleRoute allowedRoles={['ADMIN', 'DOCTOR', 'PATIENT', 'RECEPTIONIST']}>
              <AppointmentDetails />
            </RoleRoute>
          }
        />

        {/* Medical Records Module */}
        <Route
          path="/medical-records"
          element={
            <RoleRoute allowedRoles={['ADMIN', 'DOCTOR', 'PATIENT']}>
              <MedicalRecordsList />
            </RoleRoute>
          }
        />
        <Route
          path="/medical-records/:id"
          element={
            <RoleRoute allowedRoles={['ADMIN', 'DOCTOR', 'PATIENT']}>
              <MedicalRecordDetails />
            </RoleRoute>
          }
        />

        {/* Notifications Module */}
        <Route
          path="/notifications"
          element={
            <RoleRoute allowedRoles={['ADMIN', 'DOCTOR', 'PATIENT', 'RECEPTIONIST']}>
              <NotificationsList />
            </RoleRoute>
          }
        />

        {/* Billing Module */}
        <Route
          path="/bills"
          element={
            <RoleRoute allowedRoles={['ADMIN', 'PATIENT', 'RECEPTIONIST']}>
              <BillingList />
            </RoleRoute>
          }
        />
        <Route
          path="/bills/:id"
          element={
            <RoleRoute allowedRoles={['ADMIN', 'PATIENT', 'RECEPTIONIST']}>
              <BillDetails />
            </RoleRoute>
          }
        />

        {/* AI Assistant Module */}
        <Route
          path="/ai"
          element={
            <RoleRoute allowedRoles={['ADMIN', 'DOCTOR', 'PATIENT']}>
              <AiAssistant />
            </RoleRoute>
          }
        />
      </Route>

      {/* Fallback */}
      <Route path="*" element={<RootRedirect />} />
    </Routes>
  );
};

export default AppRoutes;
