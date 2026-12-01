import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

// Layout & Guards
import AppLayout from '../components/layout/AppLayout';
import ProtectedRoute from './ProtectedRoute';
import RoleRoute from './RoleRoute';

// Auth Pages
import Home from '../pages/Home';
import Login from '../pages/auth/Login';
import Register from '../pages/auth/Register';
import VerifyOtp from '../pages/auth/VerifyOtp';
import ForgotPassword from '../pages/auth/ForgotPassword';
import Unauthorized from '../pages/auth/Unauthorized';

// Dashboards
import AdminDashboard from '../pages/admin/Dashboard';
import HRApprovals from '../pages/admin/HRApprovals';
import DoctorDashboard from '../pages/doctor/Dashboard';
import PatientDashboard from '../pages/patient/Dashboard';
import ReceptionistDashboard from '../pages/receptionist/Dashboard';
import StaffLeavePortal from '../pages/staff/StaffLeavePortal';

// Resource Pages
import PatientsList from '../pages/patients/PatientsList';
import PatientDetails from '../pages/patients/PatientDetails';
import DoctorsList from '../pages/doctors/DoctorsList';
import DoctorDetails from '../pages/doctors/DoctorDetails';
import AppointmentsList from '../pages/appointments/AppointmentsList';
import AppointmentDetails from '../pages/appointments/AppointmentDetails';
import NotificationsList from '../pages/notifications/NotificationsList';
import BillingList from '../pages/billing/BillingList';
import BillDetails from '../pages/billing/BillDetails';
import MedicalRecordsList from '../pages/medical-records/MedicalRecordsList';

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
    case 'NURSE':
    case 'PHARMACIST':
    case 'LAB_TECHNICIAN':
    case 'STAFF':
      return <Navigate to="/staff/dashboard" replace />;
    default:
      return <Navigate to="/login" replace />;
  }
};

export const AppRoutes = () => {
  return (
    <Routes>
      {/* Public Routes */}
      <Route path="/" element={<Home />} />
      <Route path="/home" element={<Home />} />
      <Route path="/careers" element={<Home initialSection="careers" />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/verify-otp" element={<VerifyOtp />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/unauthorized" element={<Unauthorized />} />

      {/* Dashboard Redirect Helper */}
      <Route path="/dashboard" element={<RootRedirect />} />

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
        <Route
          path="/staff/dashboard"
          element={
            <RoleRoute allowedRoles={['NURSE', 'PHARMACIST', 'LAB_TECHNICIAN', 'STAFF', 'ADMIN', 'DOCTOR', 'RECEPTIONIST']}>
              <StaffLeavePortal />
            </RoleRoute>
          }
        />
        <Route
          path="/staff/leave"
          element={
            <RoleRoute allowedRoles={['ADMIN', 'DOCTOR', 'RECEPTIONIST', 'NURSE', 'PHARMACIST', 'LAB_TECHNICIAN', 'STAFF']}>
              <StaffLeavePortal />
            </RoleRoute>
          }
        />
        <Route
          path="/admin/hr"
          element={
            <RoleRoute allowedRoles={['ADMIN']}>
              <HRApprovals />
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

        {/* Notifications Module */}
        <Route
          path="/notifications"
          element={
            <RoleRoute allowedRoles={['ADMIN', 'DOCTOR', 'PATIENT', 'RECEPTIONIST', 'NURSE', 'PHARMACIST', 'LAB_TECHNICIAN', 'STAFF']}>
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

        {/* Medical Records & Prescriptions Module */}
        <Route
          path="/medical-records"
          element={
            <RoleRoute allowedRoles={['ADMIN', 'DOCTOR', 'PATIENT']}>
              <MedicalRecordsList />
            </RoleRoute>
          }
        />
      </Route>

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

export default AppRoutes;
