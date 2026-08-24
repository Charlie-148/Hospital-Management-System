import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { doctorsApi } from '../../api/doctors.api';
import { appointmentsApi } from '../../api/appointments.api';
import { medicalRecordsApi } from '../../api/medicalRecords.api';
import { patientsApi } from '../../api/patients.api';
import Card from '../../components/ui/Card';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorState from '../../components/common/ErrorState';
import {
  Calendar,
  FileText,
  Sparkles,
  Users,
  Clock,
  ArrowRight,
  Stethoscope,
  CheckCircle2,
  RefreshCw,
  Plus,
} from 'lucide-react';
import { formatDateTime, formatDate } from '../../utils/formatters';

export const DoctorDashboard = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [doctorProfile, setDoctorProfile] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [recentRecords, setRecentRecords] = useState([]);
  const [patientMap, setPatientMap] = useState({});

  const fetchDoctorData = useCallback(async (isManualRefresh = false) => {
    if (isManualRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);

    try {
      const authUserId = user?.id || user?._id;

      // 1. Fetch doctor profile for current user
      let doctorDbId = authUserId;
      try {
        const profileRes = await doctorsApi.getDoctorByUserId(authUserId);
        const profile = profileRes?.data || profileRes;
        if (profile && profile._id) {
          setDoctorProfile(profile);
          doctorDbId = profile._id;
        }
      } catch (e) {
        console.warn('Doctor profile lookup returned fallback');
      }

      // 2. Fetch patient directory for lookup
      const patientsPromise = patientsApi
        .getPatients({ limit: 100 })
        .then((res) => {
          const list = res?.data || (Array.isArray(res) ? res : []);
          const map = {};
          list.forEach((p) => {
            map[p._id] = `${p.firstName} ${p.lastName}`;
          });
          setPatientMap(map);
        })
        .catch(() => {});

      // 3. Fetch doctor appointments
      const appointmentsPromise = appointmentsApi
        .getAppointments({ doctorId: doctorDbId, limit: 10 })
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

      // 4. Fetch doctor medical records
      const recordsPromise = medicalRecordsApi
        .getMedicalRecords({ doctorId: doctorDbId, limit: 10 })
        .then((res) => {
          const items = res?.data?.records || res?.records || (Array.isArray(res?.data) ? res.data : []);
          setRecentRecords(Array.isArray(items) ? items : []);
        })
        .catch(async () => {
          try {
            const fallback = await medicalRecordsApi.getDoctorMedicalRecords(doctorDbId);
            const items = fallback?.data || (Array.isArray(fallback) ? fallback : []);
            setRecentRecords(Array.isArray(items) ? items : []);
          } catch {
            setRecentRecords([]);
          }
        });

      await Promise.allSettled([patientsPromise, appointmentsPromise, recordsPromise]);
    } catch (err) {
      setError(err.userMessage || 'Failed to load doctor dashboard');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      fetchDoctorData();
    }
  }, [user, fetchDoctorData]);

  if (loading) {
    return <LoadingSpinner message="Loading Doctor Clinical Workspace..." size="lg" className="min-h-[400px]" />;
  }

  if (error) {
    return <ErrorState message={error} onRetry={() => fetchDoctorData()} className="my-8" />;
  }

  const scheduledCount = appointments.filter((a) => a.status === 'SCHEDULED').length;

  return (
    <div className="space-y-6">
      {/* Header Profile Banner */}
      <div className="bg-gradient-to-r from-teal-700 via-sky-800 to-indigo-900 rounded-xl p-6 text-white shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="flex items-center space-x-3">
            <h1 className="text-2xl font-bold">
              Dr. {doctorProfile?.firstName || user?.firstName} {doctorProfile?.lastName || user?.lastName}
            </h1>
            {doctorProfile?.specialization && (
              <span className="bg-white/20 text-white text-xs px-2.5 py-0.5 rounded-full font-medium">
                {doctorProfile.specialization}
              </span>
            )}
          </div>
          <p className="text-teal-100 text-sm mt-1">
            {doctorProfile?.department || 'Medical Staff'} • {doctorProfile?.qualification || 'Physician'} • Clinical Workspace
          </p>
        </div>
        <div className="flex items-center space-x-3">
          <Button
            variant="ghost"
            size="sm"
            icon={RefreshCw}
            loading={refreshing}
            onClick={() => fetchDoctorData(true)}
            className="text-white hover:bg-white/10"
          >
            Refresh
          </Button>
          <Link to="/ai">
            <Button variant="secondary" size="sm" icon={Sparkles} className="bg-white/15 text-white hover:bg-white/25 border-transparent">
              AI Symptom & Record Assistant
            </Button>
          </Link>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <Card className="border-l-4 border-l-teal-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase text-slate-500 tracking-wider">Scheduled Consultations</p>
              <h3 className="text-2xl font-bold text-slate-900 mt-1">{scheduledCount}</h3>
            </div>
            <div className="w-12 h-12 rounded-lg bg-teal-50 text-teal-600 flex items-center justify-center">
              <Calendar className="w-6 h-6" />
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100">
            <Link to="/appointments" className="text-xs text-teal-600 font-medium hover:underline flex items-center">
              View scheduled list <ArrowRight className="w-3.5 h-3.5 ml-1" />
            </Link>
          </div>
        </Card>

        <Card className="border-l-4 border-l-sky-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase text-slate-500 tracking-wider">Total Appointments</p>
              <h3 className="text-2xl font-bold text-slate-900 mt-1">{appointments.length}</h3>
            </div>
            <div className="w-12 h-12 rounded-lg bg-sky-50 text-sky-600 flex items-center justify-center">
              <Clock className="w-6 h-6" />
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100">
            <Link to="/appointments" className="text-xs text-sky-600 font-medium hover:underline flex items-center">
              All appointments <ArrowRight className="w-3.5 h-3.5 ml-1" />
            </Link>
          </div>
        </Card>

        <Card className="border-l-4 border-l-indigo-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase text-slate-500 tracking-wider">Clinical Records</p>
              <h3 className="text-2xl font-bold text-slate-900 mt-1">{recentRecords.length}</h3>
            </div>
            <div className="w-12 h-12 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <FileText className="w-6 h-6" />
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100">
            <Link to="/medical-records" className="text-xs text-indigo-600 font-medium hover:underline flex items-center">
              Medical records <ArrowRight className="w-3.5 h-3.5 ml-1" />
            </Link>
          </div>
        </Card>
      </div>

      {/* Main Grid: Consultations & Medical Records */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Appointments List */}
        <Card
          title="Assigned Consultations"
          subtitle="Patient consultations and diagnostic visits"
          action={
            <Link to="/appointments">
              <Button variant="ghost" size="sm">
                Full Schedule
              </Button>
            </Link>
          }
        >
          {appointments.length === 0 ? (
            <div className="text-center py-8 text-slate-500">
              <Calendar className="w-8 h-8 text-slate-300 mx-auto mb-1" />
              <p className="text-xs">No appointments scheduled for this physician.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-3">Date & Time</th>
                    <th className="py-2.5 px-3">Patient</th>
                    <th className="py-2.5 px-3">Reason</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {appointments.map((apt) => (
                    <tr key={apt._id} className="hover:bg-slate-50">
                      <td className="py-3 px-3 font-medium text-slate-800 whitespace-nowrap">
                        {formatDateTime(apt.scheduledAt)}
                      </td>
                      <td className="py-3 px-3 text-slate-700 font-medium truncate max-w-[120px]">
                        {patientMap[apt.patientId] || 'Patient'}
                      </td>
                      <td className="py-3 px-3 text-slate-600 max-w-xs truncate">
                        {apt.reason || 'Consultation'}
                      </td>
                      <td className="py-3 px-3">
                        <Badge status={apt.status} />
                      </td>
                      <td className="py-3 px-3 text-right whitespace-nowrap">
                        <Link
                          to={`/appointments/${apt._id}`}
                          className="text-sky-600 hover:text-sky-800 font-semibold"
                        >
                          Details
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        {/* Clinical Medical Records */}
        <Card
          title="Recent Medical Records"
          subtitle="Patient diagnoses, symptoms and treatment notes"
          action={
            <Link to="/medical-records">
              <Button variant="ghost" size="sm">
                View Records
              </Button>
            </Link>
          }
        >
          {recentRecords.length === 0 ? (
            <div className="text-center py-8 text-slate-500">
              <FileText className="w-8 h-8 text-slate-300 mx-auto mb-1" />
              <p className="text-xs">No clinical records documented yet.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {recentRecords.map((rec) => (
                <div
                  key={rec._id}
                  className="p-3.5 rounded-lg border border-slate-200 bg-white hover:border-slate-300 transition-colors"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center space-x-2">
                        <h4 className="text-sm font-bold text-slate-900">{rec.diagnosis}</h4>
                        <span className="bg-emerald-50 text-emerald-700 text-[10px] font-semibold px-2 py-0.5 rounded-full border border-emerald-200">
                          {rec.status || 'ACTIVE'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Patient: <span className="font-semibold text-slate-700">{patientMap[rec.patientId] || 'Patient'}</span>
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

                  <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between">
                    <span className="text-[11px] text-slate-400 font-mono">ID: {rec._id?.slice(-8)}</span>
                    <Link
                      to={`/medical-records/${rec._id}`}
                      className="text-xs text-teal-700 hover:text-teal-900 font-semibold flex items-center"
                    >
                      Open Record <ArrowRight className="w-3 h-3 ml-1" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Clinical Workspace Tools */}
      <Card title="Clinical Workspace Shortcuts">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Link
            to="/medical-records"
            className="flex items-center justify-between p-3.5 rounded-lg border border-slate-200 hover:border-teal-300 hover:bg-teal-50/30 transition-colors"
          >
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-teal-100 text-teal-700 rounded-md">
                <FileText className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-semibold text-slate-800">Medical Records</h4>
                <p className="text-xs text-slate-500">Create & manage clinical notes</p>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-slate-400" />
          </Link>

          <Link
            to="/patients"
            className="flex items-center justify-between p-3.5 rounded-lg border border-slate-200 hover:border-sky-300 hover:bg-sky-50/30 transition-colors"
          >
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-sky-100 text-sky-700 rounded-md">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-semibold text-slate-800">Patient Directory</h4>
                <p className="text-xs text-slate-500">Search patient health records</p>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-slate-400" />
          </Link>

          <Link
            to="/ai"
            className="flex items-center justify-between p-3.5 rounded-lg border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/30 transition-colors"
          >
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-indigo-100 text-indigo-700 rounded-md">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-semibold text-slate-800">AI Assistant</h4>
                <p className="text-xs text-slate-500">Clinical summaries & analysis</p>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-slate-400" />
          </Link>
        </div>
      </Card>
    </div>
  );
};

export default DoctorDashboard;
