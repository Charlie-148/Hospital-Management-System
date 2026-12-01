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
  Stethoscope,
  Calendar,
  CreditCard,
  ArrowRight,
  RefreshCw,
  TrendingUp,
  Receipt,
  UserPlus,
  Building,
  UserCheck,
} from 'lucide-react';
import { formatDate, formatDateTime, formatCurrency } from '../../utils/formatters';

export const AdminDashboard = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [stats, setStats] = useState({
    totalPatients: '0',
    totalDoctors: '0',
    totalAppointments: '0',
    totalBills: '0',
    totalRevenue: '₹0',
    paidBillsCount: 0,
    pendingBillsCount: 0,
  });
  const [recentAppointments, setRecentAppointments] = useState([]);
  const [recentBills, setRecentBills] = useState([]);
  const [doctorMap, setDoctorMap] = useState({});
  const [patientMap, setPatientMap] = useState({});

  const fetchDashboardData = useCallback(async (isManualRefresh = false) => {
    if (isManualRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);

    try {
      const [patientsRes, doctorsRes, appointmentsRes, billsRes] = await Promise.allSettled([
        patientsApi.getPatients({ limit: 200 }),
        doctorsApi.getDoctors({ limit: 200 }),
        appointmentsApi.getAppointments({ limit: 10 }),
        billingApi.getBills({ limit: 10 }),
      ]);

      // 1. Process Patients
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

      // 2. Process Doctors
      let totalDoctors = '0';
      const dMap = {};
      if (doctorsRes.status === 'fulfilled') {
        const val = doctorsRes.value;
        totalDoctors = val?.pagination?.total ?? (Array.isArray(val?.data) ? val.data.length : '0');
        const dList = val?.data || (Array.isArray(val) ? val : []);
        if (Array.isArray(dList)) {
          dList.forEach((d) => {
            dMap[d._id] = `Dr. ${d.firstName} ${d.lastName}${d.specialization ? ` (${d.specialization})` : ''}`;
          });
        }
      }
      setDoctorMap(dMap);

      // 3. Process Appointments
      let totalAppointments = '0';
      let appointmentsList = [];
      if (appointmentsRes.status === 'fulfilled') {
        const val = appointmentsRes.value;
        totalAppointments = val?.total ?? val?.pagination?.total ?? (Array.isArray(val?.data) ? val.data.length : '0');
        appointmentsList = Array.isArray(val?.data) ? val.data : [];
      }
      setRecentAppointments(appointmentsList);

      // 4. Process Bills
      let totalBills = '0';
      let billsList = [];
      let paidCount = 0;
      let pendingCount = 0;
      let totalRev = 0;
      if (billsRes.status === 'fulfilled') {
        const val = billsRes.value;
        totalBills = val?.data?.pagination?.total ?? val?.pagination?.total ?? (Array.isArray(val?.data?.bills) ? val.data.bills.length : '0');
        billsList = val?.data?.bills || val?.bills || (Array.isArray(val?.data) ? val.data : []);
        if (Array.isArray(billsList)) {
          billsList.forEach((b) => {
            if (b.paymentStatus === 'PAID') {
              paidCount++;
              totalRev += b.totalAmount || 0;
            } else if (b.paymentStatus === 'PENDING') {
              pendingCount++;
            }
          });
        }
      }
      setRecentBills(Array.isArray(billsList) ? billsList : []);

      setStats({
        totalPatients,
        totalDoctors,
        totalAppointments,
        totalBills,
        totalRevenue: formatCurrency(totalRev),
        paidBillsCount: paidCount,
        pendingBillsCount: pendingCount,
      });
    } catch (err) {
      setError(err.userMessage || 'Failed to load dashboard metrics');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  if (loading) {
    return <LoadingSpinner message="Loading Admin Operations Dashboard..." size="lg" className="min-h-[400px]" />;
  }

  if (error) {
    return <ErrorState message={error} onRetry={() => fetchDashboardData()} className="my-8" />;
  }

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-sky-700 via-indigo-800 to-slate-900 rounded-xl p-6 text-white shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Welcome back, {user?.firstName || 'Admin'}!</h1>
          <p className="text-sky-100 text-sm mt-1">
            Hospital Operations & Multi-Service Health Management Dashboard
          </p>
        </div>
        <div className="flex items-center space-x-3">
          <Link to="/admin/hr">
            <Button
              variant="secondary"
              size="sm"
              icon={UserCheck}
              className="bg-white text-sky-900 hover:bg-sky-50 border-transparent shadow"
            >
              HR & Approvals
            </Button>
          </Link>
          <Button
            variant="ghost"
            size="sm"
            icon={RefreshCw}
            loading={refreshing}
            onClick={() => fetchDashboardData(true)}
            className="text-white hover:bg-white/10"
          >
            Refresh
          </Button>
        </div>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <Card className="border-l-4 border-l-sky-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase text-slate-500 tracking-wider">Patients</p>
              <h3 className="text-2xl font-bold text-slate-900 mt-1">{stats.totalPatients}</h3>
            </div>
            <div className="w-12 h-12 rounded-lg bg-sky-50 text-sky-600 flex items-center justify-center">
              <Users className="w-6 h-6" />
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100">
            <Link to="/patients" className="text-xs text-sky-600 font-medium hover:underline flex items-center">
              Patient Directory <ArrowRight className="w-3.5 h-3.5 ml-1" />
            </Link>
          </div>
        </Card>

        <Card className="border-l-4 border-l-emerald-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase text-slate-500 tracking-wider">Doctors</p>
              <h3 className="text-2xl font-bold text-slate-900 mt-1">{stats.totalDoctors}</h3>
            </div>
            <div className="w-12 h-12 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <Stethoscope className="w-6 h-6" />
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100">
            <Link to="/doctors" className="text-xs text-emerald-600 font-medium hover:underline flex items-center">
              Medical Staff Directory <ArrowRight className="w-3.5 h-3.5 ml-1" />
            </Link>
          </div>
        </Card>

        <Card className="border-l-4 border-l-indigo-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase text-slate-500 tracking-wider">Appointments</p>
              <h3 className="text-2xl font-bold text-slate-900 mt-1">{stats.totalAppointments}</h3>
            </div>
            <div className="w-12 h-12 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <Calendar className="w-6 h-6" />
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100">
            <Link to="/appointments" className="text-xs text-indigo-600 font-medium hover:underline flex items-center">
              Appointment Schedules <ArrowRight className="w-3.5 h-3.5 ml-1" />
            </Link>
          </div>
        </Card>

        <Card className="border-l-4 border-l-amber-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase text-slate-500 tracking-wider">Invoices / Collected</p>
              <h3 className="text-2xl font-bold text-slate-900 mt-1">{stats.totalBills} ({stats.totalRevenue})</h3>
            </div>
            <div className="w-12 h-12 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
              <Receipt className="w-6 h-6" />
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100">
            <Link to="/bills" className="text-xs text-amber-600 font-medium hover:underline flex items-center">
              Financial Ledger <ArrowRight className="w-3.5 h-3.5 ml-1" />
            </Link>
          </div>
        </Card>
      </div>

      {/* Main Operations Grid: Appointments & Billing */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Scheduled Appointments */}
        <Card
          title="Scheduled Appointments Queue"
          subtitle="Hospital-wide consultations and visit timings"
          action={
            <Link to="/appointments">
              <Button variant="ghost" size="sm">
                View All
              </Button>
            </Link>
          }
        >
          {recentAppointments.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">No appointments scheduled.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-3">Date & Time</th>
                    <th className="py-2.5 px-3">Doctor</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recentAppointments.slice(0, 6).map((apt) => (
                    <tr key={apt._id} className="hover:bg-slate-50">
                      <td className="py-3 px-3 font-medium text-slate-800 whitespace-nowrap">
                        {formatDateTime(apt.scheduledAt)}
                      </td>
                      <td className="py-3 px-3 text-slate-600 max-w-xs truncate">
                        {doctorMap[apt.doctorId] || apt.reason || 'General Consultation'}
                      </td>
                      <td className="py-3 px-3">
                        <Badge status={apt.status} />
                      </td>
                      <td className="py-3 px-3 text-right">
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

        {/* Recent Invoices & Billing */}
        <Card
          title="Recent Billing Invoices"
          subtitle="Consultation invoices, fee receipts and payment statuses"
          action={
            <Link to="/bills">
              <Button variant="ghost" size="sm">
                View Ledger
              </Button>
            </Link>
          }
        >
          {recentBills.length === 0 ? (
            <div className="text-center py-6 text-slate-500">
              <CreditCard className="w-8 h-8 text-slate-300 mx-auto mb-1" />
              <p className="text-xs">No billing invoices found.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-3">Invoice</th>
                    <th className="py-2.5 px-3">Patient</th>
                    <th className="py-2.5 px-3">Amount</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recentBills.slice(0, 6).map((bill) => (
                    <tr key={bill._id} className="hover:bg-slate-50 transition-colors">
                      <td className="py-3 px-3 font-mono font-medium text-slate-700">
                        {bill._id?.slice(-6).toUpperCase()}
                      </td>
                      <td className="py-3 px-3 text-slate-600 truncate max-w-[120px]">
                        {patientMap[bill.patientId] || 'Patient'}
                      </td>
                      <td className="py-3 px-3 font-bold text-slate-900">
                        {formatCurrency(bill.totalAmount)}
                      </td>
                      <td className="py-3 px-3">
                        <Badge status={bill.paymentStatus} />
                      </td>
                      <td className="py-3 px-3 text-right whitespace-nowrap">
                        <Link
                          to={`/bills/${bill._id}`}
                          className="text-sky-600 hover:text-sky-800 font-semibold"
                        >
                          Invoice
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

      {/* Quick Hospital Management Shortcuts */}
      <Card title="Administrative Actions & Directory Management">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Link
            to="/patients"
            className="flex items-center justify-between p-4 rounded-lg border border-slate-200 hover:border-sky-300 hover:bg-sky-50/50 transition-colors text-sm"
          >
            <div className="flex items-center space-x-3">
              <div className="p-2.5 bg-sky-100 text-sky-700 rounded-lg">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <span className="font-semibold text-slate-800 block">Manage Patients</span>
                <span className="text-xs text-slate-500">View & register patient records</span>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-slate-400" />
          </Link>

          <Link
            to="/doctors"
            className="flex items-center justify-between p-4 rounded-lg border border-slate-200 hover:border-emerald-300 hover:bg-emerald-50/50 transition-colors text-sm"
          >
            <div className="flex items-center space-x-3">
              <div className="p-2.5 bg-emerald-100 text-emerald-700 rounded-lg">
                <Stethoscope className="w-5 h-5" />
              </div>
              <div>
                <span className="font-semibold text-slate-800 block">Manage Medical Staff</span>
                <span className="text-xs text-slate-500">Doctor profiles and specialties</span>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-slate-400" />
          </Link>

          <Link
            to="/bills"
            className="flex items-center justify-between p-4 rounded-lg border border-slate-200 hover:border-amber-300 hover:bg-amber-50/50 transition-colors text-sm"
          >
            <div className="flex items-center space-x-3">
              <div className="p-2.5 bg-amber-100 text-amber-700 rounded-lg">
                <CreditCard className="w-5 h-5" />
              </div>
              <div>
                <span className="font-semibold text-slate-800 block">Billing & Financials</span>
                <span className="text-xs text-slate-500">Itemized billing & receipts</span>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-slate-400" />
          </Link>
        </div>
      </Card>
    </div>
  );
};

export default AdminDashboard;
