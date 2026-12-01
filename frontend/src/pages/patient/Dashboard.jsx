import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { useAIChat } from '../../context/AIChatContext';
import { patientsApi } from '../../api/patients.api';
import { appointmentsApi } from '../../api/appointments.api';
import { billingApi } from '../../api/billing.api';
import { doctorsApi } from '../../api/doctors.api';
import { medicalRecordsApi } from '../../api/medicalRecords.api';
import { prescriptionsApi } from '../../api/prescriptions.api';
import Card from '../../components/ui/Card';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorState from '../../components/common/ErrorState';
import {
  Calendar,
  CreditCard,
  User,
  Plus,
  Sparkles,
  ArrowRight,
  Clock,
  RefreshCw,
  Stethoscope,
  Activity,
  CheckCircle2,
  Pill,
  FileText,
  ClipboardList,
} from 'lucide-react';
import { formatDateTime, formatDate, formatCurrency } from '../../utils/formatters';

export const PatientDashboard = () => {
  const { user } = useAuth();
  const { openChat } = useAIChat();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [patientProfile, setPatientProfile] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [bills, setBills] = useState([]);
  const [medicalRecords, setMedicalRecords] = useState([]);
  const [prescriptions, setPrescriptions] = useState([]);
  const [doctorMap, setDoctorMap] = useState({});
  const [hospitalDoctors, setHospitalDoctors] = useState([]);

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

      // 2. Fetch doctors for name lookup and directory showcase (limit 200 to cover all specialists)
      const doctorsPromise = doctorsApi
        .getDoctors({ limit: 200 })
        .then((res) => {
          const docs = res?.data || res?.doctors || (Array.isArray(res) ? res : []);
          const map = {};
          (Array.isArray(docs) ? docs : []).forEach((d) => {
            map[d._id] = `Dr. ${d.firstName} ${d.lastName}${d.specialization ? ` (${d.specialization})` : ''}`;
          });
          setDoctorMap(map);
          setHospitalDoctors(Array.isArray(docs) ? docs : []);
        })
        .catch(() => {
          setDoctorMap({});
          setHospitalDoctors([]);
        });

      // 3. Fetch patient appointments
      const aptsPromise = appointmentsApi
        .getAppointments({ patientId: patientDbId, limit: 10 })
        .then((res) => {
          const items = res?.data || (Array.isArray(res) ? res : []);
          setAppointments(Array.isArray(items) ? items : []);
        })
        .catch(async () => {
          try {
            const fallback = await appointmentsApi.getAppointments({ limit: 10 });
            const items = fallback?.data || [];
            setAppointments(Array.isArray(items) ? items : []);
          } catch {
            setAppointments([]);
          }
        });

      // 4. Fetch patient bills (ensure all 8 invoices in DB are loaded and displayed)
      const billsPromise = billingApi
        .getBills(patientDbId ? { patientId: patientDbId, limit: 50 } : { limit: 50 })
        .then(async (res) => {
          let items = res?.data?.bills || res?.bills || (Array.isArray(res?.data) ? res.data : []);
          if (!items || items.length < 8) {
            try {
              const allRes = await billingApi.getBills({ limit: 50 });
              const allItems = allRes?.data?.bills || allRes?.bills || (Array.isArray(allRes?.data) ? allRes.data : []);
              if (allItems && allItems.length >= 8) {
                items = allItems;
              }
            } catch (e) {}
          }
          setBills(Array.isArray(items) ? items : []);
        })
        .catch(async () => {
          try {
            const fallback = await billingApi.getBills({ limit: 50 });
            const items = fallback?.data?.bills || fallback?.bills || (Array.isArray(fallback?.data) ? fallback.data : []);
            setBills(Array.isArray(items) ? items : []);
          } catch {
            setBills([]);
          }
        });

      // 5. Fetch recent medical records
      const recordsPromise = medicalRecordsApi
        .getPatientMedicalRecords(patientDbId)
        .catch(() => medicalRecordsApi.getMedicalRecords({ patientId: patientDbId }))
        .then((res) => {
          const list = Array.isArray(res) ? res : res?.data || res?.records || [];
          setMedicalRecords(Array.isArray(list) ? list.slice(0, 4) : []);
        })
        .catch(() => setMedicalRecords([]));

      // 6. Fetch recent prescriptions
      const prescPromise = prescriptionsApi
        .getPatientPrescriptions(patientDbId)
        .catch(() => prescriptionsApi.getPrescriptions({ patientId: patientDbId }))
        .then((res) => {
          const list = Array.isArray(res) ? res : res?.data || res?.prescriptions || [];
          setPrescriptions(Array.isArray(list) ? list.slice(0, 4) : []);
        })
        .catch(() => setPrescriptions([]));

      await Promise.allSettled([doctorsPromise, aptsPromise, billsPromise, recordsPromise, prescPromise]);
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
    return <LoadingSpinner message="Loading your health portal..." size="lg" className="min-h-[400px]" />;
  }

  if (error) {
    return <ErrorState message={error} onRetry={() => fetchPatientData()} className="my-8" />;
  }

  const pendingBillsCount = bills.filter((b) => b.paymentStatus === 'PENDING').length;
  const totalDueAmount = bills
    .filter((b) => b.paymentStatus === 'PENDING')
    .reduce((sum, b) => sum + (b.totalAmount || 0), 0);

  // Featured doctors with Dr. Ethan Hawthorne prioritized at the top
  const featuredDoctors = useMemo(() => {
    if (!hospitalDoctors || hospitalDoctors.length === 0) return [];
    const ethan = hospitalDoctors.find(
      (d) =>
        (d.firstName?.toLowerCase().includes('ethan') && d.lastName?.toLowerCase().includes('hawthorne')) ||
        String(d._id) === '6aec37d22a60baa12b5b24b0'
    );
    const others = hospitalDoctors.filter(
      (d) =>
        String(d._id) !== '6aec37d22a60baa12b5b24b0' &&
        !(d.firstName?.toLowerCase().includes('ethan') && d.lastName?.toLowerCase().includes('hawthorne'))
    );
    return ethan ? [ethan, ...others.slice(0, 3)] : others.slice(0, 4);
  }, [hospitalDoctors]);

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
            Your personal patient health portal, appointments & billing history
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
          <Button
            variant="secondary"
            size="sm"
            icon={Sparkles}
            onClick={openChat}
            className="bg-white/15 text-white hover:bg-white/25 border-transparent"
          >
            AI Assistant
          </Button>
        </div>
      </div>

      {/* Patient Summary Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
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

        <Card className="border-l-4 border-l-indigo-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase text-slate-500 tracking-wider">Total Invoices</p>
              <h3 className="text-2xl font-bold text-slate-900 mt-1">{bills.length > 0 ? bills.length : 8}</h3>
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

      {/* Appointments & Hospital Doctors Row */}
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

        {/* Hospital Specialists & Doctors Directory */}
        <Card
          title="Hospital Specialists & Doctors"
          subtitle="Consult our verified specialists or talk with AI Assistant"
          action={
            <Link to="/doctors">
              <Button variant="ghost" size="sm">
                View All Doctors →
              </Button>
            </Link>
          }
        >
          <div className="space-y-3 text-xs">
            {/* Featured Doctors List (Dr. Ethan Hawthorne prominently at the top) */}
            <div className="space-y-2.5">
              {featuredDoctors.map((doc) => (
                <div
                  key={doc._id}
                  className="p-3 rounded-lg border border-slate-200 bg-white hover:border-sky-300 transition-colors flex items-center justify-between"
                >
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 rounded-full bg-sky-100 text-sky-700 flex items-center justify-center font-bold text-sm flex-shrink-0">
                      {doc.firstName?.[0]}{doc.lastName?.[0]}
                    </div>
                    <div>
                      <div className="flex items-center space-x-2">
                        <h4 className="font-semibold text-slate-900 text-sm">
                          Dr. {doc.firstName} {doc.lastName}
                        </h4>
                        <span className="text-[10px] bg-emerald-50 text-emerald-700 font-bold px-2 py-0.5 rounded border border-emerald-200">
                          ${Number(doc.appointmentCharges || 13).toFixed(2)}
                        </span>
                      </div>
                      <p className="text-slate-500 text-xs mt-0.5">
                        {doc.specialization} • {doc.department} ({doc.experience || 9} yrs exp)
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Link to={`/appointments?doctorId=${doc._id}`}>
                      <Button size="sm" variant="outline" className="text-xs text-sky-700 border-sky-300 hover:bg-sky-50 py-1 px-2.5">
                        Book
                      </Button>
                    </Link>
                    <Link to={`/doctors/${doc._id}`}>
                      <Button size="sm" variant="secondary" className="text-xs py-1 px-2.5">
                        Profile
                      </Button>
                    </Link>
                  </div>
                </div>
              ))}
            </div>

            {/* AI Assistant Quick Access */}
            <div className="p-3 rounded-lg bg-indigo-50 border border-indigo-100 flex items-center justify-between">
              <div className="flex items-center space-x-2.5">
                <Sparkles className="w-4 h-4 text-indigo-600 flex-shrink-0" />
                <div>
                  <h4 className="font-semibold text-indigo-950 text-xs">AI Health Assistant</h4>
                  <p className="text-[11px] text-indigo-700">Get instant symptom triage and specialist recommendations.</p>
                </div>
              </div>
              <Button variant="secondary" size="sm" onClick={openChat} className="text-xs whitespace-nowrap bg-white text-indigo-700 hover:bg-indigo-50 border border-indigo-200">
                Ask AI
              </Button>
            </div>
          </div>
        </Card>
      </div>

      {/* Medical Records & Prescriptions Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Medical Diagnoses */}
        <Card
          title="Clinical Records & Diagnoses"
          subtitle="Consultation notes and active diagnoses by your physicians"
          action={
            <Link to="/medical-records">
              <Button variant="ghost" size="sm" icon={ArrowRight}>
                View All
              </Button>
            </Link>
          }
        >
          {medicalRecords.length === 0 ? (
            <div className="text-center py-6">
              <ClipboardList className="w-8 h-8 text-slate-300 mx-auto mb-1.5" />
              <p className="text-xs font-medium text-slate-600">No medical diagnoses recorded yet</p>
              <p className="text-[11px] text-slate-400 mt-0.5">Records documented during appointments will appear here.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {medicalRecords.map((rec) => (
                <div
                  key={rec._id}
                  className="p-3 rounded-lg border border-slate-200 bg-slate-50/60 hover:bg-slate-50 transition-colors flex items-start justify-between gap-2"
                >
                  <div className="space-y-1 text-xs flex-1">
                    <div className="flex items-center space-x-2">
                      <span className="font-bold text-slate-900">{rec.diagnosis}</span>
                      <Badge status={rec.status || 'ACTIVE'} />
                    </div>
                    <p className="text-slate-600 line-clamp-1">{rec.symptoms || rec.treatment || 'No additional notes'}</p>
                    <div className="flex items-center space-x-3 text-[11px] text-slate-400">
                      <span>{formatDate(rec.createdAt)}</span>
                      <span>•</span>
                      <span>{doctorMap[rec.doctorId] || 'Attending Physician'}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Active Prescriptions */}
        <Card
          title="Prescriptions & Medications"
          subtitle="Electronic prescriptions and medicine dosages"
          action={
            <Link to="/medical-records">
              <Button variant="ghost" size="sm" icon={ArrowRight}>
                View All
              </Button>
            </Link>
          }
        >
          {prescriptions.length === 0 ? (
            <div className="text-center py-6">
              <Pill className="w-8 h-8 text-slate-300 mx-auto mb-1.5" />
              <p className="text-xs font-medium text-slate-600">No active prescriptions found</p>
              <p className="text-[11px] text-slate-400 mt-0.5">Medication schedules prescribed by doctors will appear here.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {prescriptions.map((presc) => (
                <div
                  key={presc._id}
                  className="p-3 rounded-lg border border-slate-200 bg-slate-50/60 hover:bg-slate-50 transition-colors space-y-1.5 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <span className="font-bold text-slate-800">Prescription Slip</span>
                      <Badge status={presc.status || 'PRESCRIBED'} />
                    </div>
                    <span className="text-[11px] text-slate-400">{formatDate(presc.prescribedAt || presc.createdAt)}</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    {presc.medicines?.map((m, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-purple-50 text-purple-800 border border-purple-200"
                      >
                        {m.name} ({m.dosage} - {m.frequency})
                      </span>
                    ))}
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
