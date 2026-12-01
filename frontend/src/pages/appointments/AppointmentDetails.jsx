import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { appointmentsApi } from '../../api/appointments.api';
import Card from '../../components/ui/Card';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorState from '../../components/common/ErrorState';
import {
  ArrowLeft,
  Calendar,
  Clock,
  User,
  Stethoscope,
  FileText,
  CreditCard,
  CheckCircle,
  XCircle,
  DollarSign,
} from 'lucide-react';
import { formatDateTime, formatDate } from '../../utils/formatters';

export const AppointmentDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const role = user?.role?.toUpperCase();
  const canComplete = role === 'ADMIN' || role === 'DOCTOR' || role === 'RECEPTIONIST';
  const [appointment, setAppointment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [updating, setUpdating] = useState(false);

  const fetchAppointmentDetails = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await appointmentsApi.getAppointmentById(id);
      setAppointment(response.data || response);
    } catch (err) {
      setError(err.userMessage || 'Failed to load appointment details');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAppointmentDetails();
  }, [id]);

  const handleStatusUpdate = async (newStatus) => {
    setUpdating(true);
    try {
      const updated = await appointmentsApi.updateAppointment(id, {
        status: newStatus,
      });
      setAppointment(updated.data || updated);
    } catch (err) {
      alert(err.userMessage || 'Failed to update status');
    } finally {
      setUpdating(false);
    }
  };

  if (loading) {
    return <LoadingSpinner message="Loading appointment..." size="lg" className="min-h-[400px]" />;
  }

  if (error || !appointment) {
    return (
      <div className="space-y-4">
        <Button variant="ghost" size="sm" onClick={() => navigate(-1)} icon={ArrowLeft}>
          Back
        </Button>
        <ErrorState message={error || 'Appointment not found'} onRetry={fetchAppointmentDetails} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Navigation */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center space-x-3">
          <Button variant="ghost" size="sm" onClick={() => navigate(-1)} icon={ArrowLeft}>
            Back
          </Button>
          <div>
            <div className="flex items-center space-x-2">
              <h1 className="text-2xl font-bold text-slate-800">
                Appointment Consultation
              </h1>
              <Badge status={appointment.status} />
            </div>
            <p className="text-xs text-slate-500 font-mono mt-0.5">ID: {appointment._id}</p>
          </div>
        </div>

        {/* Status Actions */}
        <div className="flex items-center space-x-2">
          {appointment.status === 'SCHEDULED' && (
            <>
              {canComplete && (
                <Button
                  variant="primary"
                  size="sm"
                  loading={updating}
                  onClick={() => handleStatusUpdate('COMPLETED')}
                  className="bg-emerald-600 hover:bg-emerald-700"
                >
                  Mark as Completed
                </Button>
              )}
              <Button
                variant="danger"
                size="sm"
                loading={updating}
                onClick={() => handleStatusUpdate('CANCELLED')}
              >
                Cancel Appointment
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Grid: Details */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Details */}
        <div className="lg:col-span-2 space-y-6">
          <Card title="Appointment Information">
            <div className="space-y-4 text-xs">
              <div className="flex items-center justify-between p-3.5 bg-emerald-50 border border-emerald-200 rounded-lg">
                <div className="flex items-center space-x-3">
                  <div className="w-9 h-9 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-700">
                    <DollarSign className="w-5 h-5 text-emerald-600" />
                  </div>
                  <div>
                    <span className="text-emerald-900 font-bold block text-xs">Consultation Appointment Charges</span>
                    <span className="text-slate-500 text-[11px]">Experience-based subsidized consultation fee</span>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-lg font-bold text-emerald-700">
                    ${Number(appointment.appointmentCharges ?? 15).toFixed(2)}
                  </span>
                  <span className="text-[10px] text-slate-400 block font-normal">$5.00 - $30.00 scale</span>
                </div>
              </div>

              <div className="flex items-center space-x-3 p-3 bg-slate-50 rounded-lg">
                <Calendar className="w-5 h-5 text-sky-600 flex-shrink-0" />
                <div>
                  <span className="text-slate-500 block">Scheduled Time</span>
                  <span className="font-semibold text-slate-800 text-sm">
                    {formatDateTime(appointment.scheduledAt)}
                  </span>
                </div>
              </div>

              <div>
                <span className="text-slate-500 block mb-1">Reason for Visit</span>
                <p className="font-medium text-slate-800 bg-white p-3 border border-slate-200 rounded-md">
                  {appointment.reason || 'General Health Consultation'}
                </p>
              </div>

              <div>
                <span className="text-slate-500 block mb-1">Clinical / Receptionist Notes</span>
                <p className="text-slate-700 bg-white p-3 border border-slate-200 rounded-md whitespace-pre-wrap">
                  {appointment.notes || 'No additional notes provided.'}
                </p>
              </div>
            </div>
          </Card>
        </div>

        {/* Linked Entities & Actions */}
        <div className="space-y-6">
          <Card title="Associated IDs">
            <div className="space-y-3 text-xs">
              <div>
                <span className="text-slate-500 block">Patient ID</span>
                <span className="font-mono font-medium text-slate-800 break-all">{appointment.patientId}</span>
              </div>
              <div className="pt-2 border-t border-slate-100">
                <span className="text-slate-500 block">Doctor ID</span>
                <span className="font-mono font-medium text-slate-800 break-all">{appointment.doctorId}</span>
              </div>
              {appointment.createdBy && (
                <div className="pt-2 border-t border-slate-100">
                  <span className="text-slate-500 block">Booked By User ID</span>
                  <span className="font-mono text-slate-600 break-all">{appointment.createdBy}</span>
                </div>
              )}
            </div>
          </Card>

          <Card title="Follow-up Actions">
            <div className="space-y-2">
              <Link
                to={`/medical-records?appointmentId=${appointment._id}`}
                className="block p-3 rounded-lg border border-slate-200 hover:border-teal-300 hover:bg-teal-50/40 text-xs"
              >
                <div className="flex items-center space-x-2">
                  <FileText className="w-4 h-4 text-teal-600" />
                  <span className="font-semibold text-slate-800">Medical Record</span>
                </div>
                <p className="text-slate-500 mt-0.5">View or record diagnosis</p>
              </Link>

              <Link
                to={`/bills?appointmentId=${appointment._id}`}
                className="block p-3 rounded-lg border border-slate-200 hover:border-amber-300 hover:bg-amber-50/40 text-xs"
              >
                <div className="flex items-center space-x-2">
                  <CreditCard className="w-4 h-4 text-amber-600" />
                  <span className="font-semibold text-slate-800">Consultation Invoice</span>
                </div>
                <p className="text-slate-500 mt-0.5">Manage appointment billing</p>
              </Link>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default AppointmentDetails;
