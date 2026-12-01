import React, { useState, useEffect, useCallback } from 'react';
import {
  CalendarOff,
  CalendarPlus,
  Clock,
  CheckCircle2,
  XCircle,
  RefreshCw,
  Send,
  ShieldCheck,
  Briefcase,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { hrApi } from '../../api/hr.api';
import Card from '../../components/ui/Card';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorState from '../../components/common/ErrorState';
import { formatDate, formatRole } from '../../utils/formatters';

export const StaffLeavePortal = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const [leaves, setLeaves] = useState([]);
  const [summary, setSummary] = useState({
    allowanceDays: 24,
    usedDays: 0,
    remainingDays: 24,
    pending: 0,
    approved: 0,
    rejected: 0,
  });

  const todayISO = new Date().toISOString().split('T')[0];
  const [form, setForm] = useState({
    leaveType: 'CASUAL',
    startDate: todayISO,
    endDate: todayISO,
    halfDay: false,
    department: 'Clinical Operations',
    emergencyContact: '',
    handoverNotes: '',
    reason: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submitSuccess, setSubmitSuccess] = useState('');
  const [cancellingId, setCancellingId] = useState(null);

  const fetchLeaves = useCallback(async (isManual = false) => {
    if (isManual) setRefreshing(true);
    else setLoading(true);
    setError(null);

    try {
      const res = await hrApi.getMyLeaves();
      const d = res?.data || {};
      setLeaves(Array.isArray(d.leaves) ? d.leaves : []);
      if (d.summary) setSummary(d.summary);
    } catch (err) {
      setError(err?.userMessage || err?.response?.data?.message || 'Failed to load leave records');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchLeaves();
  }, [fetchLeaves]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
    setSubmitError('');
    setSubmitSuccess('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');
    setSubmitSuccess('');

    if (new Date(form.endDate) < new Date(form.startDate)) {
      setSubmitError('End date cannot be earlier than start date.');
      return;
    }

    if (form.reason.trim().length < 5) {
      setSubmitError('Please provide a reason (at least 5 characters).');
      return;
    }

    setSubmitting(true);
    try {
      const res = await hrApi.applyLeave({
        ...form,
        reason: form.reason.trim(),
        handoverNotes: form.handoverNotes.trim(),
        department: form.department.trim() || 'General',
        emergencyContact: form.emergencyContact.trim(),
      });

      setSubmitSuccess(
        `Leave request ${res?.data?.leaveRef || ''} submitted for Admin approval.`
      );
      setForm((prev) => ({
        ...prev,
        halfDay: false,
        handoverNotes: '',
        reason: '',
      }));
      await fetchLeaves(true);
    } catch (err) {
      setSubmitError(
        err?.response?.data?.message || err?.userMessage || 'Unable to submit leave request.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelLeave = async (id) => {
    setCancellingId(id);
    try {
      await hrApi.cancelLeave(id);
      await fetchLeaves(true);
    } catch (err) {
      setSubmitError(err?.response?.data?.message || 'Failed to cancel leave request.');
    } finally {
      setCancellingId(null);
    }
  };

  if (loading) {
    return <LoadingSpinner message="Loading Staff Leave Portal..." size="lg" className="min-h-[400px]" />;
  }

  if (error) {
    return <ErrorState message={error} onRetry={() => fetchLeaves()} className="my-8" />;
  }

  const staffDisplayName = user?.firstName
    ? `${user.firstName} ${user.lastName || ''}`.trim()
    : user?.email || 'Staff Member';
  const isSingleDay = form.startDate && form.endDate && form.startDate === form.endDate;

  return (
    <div className="space-y-6">
      {/* Staff Welcome Banner */}
      <div className="bg-gradient-to-r from-sky-700 via-teal-700 to-slate-900 rounded-2xl p-6 text-white shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-xs font-semibold mb-2">
            <Briefcase className="w-3.5 h-3.5" />
            <span>{formatRole(user?.role)} Portal • Leave & Shift Coverage</span>
          </div>
          <h1 className="text-2xl font-bold">Welcome, {staffDisplayName}</h1>
          <p className="text-sky-100 text-sm mt-1">
            Apply for planned or emergency leave, assign duty handover notes, and track approval status.
          </p>
        </div>

        <Button
          variant="ghost"
          size="sm"
          icon={RefreshCw}
          loading={refreshing}
          onClick={() => fetchLeaves(true)}
          className="text-white hover:bg-white/10 self-start md:self-auto"
        >
          Refresh
        </Button>
      </div>

      {/* Leave Balance KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-l-4 border-l-sky-500">
          <p className="text-xs font-semibold uppercase text-slate-500">Remaining Balance</p>
          <h3 className="text-2xl font-bold text-slate-900 mt-1">
            {summary.remainingDays} <span className="text-xs font-medium text-slate-500">/ {summary.allowanceDays} days</span>
          </h3>
        </Card>
        <Card className="border-l-4 border-l-emerald-500">
          <p className="text-xs font-semibold uppercase text-slate-500">Approved Days Used</p>
          <h3 className="text-2xl font-bold text-emerald-600 mt-1">{summary.usedDays} days</h3>
        </Card>
        <Card className="border-l-4 border-l-amber-500">
          <p className="text-xs font-semibold uppercase text-slate-500">Pending Approval</p>
          <h3 className="text-2xl font-bold text-amber-600 mt-1">{summary.pending}</h3>
        </Card>
        <Card className="border-l-4 border-l-indigo-500">
          <p className="text-xs font-semibold uppercase text-slate-500">Total Requests</p>
          <h3 className="text-2xl font-bold text-slate-900 mt-1">{leaves.length}</h3>
        </Card>
      </div>

      {/* Main Split: Apply Leave Form + My Leave History */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Apply Leave Form */}
        <div className="lg:col-span-5">
          <Card title="Apply for Leave" subtitle="Requests go directly to Hospital Admin for approval">
            {submitError && (
              <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                {submitError}
              </div>
            )}
            {submitSuccess && (
              <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                <span>{submitSuccess}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Leave Type *
                  </label>
                  <select
                    name="leaveType"
                    value={form.leaveType}
                    onChange={handleChange}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                  >
                    <option value="CASUAL">Casual Leave</option>
                    <option value="SICK">Sick / Medical Leave</option>
                    <option value="ANNUAL">Annual / Earned Leave</option>
                    <option value="EMERGENCY">Emergency Leave</option>
                    <option value="MATERNITY_PATERNITY">Maternity / Paternity</option>
                    <option value="UNPAID">Unpaid Leave</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Department / Unit *
                  </label>
                  <input
                    type="text"
                    name="department"
                    value={form.department}
                    onChange={handleChange}
                    required
                    placeholder="e.g., Cardiology, ICU, Front Desk"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Start Date *
                  </label>
                  <input
                    type="date"
                    name="startDate"
                    value={form.startDate}
                    onChange={handleChange}
                    required
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    End Date *
                  </label>
                  <input
                    type="date"
                    name="endDate"
                    value={form.endDate}
                    min={form.startDate}
                    onChange={handleChange}
                    required
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
              </div>

              {isSingleDay && (
                <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    name="halfDay"
                    checked={form.halfDay}
                    onChange={handleChange}
                    className="rounded border-slate-300 text-sky-600 focus:ring-sky-500"
                  />
                  Request Half-Day Leave (0.5 day)
                </label>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Reason for Leave *
                </label>
                <textarea
                  name="reason"
                  rows={3}
                  value={form.reason}
                  onChange={handleChange}
                  required
                  placeholder="Describe the reason for your leave request..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 resize-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Shift Handover / Coverage
                  </label>
                  <input
                    type="text"
                    name="handoverNotes"
                    value={form.handoverNotes}
                    onChange={handleChange}
                    placeholder="Colleague covering shift"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Emergency Contact
                  </label>
                  <input
                    type="text"
                    name="emergencyContact"
                    value={form.emergencyContact}
                    onChange={handleChange}
                    placeholder="Phone while on leave"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
              </div>

              <Button
                type="submit"
                variant="primary"
                loading={submitting}
                icon={Send}
                className="w-full justify-center py-2.5"
              >
                Submit Leave Request
              </Button>
            </form>
          </Card>
        </div>

        {/* My Leave History */}
        <div className="lg:col-span-7">
          <Card title="My Leave History" subtitle="Track approval status and admin remarks">
            {leaves.length === 0 ? (
              <div className="py-10 text-center text-slate-500 text-sm">
                <CalendarOff className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                You haven’t submitted any leave requests yet.
              </div>
            ) : (
              <div className="space-y-3">
                {leaves.map((lv) => (
                  <div
                    key={lv._id}
                    className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-white transition-colors"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-slate-700">
                          {lv.leaveRef}
                        </span>
                        <Badge variant="primary">{formatRole(lv.leaveType)}</Badge>
                        <span className="text-xs font-semibold text-slate-600">
                          {lv.totalDays} day{lv.totalDays > 1 ? 's' : ''}
                        </span>
                      </div>
                      <Badge status={lv.status}>{lv.status}</Badge>
                    </div>

                    <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                      <span className="flex items-center gap-1 font-semibold text-slate-800">
                        <Clock className="w-3.5 h-3.5 text-sky-600" />
                        {formatDate(lv.startDate)} → {formatDate(lv.endDate)}
                      </span>
                      <span>Dept: {lv.department}</span>
                    </div>

                    <p className="mt-2 text-xs text-slate-700">{lv.reason}</p>

                    {lv.handoverNotes && (
                      <p className="mt-1 text-[11px] text-slate-500">
                        <strong>Handover:</strong> {lv.handoverNotes}
                      </p>
                    )}

                    {lv.adminRemarks && (
                      <p className="mt-2 text-xs text-slate-800 bg-white border border-slate-200 px-3 py-1.5 rounded-lg flex items-center gap-1.5">
                        <ShieldCheck className="w-3.5 h-3.5 text-sky-600 flex-shrink-0" />
                        <span>
                          <strong>Admin Note:</strong> {lv.adminRemarks}
                        </span>
                      </p>
                    )}

                    {lv.status === 'PENDING' && (
                      <div className="mt-3 pt-2.5 border-t border-slate-200/70 flex justify-end">
                        <Button
                          variant="outline"
                          size="sm"
                          icon={XCircle}
                          loading={cancellingId === lv._id}
                          onClick={() => handleCancelLeave(lv._id)}
                          className="text-rose-600 border-rose-200 hover:bg-rose-50 text-xs"
                        >
                          Cancel Request
                        </Button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
};

export default StaffLeavePortal;
