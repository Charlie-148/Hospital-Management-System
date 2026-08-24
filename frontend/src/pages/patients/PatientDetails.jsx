import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { patientsApi } from '../../api/patients.api';
import Card from '../../components/ui/Card';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorState from '../../components/common/ErrorState';
import {
  ArrowLeft,
  User,
  Phone,
  MapPin,
  HeartPulse,
  AlertTriangle,
  Pill,
  Shield,
  Calendar,
  FileText,
  CreditCard,
} from 'lucide-react';
import { formatDate } from '../../utils/formatters';

export const PatientDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [patient, setPatient] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchPatientDetails = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await patientsApi.getPatientById(id);
      setPatient(response.data || response);
    } catch (err) {
      setError(err.userMessage || 'Failed to load patient details');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPatientDetails();
  }, [id]);

  if (loading) {
    return <LoadingSpinner message="Loading patient chart..." size="lg" className="min-h-[400px]" />;
  }

  if (error || !patient) {
    return (
      <div className="space-y-4">
        <Button variant="ghost" size="sm" onClick={() => navigate(-1)} icon={ArrowLeft}>
          Back
        </Button>
        <ErrorState message={error || 'Patient not found'} onRetry={fetchPatientDetails} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center space-x-3">
          <Button variant="ghost" size="sm" onClick={() => navigate(-1)} icon={ArrowLeft}>
            Back
          </Button>
          <div>
            <div className="flex items-center space-x-2">
              <h1 className="text-2xl font-bold text-slate-800">
                {patient.firstName} {patient.lastName}
              </h1>
              <Badge status={patient.profileStatus || 'ACTIVE'} />
            </div>
            <p className="text-xs text-slate-500 font-mono mt-0.5">Patient ID: {patient._id}</p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <Link to={`/appointments?patientId=${patient._id}`}>
            <Button variant="secondary" size="sm" icon={Calendar}>
              Appointments
            </Button>
          </Link>
          <Link to={`/medical-records?patientId=${patient._id}`}>
            <Button variant="secondary" size="sm" icon={FileText}>
              Medical Records
            </Button>
          </Link>
        </div>
      </div>

      {/* Grid: Demographics, Contacts, Medical History */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Demographics & Address */}
        <div className="space-y-6">
          <Card title="Demographics & Identity">
            <div className="space-y-3 text-xs">
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Gender</span>
                <span className="font-semibold text-slate-800">{patient.gender || 'N/A'}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Date of Birth</span>
                <span className="font-semibold text-slate-800">{formatDate(patient.dateOfBirth)}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Blood Group</span>
                <span className="font-semibold text-rose-700 bg-rose-50 px-2 py-0.5 rounded border border-rose-200">
                  {patient.bloodGroup || 'N/A'}
                </span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Phone</span>
                <span className="font-semibold text-slate-800 font-mono">{patient.phone || 'N/A'}</span>
              </div>
              <div className="flex justify-between py-1.5">
                <span className="text-slate-500">User Account ID</span>
                <span className="font-mono text-slate-600 truncate max-w-[150px]">{patient.userId || 'N/A'}</span>
              </div>
            </div>
          </Card>

          <Card title="Residential Address">
            {patient.address ? (
              <div className="text-xs text-slate-700 space-y-1">
                <p className="font-medium">{patient.address.line1}</p>
                {patient.address.line2 && <p>{patient.address.line2}</p>}
                <p>
                  {patient.address.city}, {patient.address.state} {patient.address.postalCode}
                </p>
                <p className="text-slate-500 font-semibold">{patient.address.country}</p>
              </div>
            ) : (
              <p className="text-xs text-slate-500">No address recorded.</p>
            )}
          </Card>

          <Card title="Emergency Contact">
            {patient.emergencyContact ? (
              <div className="text-xs text-slate-700 space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-slate-500">Name:</span>
                  <span className="font-semibold">{patient.emergencyContact.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Relationship:</span>
                  <span className="font-medium">{patient.emergencyContact.relationship}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Phone:</span>
                  <span className="font-mono font-medium">{patient.emergencyContact.phone}</span>
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-500">No emergency contact recorded.</p>
            )}
          </Card>
        </div>

        {/* Right 2 Columns: Clinical History, Allergies, Medications & Insurance */}
        <div className="lg:col-span-2 space-y-6">
          {/* Medical History */}
          <Card
            title="Medical Conditions & History"
            subtitle="Recorded chronic illnesses, diagnoses and conditions"
          >
            {!patient.medicalHistory || patient.medicalHistory.length === 0 ? (
              <p className="text-xs text-slate-500 py-3">No recorded medical conditions.</p>
            ) : (
              <div className="space-y-2">
                {patient.medicalHistory.map((item, idx) => (
                  <div
                    key={idx}
                    className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs flex justify-between items-start"
                  >
                    <div>
                      <h4 className="font-semibold text-slate-800">{item.condition}</h4>
                      {item.notes && <p className="text-slate-600 mt-0.5">{item.notes}</p>}
                    </div>
                    {item.diagnosisDate && (
                      <span className="text-slate-500">{formatDate(item.diagnosisDate)}</span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* Allergies */}
          <Card title="Allergies & Sensitivities" subtitle="Known adverse reactions and severities">
            {!patient.allergies || patient.allergies.length === 0 ? (
              <p className="text-xs text-slate-500 py-3">No recorded allergies (NKDA).</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {patient.allergies.map((allergy, idx) => (
                  <div
                    key={idx}
                    className="p-3 bg-amber-50/50 border border-amber-200 rounded-lg text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-800">{allergy.substance}</span>
                      <Badge variant={allergy.severity === 'SEVERE' ? 'danger' : 'warning'}>
                        {allergy.severity || 'MODERATE'}
                      </Badge>
                    </div>
                    {allergy.reaction && (
                      <p className="text-slate-600 mt-1">Reaction: {allergy.reaction}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* Current Medications */}
          <Card title="Current Medications" subtitle="Active prescriptions and dosages">
            {!patient.currentMedications || patient.currentMedications.length === 0 ? (
              <p className="text-xs text-slate-500 py-3">No active medications registered.</p>
            ) : (
              <div className="space-y-2">
                {patient.currentMedications.map((med, idx) => (
                  <div
                    key={idx}
                    className="p-3 bg-sky-50/50 border border-sky-200 rounded-lg text-xs flex justify-between items-center"
                  >
                    <div>
                      <h4 className="font-semibold text-slate-800">{med.medicationName}</h4>
                      <p className="text-slate-600">
                        {med.dosage} • {med.frequency}
                      </p>
                    </div>
                    <span className="text-slate-500 font-mono text-[11px]">
                      {med.startDate ? formatDate(med.startDate) : ''}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* Insurance */}
          <Card title="Insurance Coverage" subtitle="Primary healthcare policy information">
            {patient.insurance ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <span className="text-slate-500 block">Provider</span>
                  <span className="font-semibold text-slate-800">{patient.insurance.providerName || 'N/A'}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Policy Number</span>
                  <span className="font-semibold font-mono text-slate-800">{patient.insurance.policyNumber || 'N/A'}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Plan Type</span>
                  <span className="font-medium text-slate-800">{patient.insurance.planType || 'N/A'}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Status</span>
                  <Badge status={patient.insurance.status || 'ACTIVE'} />
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-500">No insurance policy on record.</p>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
};

export default PatientDetails;
