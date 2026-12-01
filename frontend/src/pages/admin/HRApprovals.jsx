import React, { useState, useEffect, useCallback } from 'react';
import {
  Briefcase,
  CalendarOff,
  CheckCircle2,
  XCircle,
  Clock,
  RefreshCw,
  UserCheck,
  Mail,
  Phone,
  Award,
  Copy,
  Check,
  ShieldCheck,
} from 'lucide-react';
import { hrApi } from '../../api/hr.api';
import Card from '../../components/ui/Card';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorState from '../../components/common/ErrorState';
import { formatDate, formatRole } from '../../utils/formatters';

export const HRApprovals = () => {
  const [activeTab, setActiveTab] = useState('careers');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  // Career applications state
  const [applications, setApplications] = useState([]);
  const [careerSummary, setCareerSummary] = useState({
    total: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
  });
  const [careerStatusFilter, setCareerStatusFilter] = useState('ALL');
  const [careerRoleFilter, setCareerRoleFilter] = useState('ALL');

  // Staff leaves state
  const [leaves, setLeaves] = useState([]);
  const [leaveSummary, setLeaveSummary] = useState({
    total: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
  });
  const [leaveStatusFilter, setLeaveStatusFilter] = useState('ALL');

  // Review Modal state (for both Careers and Leaves)
  const [reviewModal, setReviewModal] = useState(null);
  const [adminRemarks, setAdminRemarks] = useState('');
  const [appointmentCharges, setAppointmentCharges] = useState('15');
  const [submittingAction, setSubmittingAction] = useState(false);
  const [actionError, setActionError] = useState('');

  // Provisioned credentials banner after approving an applicant
  const [provisionedBanner, setProvisionedBanner] = useState(null);
  const [copiedPwd, setCopiedPwd] = useState(false);

  const fetchAllHRData = useCallback(async (isManual = false) => {
    if (isManual) setRefreshing(true);
    else setLoading(true);
    setError(null);

    try {
      const [careersRes, leavesRes] = await Promise.allSettled([
        hrApi.getCareerApplications(),
        hrApi.getAllLeaves(),
      ]);

      if (careersRes.status === 'fulfilled') {
        const d = careersRes.value?.data || {};
        setApplications(Array.isArray(d.applications) ? d.applications : []);
        if (d.summary) setCareerSummary(d.summary);
      }

      if (leavesRes.status === 'fulfilled') {
        const d = leavesRes.value?.data || {};
        setLeaves(Array.isArray(d.leaves) ? d.leaves : []);
        if (d.summary) setLeaveSummary(d.summary);
      }

      if (careersRes.status === 'rejected' && leavesRes.status === 'rejected') {
        throw careersRes.reason || leavesRes.reason;
      }
    } catch (err) {
      setError(err?.userMessage || err?.response?.data?.message || 'Failed to load HR & Approvals data');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchAllHRData();
  }, [fetchAllHRData]);

  const openCareerModal = (app, decision) => {
    setActionError('');
    setAdminRemarks('');
    setAppointmentCharges('15');
    setReviewModal({ type: 'career', decision, item: app });
  };

  const openLeaveModal = (leave, decision) => {
    setActionError('');
    setAdminRemarks('');
    setReviewModal({ type: 'leave', decision, item: leave });
  };

  const handleConfirmReview = async (e) => {
    e.preventDefault();
    if (!reviewModal) return;

    setSubmittingAction(true);
    setActionError('');

    try {
      if (reviewModal.type === 'career') {
        if (reviewModal.decision === 'APPROVED') {
          const res = await hrApi.approveCareerApplication(reviewModal.item._id, {
            adminRemarks: adminRemarks.trim(),
            appointmentCharges: Number(appointmentCharges) || 15,
          });
          const creds = res?.data?.provisionedCredentials;
          if (creds) {
            setProvisionedBanner({
              applicantName: reviewModal.item.fullName,
              ...creds,
            });
            setCopiedPwd(false);
          }
        } else {
          await hrApi.rejectCareerApplication(reviewModal.item._id, {
            adminRemarks: adminRemarks.trim(),
          });
        }
      } else {
        await hrApi.reviewLeave(reviewModal.item._id, {
          status: reviewModal.decision,
          adminRemarks: adminRemarks.trim(),
        });
      }

      setReviewModal(null);
      await fetchAllHRData(true);
    } catch (err) {
      setActionError(
        err?.response?.data?.message || err?.userMessage || 'Action failed. Please try again.'
      );
    } finally {
      setSubmittingAction(false);
    }
  };

  const handleCopyPassword = async (pwd) => {
    try {
      await navigator.clipboard.writeText(pwd);
      setCopiedPwd(true);
      setTimeout(() => setCopiedPwd(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  const filteredApplications = applications.filter((app) => {
    const matchStatus =
      careerStatusFilter === 'ALL' || app.status === careerStatusFilter;
    const matchRole = careerRoleFilter === 'ALL' || app.role === careerRoleFilter;
    return matchStatus && matchRole;
  });

  const filteredLeaves = leaves.filter((lv) => {
    return leaveStatusFilter === 'ALL' || lv.status === leaveStatusFilter;
  });

  if (loading) {
    return <LoadingSpinner message="Loading HR Applicants & Leave Approvals..." size="lg" className="min-h-[400px]" />;
  }

  if (error) {
    return <ErrorState message={error} onRetry={() => fetchAllHRData()} className="my-8" />;
  }

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-sky-900 to-teal-900 rounded-2xl p-6 text-white shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-sky-200 text-xs font-semibold mb-2">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Admin HR & Staffing Control</span>
          </div>
          <h1 className="text-2xl font-bold">Staff Applications & Leave Approvals</h1>
          <p className="text-sky-100/90 text-sm mt-1">
            Review career applicants, provision staff accounts upon approval, and manage hospital staff leave requests.
          </p>
        </div>

        <Button
          variant="ghost"
          size="sm"
          icon={RefreshCw}
          loading={refreshing}
          onClick={() => fetchAllHRData(true)}
          className="text-white hover:bg-white/10 self-start md:self-auto"
        >
          Refresh
        </Button>
      </div>

      {/* Provisioned Credentials Alert Banner */}
      {provisionedBanner && (
        <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-emerald-800 font-bold text-sm">
              <UserCheck className="w-5 h-5 text-emerald-600" />
              <span>
                Approved & Provisioned Staff Account for {provisionedBanner.applicantName}
              </span>
            </div>
            <p className="text-xs text-emerald-700">
              Email: <strong className="font-mono">{provisionedBanner.email}</strong> • Assigned Role:{' '}
              <strong>{formatRole(provisionedBanner.role)}</strong>
              {provisionedBanner.temporaryPassword && (
                <>
                  {' '}
                  • Temporary Password:{' '}
                  <code className="px-2 py-0.5 rounded bg-white border border-emerald-200 font-bold text-slate-900">
                    {provisionedBanner.temporaryPassword}
                  </code>
                </>
              )}
              {provisionedBanner.alreadyExisted && ' (Existing account updated to approved role)'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {provisionedBanner.temporaryPassword && (
              <button
                type="button"
                onClick={() => handleCopyPassword(provisionedBanner.temporaryPassword)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors"
              >
                {copiedPwd ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedPwd ? 'Copied!' : 'Copy Password'}
              </button>
            )}
            <button
              type="button"
              onClick={() => setProvisionedBanner(null)}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Tab Switcher */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        <button
          type="button"
          onClick={() => setActiveTab('careers')}
          className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-all ${
            activeTab === 'careers'
              ? 'bg-sky-600 text-white shadow-sm'
              : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          <Briefcase className="w-4 h-4" />
          <span>Applied Candidates</span>
          <span
            className={`px-2 py-0.5 rounded-full text-xs font-bold ${
              activeTab === 'careers' ? 'bg-white/20 text-white' : 'bg-amber-100 text-amber-800'
            }`}
          >
            {careerSummary.pending} pending
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('leaves')}
          className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-all ${
            activeTab === 'leaves'
              ? 'bg-sky-600 text-white shadow-sm'
              : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          <CalendarOff className="w-4 h-4" />
          <span>Staff Leave Requests</span>
          <span
            className={`px-2 py-0.5 rounded-full text-xs font-bold ${
              activeTab === 'leaves' ? 'bg-white/20 text-white' : 'bg-amber-100 text-amber-800'
            }`}
          >
            {leaveSummary.pending} pending
          </span>
        </button>
      </div>

      {/* =====================================================================
          TAB 1: APPLIED CANDIDATES (CAREERS)
      ===================================================================== */}
      {activeTab === 'careers' && (
        <div className="space-y-5">
          {/* Summary Stats */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="border-l-4 border-l-sky-500">
              <p className="text-xs font-semibold uppercase text-slate-500">Total Applied</p>
              <h3 className="text-2xl font-bold text-slate-900 mt-1">{careerSummary.total}</h3>
            </Card>
            <Card className="border-l-4 border-l-amber-500">
              <p className="text-xs font-semibold uppercase text-slate-500">Pending Approval</p>
              <h3 className="text-2xl font-bold text-amber-600 mt-1">{careerSummary.pending}</h3>
            </Card>
            <Card className="border-l-4 border-l-emerald-500">
              <p className="text-xs font-semibold uppercase text-slate-500">Approved Staff</p>
              <h3 className="text-2xl font-bold text-emerald-600 mt-1">{careerSummary.approved}</h3>
            </Card>
            <Card className="border-l-4 border-l-rose-500">
              <p className="text-xs font-semibold uppercase text-slate-500">Rejected</p>
              <h3 className="text-2xl font-bold text-rose-600 mt-1">{careerSummary.rejected}</h3>
            </Card>
          </div>

          {/* Filters */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {['ALL', 'SUBMITTED', 'APPROVED', 'REJECTED'].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setCareerStatusFilter(st)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                    careerStatusFilter === st
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {st === 'ALL' ? 'All Statuses' : formatRole(st)}
                </button>
              ))}
            </div>

            <select
              value={careerRoleFilter}
              onChange={(e) => setCareerRoleFilter(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700"
            >
              <option value="ALL">All Roles</option>
              <option value="DOCTOR">Doctor</option>
              <option value="NURSE">Nurse</option>
              <option value="RECEPTIONIST">Receptionist</option>
              <option value="PHARMACIST">Pharmacist</option>
              <option value="LAB_TECHNICIAN">Lab Technician</option>
              <option value="OTHER">Other Roles</option>
            </select>
          </div>

          {/* Applicants List */}
          {filteredApplications.length === 0 ? (
            <Card>
              <div className="py-12 text-center text-slate-500 text-sm">
                No career applications found matching the selected filters.
              </div>
            </Card>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {filteredApplications.map((app) => (
                <Card key={app._id} className="hover:shadow-md transition-shadow">
                  <div className="flex flex-col justify-between h-full space-y-4">
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="text-base font-bold text-slate-900">{app.fullName}</h3>
                            <Badge variant="primary">
                              {app.role === 'OTHER' && app.otherRoleTitle
                                ? app.otherRoleTitle
                                : formatRole(app.role)}
                            </Badge>
                          </div>
                          <p className="text-xs text-slate-500 mt-0.5 font-mono">
                            Ref: {app.applicationRef} • Applied {formatDate(app.createdAt)}
                          </p>
                        </div>
                        <Badge status={app.status}>{app.status}</Badge>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mt-4 text-xs text-slate-600 bg-slate-50 p-3 rounded-xl border border-slate-100">
                        <div className="flex items-center gap-1.5 truncate">
                          <Mail className="w-3.5 h-3.5 text-sky-600 flex-shrink-0" />
                          <span className="truncate">{app.email}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Phone className="w-3.5 h-3.5 text-teal-600 flex-shrink-0" />
                          <span>{app.phone}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Award className="w-3.5 h-3.5 text-indigo-600 flex-shrink-0" />
                          <span>
                            {app.qualification} ({app.experienceYears || 0} yrs)
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-amber-600 flex-shrink-0" />
                          <span>
                            {app.department} • {formatRole(app.availability)}
                          </span>
                        </div>
                      </div>

                      {app.licenseNumber && (
                        <p className="text-xs text-slate-600 mt-2.5">
                          <strong className="text-slate-800">License / Reg No:</strong>{' '}
                          <span className="font-mono">{app.licenseNumber}</span>
                        </p>
                      )}

                      {app.coverNote && (
                        <p className="text-xs text-slate-600 mt-2 italic line-clamp-2">
                          "{app.coverNote}"
                        </p>
                      )}

                      {app.adminRemarks && (
                        <p className="text-xs text-slate-700 mt-2 bg-slate-100 px-3 py-1.5 rounded-lg">
                          <strong>Admin Note:</strong> {app.adminRemarks}
                        </p>
                      )}
                    </div>

                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                      {app.status === 'APPROVED' ? (
                        <span className="text-xs font-semibold text-emerald-700 flex items-center gap-1.5">
                          <CheckCircle2 className="w-4 h-4" />
                          Account provisioned ({formatRole(app.provisionedRole || app.role)})
                          {app.reviewedByName ? ` by ${app.reviewedByName}` : ''}
                        </span>
                      ) : app.status === 'REJECTED' ? (
                        <span className="text-xs font-semibold text-rose-600 flex items-center gap-1.5">
                          <XCircle className="w-4 h-4" />
                          Rejected{app.reviewedByName ? ` by ${app.reviewedByName}` : ''}
                        </span>
                      ) : (
                        <div className="flex items-center gap-2 w-full justify-end">
                          <Button
                            variant="outline"
                            size="sm"
                            icon={XCircle}
                            onClick={() => openCareerModal(app, 'REJECTED')}
                            className="text-rose-600 border-rose-200 hover:bg-rose-50"
                          >
                            Reject
                          </Button>
                          <Button
                            variant="primary"
                            size="sm"
                            icon={CheckCircle2}
                            onClick={() => openCareerModal(app, 'APPROVED')}
                            className="bg-emerald-600 hover:bg-emerald-700"
                          >
                            Approve & Create Account
                          </Button>
                        </div>
                      )}
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* =====================================================================
          TAB 2: STAFF LEAVE REQUESTS
      ===================================================================== */}
      {activeTab === 'leaves' && (
        <div className="space-y-5">
          {/* Summary Stats */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="border-l-4 border-l-sky-500">
              <p className="text-xs font-semibold uppercase text-slate-500">Total Requests</p>
              <h3 className="text-2xl font-bold text-slate-900 mt-1">{leaveSummary.total}</h3>
            </Card>
            <Card className="border-l-4 border-l-amber-500">
              <p className="text-xs font-semibold uppercase text-slate-500">Pending Review</p>
              <h3 className="text-2xl font-bold text-amber-600 mt-1">{leaveSummary.pending}</h3>
            </Card>
            <Card className="border-l-4 border-l-emerald-500">
              <p className="text-xs font-semibold uppercase text-slate-500">Approved</p>
              <h3 className="text-2xl font-bold text-emerald-600 mt-1">{leaveSummary.approved}</h3>
            </Card>
            <Card className="border-l-4 border-l-rose-500">
              <p className="text-xs font-semibold uppercase text-slate-500">Rejected</p>
              <h3 className="text-2xl font-bold text-rose-600 mt-1">{leaveSummary.rejected}</h3>
            </Card>
          </div>

          {/* Filter Pills */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap gap-2">
            {['ALL', 'PENDING', 'APPROVED', 'REJECTED', 'CANCELLED'].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setLeaveStatusFilter(st)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                  leaveStatusFilter === st
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {st === 'ALL' ? 'All Leaves' : formatRole(st)}
              </button>
            ))}
          </div>

          {filteredLeaves.length === 0 ? (
            <Card>
              <div className="py-12 text-center text-slate-500 text-sm">
                No staff leave requests found.
              </div>
            </Card>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {filteredLeaves.map((lv) => (
                <Card key={lv._id}>
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-base font-bold text-slate-900">{lv.staffName}</h3>
                          <Badge variant="primary">{formatRole(lv.staffRole)}</Badge>
                          <Badge variant="secondary">{formatRole(lv.leaveType)}</Badge>
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5 font-mono">
                          {lv.leaveRef} • {lv.staffEmail}
                        </p>
                      </div>
                      <Badge status={lv.status}>{lv.status}</Badge>
                    </div>

                    <div className="bg-slate-50 rounded-xl p-3 border border-slate-100 text-xs space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500">Dates & Duration:</span>
                        <span className="font-bold text-slate-900">
                          {formatDate(lv.startDate)} → {formatDate(lv.endDate)} ({lv.totalDays} day
                          {lv.totalDays > 1 ? 's' : ''})
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500">Department:</span>
                        <span className="font-semibold text-slate-800">{lv.department}</span>
                      </div>
                      <div>
                        <span className="text-slate-500">Reason: </span>
                        <span className="text-slate-800">{lv.reason}</span>
                      </div>
                      {lv.handoverNotes && (
                        <div>
                          <span className="text-slate-500">Handover: </span>
                          <span className="text-slate-700">{lv.handoverNotes}</span>
                        </div>
                      )}
                    </div>

                    {lv.adminRemarks && (
                      <p className="text-xs text-slate-700 bg-slate-100 px-3 py-1.5 rounded-lg">
                        <strong>Admin Remarks:</strong> {lv.adminRemarks}
                      </p>
                    )}

                    {lv.status === 'PENDING' && (
                      <div className="pt-2 border-t border-slate-100 flex justify-end gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          icon={XCircle}
                          onClick={() => openLeaveModal(lv, 'REJECTED')}
                          className="text-rose-600 border-rose-200 hover:bg-rose-50"
                        >
                          Reject
                        </Button>
                        <Button
                          variant="primary"
                          size="sm"
                          icon={CheckCircle2}
                          onClick={() => openLeaveModal(lv, 'APPROVED')}
                          className="bg-emerald-600 hover:bg-emerald-700"
                        >
                          Approve Leave
                        </Button>
                      </div>
                    )}
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* =====================================================================
          APPROVE / REJECT MODAL
      ===================================================================== */}
      <Modal
        isOpen={Boolean(reviewModal)}
        onClose={() => !submittingAction && setReviewModal(null)}
        title={
          reviewModal
            ? `${reviewModal.decision === 'APPROVED' ? 'Approve' : 'Reject'} ${
                reviewModal.type === 'career' ? 'Applicant' : 'Leave Request'
              }`
            : ''
        }
        maxWidth="max-w-lg"
      >
        {reviewModal && (
          <form onSubmit={handleConfirmReview} className="space-y-4">
            {actionError && (
              <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                {actionError}
              </div>
            )}

            <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 text-xs space-y-1">
              {reviewModal.type === 'career' ? (
                <>
                  <p className="font-bold text-slate-900 text-sm">{reviewModal.item.fullName}</p>
                  <p className="text-slate-600">
                    Role: <strong>{formatRole(reviewModal.item.role)}</strong> •{' '}
                    {reviewModal.item.email}
                  </p>
                  {reviewModal.decision === 'APPROVED' && (
                    <p className="text-emerald-700 font-medium pt-1">
                      Approving will automatically create a verified staff login account
                      {reviewModal.item.role === 'DOCTOR'
                        ? ' and Doctor Directory profile.'
                        : '.'}
                    </p>
                  )}
                </>
              ) : (
                <>
                  <p className="font-bold text-slate-900 text-sm">{reviewModal.item.staffName}</p>
                  <p className="text-slate-600">
                    {formatRole(reviewModal.item.leaveType)} • {reviewModal.item.totalDays} day(s)
                    ({formatDate(reviewModal.item.startDate)} → {formatDate(reviewModal.item.endDate)})
                  </p>
                </>
              )}
            </div>

            {reviewModal.type === 'career' &&
              reviewModal.decision === 'APPROVED' &&
              reviewModal.item.role === 'DOCTOR' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Consultation Fee ($5 - $30)
                  </label>
                  <input
                    type="number"
                    min="5"
                    max="30"
                    value={appointmentCharges}
                    onChange={(e) => setAppointmentCharges(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
              )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Admin Remarks (Optional)
              </label>
              <textarea
                rows={3}
                value={adminRemarks}
                onChange={(e) => setAdminRemarks(e.target.value)}
                placeholder={
                  reviewModal.decision === 'APPROVED'
                    ? 'Welcome note, shift instructions, or coverage details...'
                    : 'Reason for rejection...'
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 resize-none"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={submittingAction}
                onClick={() => setReviewModal(null)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                size="sm"
                loading={submittingAction}
                className={
                  reviewModal.decision === 'APPROVED'
                    ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                    : 'bg-rose-600 hover:bg-rose-700 text-white'
                }
              >
                Confirm {reviewModal.decision === 'APPROVED' ? 'Approval' : 'Rejection'}
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};

export default HRApprovals;
