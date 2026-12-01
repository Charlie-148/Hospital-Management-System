import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { patientsApi } from '../../api/patients.api';
import { doctorsApi } from '../../api/doctors.api';
import { appointmentsApi } from '../../api/appointments.api';
import { billingApi } from '../../api/billing.api';
import Card from '../../components/ui/Card';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorState from '../../components/common/ErrorState';
import {
  Users,
  Calendar,
  Stethoscope,
  PlusCircle,
  Clock,
  ArrowRight,
  UserPlus,
  CalendarPlus,
  CreditCard,
  RefreshCw,
  CalendarOff,
} from 'lucide-react';
import { formatDateTime, formatDate, formatCurrency } from '../../utils/formatters';

export const ReceptionistDashboard = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [todayAppointments, setTodayAppointments] = useState([]);
  const [availableDoctors, setAvailableDoctors] = useState([]);
  const [recentBills, setRecentBills] = useState([]);
  const [patientMap, setPatientMap] = useState({});
  const [stats, setStats] = useState({
    totalPatients: '0',
    totalDoctors: '0',
    scheduledAppointments: '0',
    totalBills: '0',
  });

  const fetchReceptionistData = useCallback(async (isManualRefresh = false) => {
    if (isManualRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);

    try {
      const [patientsRes, doctorsRes, appointmentsRes, billsRes] = await Promise.allSettled([
        patientsApi.getPatients({ limit: 100 }),
        doctorsApi.getDoctors({ limit: 100 }),
        appointmentsApi.getAppointments({ limit: 10 }),
        billingApi.getBills({ limit: 5 }),
      ]);

      // 1. Patients
      let totalPatients = '0';
      const pMap = {};
      if (patientsRes.status === 'fulfilled') {
        const val = patientsRes.value;
        totalPatients = val?.pagination?.total ?? (Array.isArray(val?.data) ? val.data.length : '0');
        const pList = val?.data || (Array.isArray(val) ? val : []);
        if (Array.isArray(pList)) {
          pList.forEach((p) => {
            pMap[p._id] = `${p.firstName} ${p.lastName}`;
          });
        }
      }
      setPatientMap(pMap);

      // 2. Doctors
      let totalDocs = '0';
      let doctorsList = [];
      if (doctorsRes.status === 'fulfilled') {
        const val = doctorsRes.value;
        totalDocs = val?.pagination?.total ?? (Array.isArray(val?.data) ? val.data.length : '0');
        doctorsList = Array.isArray(val?.data) ? val.data : [];
      }

      // 3. Appointments
      let scheduledApts = '0';
      let aptsList = [];
      if (appointmentsRes.status === 'fulfilled') {
        const val = appointmentsRes.value;
        scheduledApts = val?.total ?? val?.pagination?.total ?? (Array.isArray(val?.data) ? val.data.length : '0');
        aptsList = Array.isArray(val?.data) ? val.data : [];
      }

      // 4. Bills
      let totalBillsCount = '0';
      let billsList = [];
      if (billsRes.status === 'fulfilled') {
        const val = billsRes.value;
        totalBillsCount = val?.data?.pagination?.total ?? val?.pagination?.total ?? (Array.isArray(val?.data?.bills) ? val.data.bills.length : '0');
        billsList = val?.data?.bills || val?.bills || (Array.isArray(val?.data) ? val.data : []);
      }

      setStats({
        totalPatients,
        totalDoctors: totalDocs,
        scheduledAppointments: scheduledApts,
        totalBills: totalBillsCount,
      });
      setAvailableDoctors(doctorsList);
      setTodayAppointments(aptsList);
      setRecentBills(Array.isArray(billsList) ? billsList : []);
    } catch (err) {
      setError(err.userMessage || 'Failed to load receptionist dashboard');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchReceptionistData();
  }, [fetchReceptionistData]);

  if (loading) {
    return <LoadingSpinner message="Loading Receptionist Desk & Records..." size="lg" className="min-h-[400px]" />;
  }

  if (error) {
    return <ErrorState message={error} onRetry={() => fetchReceptionistData()} className="my-8" />;
  }

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-blue-700 via-indigo-800 to-slate-900 rounded-xl p-6 text-white shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Front Desk Reception</h1>
          <p className="text-blue-100 text-sm mt-1">
            Patient Intake, Doctor Availability, Invoicing & Appointment Scheduling
          </p>
        </div>
        <div className="flex items-center space-x-3">
          <Button
            variant="ghost"
            size="sm"
            icon={RefreshCw}
            loading={refreshing}
            onClick={() => fetchReceptionistData(true)}
            className="text-white hover:bg-white/10"
          >
            Refresh
          </Button>
          <Link to="/patients">
            <Button variant="secondary" size="sm" icon={UserPlus} className="bg-white text-blue-800 hover:bg-blue-50 border-transparent shadow">
              Register Patient
            </Button>
          </Link>
          <Link to="/appointments">
            <Button variant="secondary" size="sm" icon={CalendarPlus} className="bg-white/15 text-white hover:bg-white/25 border-transparent">
              Book Appointment
            </Button>
          </Link>
          <Link to="/bills">
            <Button variant="secondary" size="sm" icon={CreditCard} className="bg-white/15 text-white hover:bg-white/25 border-transparent">
              Create Invoice
            </Button>
          </Link>
          <Link to="/staff/leave">
            <Button variant="secondary" size="sm" icon={CalendarOff} className="bg-white/15 text-white hover:bg-white/25 border-transparent">
              Leave Portal
            </Button>
          </Link>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-5">
        <Card className="border-l-4 border-l-blue-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase text-slate-500 tracking-wider">Registered Patients</p>
              <h3 className="text-2xl font-bold text-slate-900 mt-1">{stats.totalPatients}</h3>
            </div>
            <div className="w-12 h-12 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
              <Users className="w-6 h-6" />
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100">
            <Link to="/patients" className="text-xs text-blue-600 font-medium hover:underline flex items-center">
              Patient Registry <ArrowRight className="w-3.5 h-3.5 ml-1" />
            </Link>
          </div>
        </Card>

        <Card className="border-l-4 border-l-indigo-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase text-slate-500 tracking-wider">Consultations</p>
              <h3 className="text-2xl font-bold text-slate-900 mt-1">{stats.scheduledAppointments}</h3>
            </div>
            <div className="w-12 h-12 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <Calendar className="w-6 h-6" />
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100">
            <Link to="/appointments" className="text-xs text-indigo-600 font-medium hover:underline flex items-center">
              Manage Schedule <ArrowRight className="w-3.5 h-3.5 ml-1" />
            </Link>
          </div>
        </Card>

        <Card className="border-l-4 border-l-teal-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase text-slate-500 tracking-wider">Medical Staff</p>
              <h3 className="text-2xl font-bold text-slate-900 mt-1">{stats.totalDoctors}</h3>
            </div>
            <div className="w-12 h-12 rounded-lg bg-teal-50 text-teal-600 flex items-center justify-center">
              <Stethoscope className="w-6 h-6" />
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100">
            <Link to="/doctors" className="text-xs text-teal-600 font-medium hover:underline flex items-center">
              Doctor Directory <ArrowRight className="w-3.5 h-3.5 ml-1" />
            </Link>
          </div>
        </Card>

        <Card className="border-l-4 border-l-amber-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase text-slate-500 tracking-wider">Billing Invoices</p>
              <h3 className="text-2xl font-bold text-slate-900 mt-1">{stats.totalBills}</h3>
            </div>
            <div className="w-12 h-12 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
              <CreditCard className="w-6 h-6" />
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100">
            <Link to="/bills" className="text-xs text-amber-600 font-medium hover:underline flex items-center">
              View Billing <ArrowRight className="w-3.5 h-3.5 ml-1" />
            </Link>
          </div>
        </Card>
      </div>

      {/* Main Grid: Scheduled Consultations & Doctor Directory */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Appointments Queue */}
        <div className="lg:col-span-2">
          <Card
            title="Appointment Schedule"
            subtitle="Consultations queue and scheduled patient appointments"
            action={
              <Link to="/appointments">
                <Button variant="ghost" size="sm">
                  View All
                </Button>
              </Link>
            }
          >
            {todayAppointments.length === 0 ? (
              <p className="text-sm text-slate-500 py-6 text-center">
                No appointments currently scheduled.
              </p>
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
                    {todayAppointments.map((apt) => (
                      <tr key={apt._id} className="hover:bg-slate-50">
                        <td className="py-3 px-3 font-medium text-slate-800 whitespace-nowrap">
                          {formatDateTime(apt.scheduledAt)}
                        </td>
                        <td className="py-3 px-3 text-slate-700 font-medium truncate max-w-[120px]">
                          {patientMap[apt.patientId] || 'Patient'}
                        </td>
                        <td className="py-3 px-3 text-slate-600 max-w-xs truncate">
                          {apt.reason || 'General Consultation'}
                        </td>
                        <td className="py-3 px-3">
                          <Badge status={apt.status} />
                        </td>
                        <td className="py-3 px-3 text-right">
                          <Link
                            to={`/appointments/${apt._id}`}
                            className="text-sky-600 hover:text-sky-800 font-semibold"
                          >
                            Update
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

        {/* Doctor Availability Glance */}
        <div>
          <Card
            title="Doctor Directory"
            subtitle="Current on-duty medical staff"
            action={
              <Link to="/doctors">
                <Button variant="ghost" size="sm">
                  Directory
                </Button>
              </Link>
            }
          >
            {availableDoctors.length === 0 ? (
              <p className="text-sm text-slate-500 py-4 text-center">
                No active doctors listed.
              </p>
            ) : (
              <div className="space-y-3">
                {availableDoctors.slice(0, 5).map((doc) => (
                  <div
                    key={doc._id}
                    className="p-2.5 rounded-lg border border-slate-200 bg-white flex items-center justify-between text-xs"
                  >
                    <div>
                      <h4 className="font-semibold text-slate-800">
                        Dr. {doc.firstName} {doc.lastName}
                      </h4>
                      <p className="text-slate-500">{doc.specialization || doc.department}</p>
                    </div>
                    <Badge variant={doc.available ? 'success' : 'secondary'}>
                      {doc.available ? 'Available' : 'Busy'}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>

      {/* Front Desk Recent Invoices */}
      <Card
        title="Recent Billing & Fee Collections"
        subtitle="Recent invoices and counter fee payment receipts"
        action={
          <Link to="/bills">
            <Button variant="ghost" size="sm">
              All Invoices
            </Button>
          </Link>
        }
      >
        {recentBills.length === 0 ? (
          <p className="text-sm text-slate-500 py-4 text-center">No billing history found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-4">Invoice ID</th>
                  <th className="py-2.5 px-4">Patient</th>
                  <th className="py-2.5 px-4">Amount</th>
                  <th className="py-2.5 px-4">Payment Method</th>
                  <th className="py-2.5 px-4">Payment Status</th>
                  <th className="py-2.5 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentBills.map((bill) => (
                  <tr key={bill._id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-mono font-medium text-slate-700">
                      {bill._id?.slice(-8).toUpperCase()}
                    </td>
                    <td className="py-3 px-4 text-slate-700 font-medium">
                      {patientMap[bill.patientId] || 'Patient'}
                    </td>
                    <td className="py-3 px-4 font-bold text-slate-900">
                      {formatCurrency(bill.totalAmount)}
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      {bill.paymentMethod || 'CARD'}
                    </td>
                    <td className="py-3 px-4">
                      <Badge status={bill.paymentStatus} />
                    </td>
                    <td className="py-3 px-4 text-right">
                      <Link
                        to={`/bills/${bill._id}`}
                        className="text-sky-600 hover:text-sky-800 font-semibold"
                      >
                        Receipt →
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

export default ReceptionistDashboard;
