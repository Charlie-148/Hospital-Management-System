import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { patientsApi } from '../../api/patients.api';
import { appointmentsApi } from '../../api/appointments.api';
import { medicalRecordsApi } from '../../api/medicalRecords.api';
import { billingApi } from '../../api/billing.api';
import { doctorsApi } from '../../api/doctors.api';
import Card from '../../components/ui/Card';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorState from '../../components/common/ErrorState';
import {
  Calendar,
  FileText,
  CreditCard,
  User,
  Plus,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  Clock,
  RefreshCw,
  Stethoscope,
  AlertCircle,
  Activity,
} from 'lucide-react';
import { formatDateTime, formatDate, formatCurrency } from '../../utils/formatters';

export const PatientDashboard = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [patientProfile, setPatientProfile] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [records, setRecords] = useState([]);
  const [bills, setBills] = useState([]);
  const [doctorMap, setDoctorMap] = useState({});

  const fetchPatientData = useCallback(async (isManualRefresh = false) => {
    if (isManualRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);

    try {
      const authUserId = user?.id || user?._id;

      // 1. Fetch patient profile to get actual patient MongoDB _id
      let patientDbId = authUserId;
      try {
        const profileRes = await patientsApi.getPatientByUserId(authUserId);
        const profile = profileRes?.data || profileRes;
        if (profile && profile._id) {
          setPatientProfile(profile);
          patientDbId = profile._id;
        }
      } catch (e) {
        console.warn('Patient profile lookup returned fallback to userId');
      }

      // 2. Fetch doctors for name lookup
      const doctorsPromise = doctorsApi
        .getDoctors({ limit: 100 })
        .then((res) => {
          const docs = res?.data || res?.doctors || (Array.isArray(res) ? res : []);
          const map = {};
          docs.forEach((d) => {
            map[d._id] = `Dr. ${d.firstName} ${d.lastName}${d.specialization ? ` (${d.specialization})` : ''}`;
          });
          setDoctorMap(map);
        })
        .catch(() => {});

      // 3. Fetch patient appointments
      const aptsPromise = appointmentsApi
        .getAppointments({ patientId: patientDbId, limit: 10 })
        .then((res) => {
          const items = res?.data || (Array.isArray(res) ? res : []);
          setAppointments(Array.isArray(items) ? items : []);
        })
        .catch(async () => {
          // Fallback without query params if needed
          try {
            const fallback = await appointmentsApi.getAppointments({ limit: 10 });
            const items = fallback?.data || [];
            setAppointments(Array.isArray(items) ? items : []);
          } catch {
            setAppointments([]);
          }
        });

      // 4. Fetch patient medical records
      const recsPromise = medicalRecordsApi
        .getMedicalRecords({ patientId: patientDbId, limit: 10 })
        .then((res) => {
          const items = res?.data?.records || res?.records || (Array.isArray(res?.data) ? res.data : []);
          setRecords(Array.isArray(items) ? items : []);
        })
        .catch(async () => {
          // Fallback to patient-specific endpoint
          try {
            const fallback = await medicalRecordsApi.getPatientMedicalRecords(patientDbId);
            const items = fallback?.data || (Array.isArray(fallback) ? fallback : []);
            setRecords(Array.isArray(items) ? items : []);
          } catch {
            setRecords([]);
          }
        });

      // 5. Fetch patient bills
      const billsPromise = billingApi
        .getBills({ patientId: patientDbId, limit: 10 })
        .then((res) => {
          const items = res?.data?.bills || res?.bills || (Array.isArray(res?.data) ? res.data : []);
          setBills(Array.isArray(items) ? items : []);
        })
        .catch(async () => {
          try {
            const fallback = await billingApi.getPatientBills(patientDbId);
            const items = fallback?.data || (Array.isArray(fallback) ? fallback : []);
            setBills(Array.isArray(items) ? items : []);
          } catch {
            setBills([]);
          }
        });

      await Promise.allSettled([doctorsPromise, aptsPromise, recsPromise, billsPromise]);
    } catch (err) {
      setError(err.userMessage || 'Failed to load patient dashboard data');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      fetchPatientData();
    }
  }, [user, fetchPatientData]);

  if (loading) {
    return <LoadingSpinner message="Loading your health portal & records..." size="lg" className="min-h-[400px]" />;
  }

  if (error) {
    return <ErrorState message={error} onRetry={() => fetchPatientData()} className="my-8" />;
  }

  const pendingBillsCount = bills.filter((b) => b.paymentStatus === 'PENDING').length;
  const totalDueAmount = bills
    .filter((b) => b.paymentStatus === 'PENDING')
    .reduce((sum, b) => sum + (b.totalAmount || 0), 0);

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-sky-600 to-indigo-700 rounded-xl p-6 text-white shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="flex items-center space-x-3">
            <h1 className="text-2xl font-bold">Hello, {patientProfile?.firstName || user?.firstName || 'Patient'}!</h1>
            {patientProfile?.bloodGroup && (
              <span className="bg-white/20 text-white text-xs px-2.5 py-0.5 rounded-full font-medium">
                Blood Group: {patientProfile.bloodGroup}
              </span>
            )}
          </div>
          <p className="text-sky-100 text-sm mt-1">
            Your personal patient health portal, clinical records & billing history
          </p>
        </div>
        <div className="flex items-center space-x-3">
          <Button
            variant="ghost"
            size="sm"
            icon={RefreshCw}
            loading={refreshing}
            onClick={() => fetchPatientData(true)}
            className="text-white hover:bg-white/10"
          >
            Refresh
          </Button>
          <Link to="/appointments">
            <Button variant="secondary" size="sm" icon={Plus} className="bg-white text-sky-700 hover:bg-sky-50 border-transparent shadow">
              Book Appointment
            </Button>
          </Link>
          <Link to="/ai">
            <Button variant="secondary" size="sm" icon={Sparkles} className="bg-white/15 text-white hover:bg-white/25 border-transparent">
              AI Assistant
            </Button>
          </Link>
        </div>
      </div>

      {/* Patient Summary Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <Card className="border-l-4 border-l-sky-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase text-slate-500 tracking-wider">Appointments</p>
              <h3 className="text-2xl font-bold text-slate-900 mt-1">{appointments.length}</h3>
            </div>
            <div className="w-12 h-12 rounded-lg bg-sky-50 text-sky-600 flex items-center justify-center">
              <Calendar className="w-6 h-6" />
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100">
            <Link to="/appointments" className="text-xs text-sky-600 font-medium hover:underline flex items-center">
              View appointments <ArrowRight className="w-3.5 h-3.5 ml-1" />
            </Link>
          </div>
        </Card>

        <Card className="border-l-4 border-l-emerald-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase text-slate-500 tracking-wider">Medical Records</p>
              <h3 className="text-2xl font-bold text-slate-900 mt-1">{records.length}</h3>
            </div>
            <div className="w-12 h-12 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <FileText className="w-6 h-6" />
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100">
            <Link to="/medical-records" className="text-xs text-emerald-600 font-medium hover:underline flex items-center">
              View medical history <ArrowRight className="w-3.5 h-3.5 ml-1" />
            </Link>
          </div>
        </Card>

        <Card className="border-l-4 border-l-indigo-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase text-slate-500 tracking-wider">Total Invoices</p>
              <h3 className="text-2xl font-bold text-slate-900 mt-1">{bills.length}</h3>
            </div>
            <div className="w-12 h-12 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <CreditCard className="w-6 h-6" />
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100">
            <Link to="/bills" className="text-xs text-indigo-600 font-medium hover:underline flex items-center">
              Billing overview <ArrowRight className="w-3.5 h-3.5 ml-1" />
            </Link>
          </div>
        </Card>

        <Card className={`border-l-4 ${pendingBillsCount > 0 ? 'border-l-amber-500' : 'border-l-teal-500'}`}>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase text-slate-500 tracking-wider">Pending Dues</p>
              <h3 className="text-2xl font-bold text-slate-900 mt-1">
                {pendingBillsCount > 0 ? formatCurrency(totalDueAmount) : '₹0'}
              </h3>
            </div>
            <div className={`w-12 h-12 rounded-lg ${pendingBillsCount > 0 ? 'bg-amber-50 text-amber-600' : 'bg-teal-50 text-teal-600'} flex items-center justify-center`}>
              <Activity className="w-6 h-6" />
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100">
            <span className="text-xs text-slate-500">
              {pendingBillsCount > 0 ? `${pendingBillsCount} unpaid invoice(s)` : 'All bills settled'}
            </span>
          </div>
        </Card>
      </div>

      {/* Patient Profile Card */}
      {patientProfile && (
        <Card title="Patient Health Profile" className="bg-sky-50/30 border-sky-100">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
            <div>
              <span className="text-slate-500 block mb-0.5">Date of Birth</span>
              <span className="font-semibold text-slate-800">{formatDate(patientProfile.dateOfBirth)}</span>
            </div>
            <div>
              <span className="text-slate-500 block mb-0.5">Gender</span>
              <span className="font-semibold text-slate-800">{patientProfile.gender || 'N/A'}</span>
            </div>
            <div>
              <span className="text-slate-500 block mb-0.5">Emergency Contact</span>
              <span className="font-semibold text-slate-800">
                {patientProfile.emergencyContact?.name ? `${patientProfile.emergencyContact.name} (${patientProfile.emergencyContact.relationship})` : 'N/A'}
              </span>
            </div>
            <div>
              <span className="text-slate-500 block mb-0.5">Contact Phone</span>
              <span className="font-semibold text-slate-800">{patientProfile.phone || 'N/A'}</span>
            </div>
          </div>
        </Card>
      )}

      {/* Main Grid: Appointments & Medical Records */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Appointments */}
        <Card
          title="Your Appointments"
          subtitle="Recent consultations and upcoming visits"
          action={
            <Link to="/appointments">
              <Button variant="ghost" size="sm">
                View All
              </Button>
            </Link>
          }
        >
          {appointments.length === 0 ? (
            <div className="text-center py-8">
              <Calendar className="w-10 h-10 text-slate-300 mx-auto mb-2" />
              <p className="text-sm font-medium text-slate-600">No appointments scheduled</p>
              <p className="text-xs text-slate-400 mt-1 mb-4">Book a consultation with our hospital specialists.</p>
              <Link to="/appointments">
                <Button size="sm" variant="primary" icon={Plus}>
                  Book Appointment
                </Button>
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {appointments.map((apt) => (
                <div
                  key={apt._id}
                  className="flex items-center justify-between p-3.5 rounded-lg border border-slate-200 bg-white hover:border-sky-200 transition-colors"
                >
                  <div className="flex items-start space-x-3">
                    <div className="p-2 bg-sky-50 text-sky-600 rounded-md mt-0.5">
                      <Calendar className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-sm font-semibold text-slate-800">
                        {apt.reason || 'Specialist Consultation'}
                      </h4>
                      <p className="text-xs text-slate-500 mt-0.5 flex items-center">
                        <Clock className="w-3.5 h-3.5 mr-1 text-slate-400" />
                        {formatDateTime(apt.scheduledAt)}
                      </p>
                      {apt.doctorId && doctorMap[apt.doctorId] && (
                        <p className="text-xs text-slate-600 mt-1 font-medium">
                          {doctorMap[apt.doctorId]}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-col items-end space-y-1">
                    <Badge status={apt.status} />
                    <Link
                      to={`/appointments/${apt._id}`}
                      className="text-xs text-sky-600 hover:text-sky-800 font-medium"
                    >
                      View Details →
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Medical Records Section */}
        <Card
          title="Recent Medical Records"
          subtitle="Diagnoses, symptoms and prescribed clinical treatments"
          action={
            <Link to="/medical-records">
              <Button variant="ghost" size="sm">
                View All Records
              </Button>
            </Link>
          }
        >
          {records.length === 0 ? (
            <div className="text-center py-8">
              <FileText className="w-10 h-10 text-slate-300 mx-auto mb-2" />
              <p className="text-sm font-medium text-slate-600">No medical records found</p>
              <p className="text-xs text-slate-400 mt-1">Clinical records will appear after your doctor consultations.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {records.map((rec) => (
                <div
                  key={rec._id}
                  className="p-4 rounded-lg border border-slate-200 bg-white hover:border-slate-300 transition-colors shadow-xs"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center space-x-2">
                        <h4 className="text-sm font-bold text-slate-900">{rec.diagnosis}</h4>
                        <span className="bg-emerald-50 text-emerald-700 text-[10px] font-semibold px-2 py-0.5 rounded-full border border-emerald-200">
                          {rec.status || 'ACTIVE'}
                        </span>
                      </div>
                      <p className="text-xs text-indigo-700 font-medium mt-1 flex items-center">
                        <Stethoscope className="w-3.5 h-3.5 mr-1" />
                        {doctorMap[rec.doctorId] || 'Consulting Specialist'}
                      </p>
                    </div>
                    <span className="text-[11px] text-slate-400 whitespace-nowrap">{formatDate(rec.createdAt)}</span>
                  </div>

                  {rec.symptoms && (
                    <p className="text-xs text-slate-600 mt-2 bg-slate-50 p-2 rounded border border-slate-100">
                      <span className="font-semibold text-slate-700">Symptoms:</span> {rec.symptoms}
                    </p>
                  )}

                  {rec.treatment && (
                    <p className="text-xs text-slate-600 mt-1.5 bg-slate-50 p-2 rounded border border-slate-100">
                      <span className="font-semibold text-slate-700">Treatment:</span> {rec.treatment}
                    </p>
                  )}

                  {Array.isArray(rec.medications) && rec.medications.length > 0 && (
                    <div className="mt-2 text-xs">
                      <span className="font-semibold text-slate-700">Medications: </span>
                      <span className="text-slate-600">
                        {rec.medications.map((m) => `${m.name} ${m.dosage || ''} (${m.frequency || ''})`).join(', ')}
                      </span>
                    </div>
                  )}

                  <div className="mt-3 pt-2 border-t border-slate-100 flex items-center justify-between">
                    <span className="text-[11px] text-slate-400 font-mono">Record ID: {rec._id}</span>
                    <Link
                      to={`/medical-records/${rec._id}`}
                      className="text-xs text-sky-600 hover:text-sky-800 font-semibold flex items-center"
                    >
                      Full Details <ArrowRight className="w-3 h-3 ml-1" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Invoices and Billing Section */}
      <Card
        title="Invoices & Billing History"
        subtitle="Medical consultation fees, lab tests & payment receipts"
        action={
          <Link to="/bills">
            <Button variant="ghost" size="sm">
              All Invoices
            </Button>
          </Link>
        }
      >
        {bills.length === 0 ? (
          <div className="text-center py-8">
            <CreditCard className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <p className="text-sm font-medium text-slate-600">No billing records found</p>
            <p className="text-xs text-slate-400 mt-1">Invoices generated for consultations will appear here.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Invoice ID</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Items / Service</th>
                  <th className="py-3 px-4">Total Amount</th>
                  <th className="py-3 px-4">Payment Method</th>
                  <th className="py-3 px-4">Payment Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {bills.map((bill) => (
                  <tr key={bill._id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-3 px-4 font-mono font-medium text-slate-700">
                      {bill._id?.slice(-8).toUpperCase() || bill._id}
                    </td>
                    <td className="py-3 px-4 text-slate-600 whitespace-nowrap">{formatDate(bill.createdAt)}</td>
                    <td className="py-3 px-4 text-slate-700 max-w-xs truncate">
                      {bill.items?.map((item) => item.description).join(', ') || 'Consultation & Services'}
                    </td>
                    <td className="py-3 px-4 font-bold text-slate-900 whitespace-nowrap">
                      {formatCurrency(bill.totalAmount)}
                    </td>
                    <td className="py-3 px-4 text-slate-600 font-medium">
                      {bill.paymentMethod || 'CARD'}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <Badge status={bill.paymentStatus} />
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <Link
                        to={`/bills/${bill._id}`}
                        className="text-sky-600 hover:text-sky-800 font-semibold text-xs inline-flex items-center"
                      >
                        View Receipt <ArrowRight className="w-3 h-3 ml-1" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
};

export default PatientDashboard;
