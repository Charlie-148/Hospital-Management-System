import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { doctorsApi } from '../../api/doctors.api';
import Card from '../../components/ui/Card';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorState from '../../components/common/ErrorState';
import {
  ArrowLeft,
  Stethoscope,
  Phone,
  Mail,
  Award,
  Clock,
  Calendar,
  Building,
  CheckCircle,
  XCircle,
} from 'lucide-react';

export const DoctorDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [doctor, setDoctor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [updating, setUpdating] = useState(false);

  const fetchDoctorDetails = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await doctorsApi.getDoctorById(id);
      setDoctor(response.data || response);
    } catch (err) {
      setError(err.userMessage || 'Failed to load doctor profile');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDoctorDetails();
  }, [id]);

  const toggleAvailability = async () => {
    if (!doctor) return;
    setUpdating(true);
    try {
      const updated = await doctorsApi.updateDoctor(doctor._id, {
        available: !doctor.available,
      });
      setDoctor(updated.data || updated);
    } catch (err) {
      alert(err.userMessage || 'Failed to update availability');
    } finally {
      setUpdating(false);
    }
  };

  if (loading) {
    return <LoadingSpinner message="Loading doctor profile..." size="lg" className="min-h-[400px]" />;
  }

  if (error || !doctor) {
    return (
      <div className="space-y-4">
        <Button variant="ghost" size="sm" onClick={() => navigate(-1)} icon={ArrowLeft}>
          Back
        </Button>
        <ErrorState message={error || 'Doctor not found'} onRetry={fetchDoctorDetails} />
      </div>
    );
  }

  const canEdit = user?.role === 'ADMIN' || (user?.role === 'DOCTOR' && (user?.id === doctor.userId || user?._id === doctor.userId));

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
                Dr. {doctor.firstName} {doctor.lastName}
              </h1>
              <Badge variant={doctor.available ? 'success' : 'secondary'}>
                {doctor.available ? 'Available' : 'Unavailable'}
              </Badge>
            </div>
            <p className="text-xs text-slate-500 font-mono mt-0.5">Doctor ID: {doctor._id}</p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          {canEdit && (
            <Button
              variant={doctor.available ? 'outline' : 'primary'}
              size="sm"
              loading={updating}
              onClick={toggleAvailability}
            >
              {doctor.available ? 'Set as Unavailable' : 'Set as Available'}
            </Button>
          )}
          <Link to={`/appointments?doctorId=${doctor._id}`}>
            <Button variant="secondary" size="sm" icon={Calendar}>
              Doctor Appointments
            </Button>
          </Link>
        </div>
      </div>

      {/* Grid: Overview, Contact, Qualifications */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Card: Basic Professional Details */}
        <div className="space-y-6">
          <Card title="Professional Profile">
            <div className="space-y-3 text-xs">
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Department</span>
                <span className="font-semibold text-slate-800">{doctor.department}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Specialization</span>
                <span className="font-semibold text-sky-700 bg-sky-50 px-2 py-0.5 rounded border border-sky-200">
                  {doctor.specialization}
                </span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Qualification</span>
                <span className="font-semibold text-slate-800">{doctor.qualification}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Experience</span>
                <span className="font-semibold text-slate-800">{doctor.experience} Years</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Appointment Charges</span>
                <span className="font-bold text-emerald-700">
                  ${Number(doctor.appointmentCharges ?? 15).toFixed(2)}
                  <span className="text-[10px] text-slate-400 font-normal ml-1">(Affordable • $5.00 - $30.00)</span>
                </span>
              </div>
              <div className="flex justify-between py-1.5">
                <span className="text-slate-500">User Account ID</span>
                <span className="font-mono text-slate-600 truncate max-w-[150px]">{doctor.userId || 'N/A'}</span>
              </div>
            </div>
          </Card>

          <Card title="Direct Contact">
            <div className="space-y-2 text-xs text-slate-700">
              <div className="flex items-center space-x-2 py-1">
                <Phone className="w-4 h-4 text-slate-400" />
                <span className="font-mono">{doctor.phone || 'N/A'}</span>
              </div>
              <div className="flex items-center space-x-2 py-1">
                <Mail className="w-4 h-4 text-slate-400" />
                <span>{doctor.email || 'N/A'}</span>
              </div>
            </div>
          </Card>
        </div>

        {/* Right 2 Columns: Office Location & Actions */}
        <div className="lg:col-span-2 space-y-6">
          <Card title="Clinic Office & Location">
            {doctor.address ? (
              <div className="text-xs text-slate-700 space-y-1">
                <p className="font-medium">{doctor.address.line1}</p>
                {doctor.address.line2 && <p>{doctor.address.line2}</p>}
                <p>
                  {doctor.address.city}, {doctor.address.state} {doctor.address.postalCode}
                </p>
                <p className="text-slate-500 font-semibold">{doctor.address.country}</p>
              </div>
            ) : (
              <p className="text-xs text-slate-500">No specific office address recorded.</p>
            )}
          </Card>

          <Card title="Quick Clinical Actions">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Link
                to={`/appointments`}
                className="p-4 rounded-lg border border-slate-200 hover:border-sky-300 hover:bg-sky-50/40 transition-colors block text-xs"
              >
                <h4 className="font-semibold text-slate-800 text-sm mb-1">Book Consultation</h4>
                <p className="text-slate-500">Schedule an appointment with Dr. {doctor.firstName} {doctor.lastName}</p>
              </Link>

              <Link
                to="/doctors"
                className="p-4 rounded-lg border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/40 transition-colors block text-xs"
              >
                <h4 className="font-semibold text-slate-800 text-sm mb-1">Doctors Directory</h4>
                <p className="text-slate-500">Explore specialists across all medical departments</p>
              </Link>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default DoctorDetails;
