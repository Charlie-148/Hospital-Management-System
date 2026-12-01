import React, { useState, useEffect, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { appointmentsApi } from '../../api/appointments.api';
import { doctorsApi } from '../../api/doctors.api';
import { patientsApi } from '../../api/patients.api';
import { AppointmentCalendar, formatLocalDateKey } from '../../components/common/AppointmentCalendar';
import Card from '../../components/ui/Card';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Pagination from '../../components/common/Pagination';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorState from '../../components/common/ErrorState';
import EmptyState from '../../components/common/EmptyState';
import {
  Calendar,
  Plus,
  Eye,
  CheckCircle,
  XCircle,
  Clock,
  Trash2,
  AlertCircle,
  Stethoscope,
  RefreshCw,
  CheckCircle2,
  Sunrise,
  Sun,
  Sunset,
  ArrowRight,
  User,
  Search,
  Filter,
  Check,
} from 'lucide-react';
import { formatDateTime, formatDate } from '../../utils/formatters';

export const AppointmentsList = () => {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const role = user?.role?.toUpperCase();
  const canBook = role === 'ADMIN' || role === 'RECEPTIONIST' || role === 'PATIENT';
  const canDelete = role === 'ADMIN';
  const canComplete = role === 'ADMIN' || role === 'DOCTOR' || role === 'RECEPTIONIST';

  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  // Filters
  const [statusFilter, setStatusFilter] = useState(searchParams.get('status') || '');
  const patientIdQuery = searchParams.get('patientId') || '';
  const doctorIdQuery = searchParams.get('doctorId') || '';

  // Booking Modal State
  const [isModalOpen, setIsModalOpen] = useState(Boolean(doctorIdQuery));
  const [selectedDoctorObj, setSelectedDoctorObj] = useState(null);
  const [selectedDate, setSelectedDate] = useState(() => formatLocalDateKey(new Date()));
  const [slots, setSlots] = useState([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [formData, setFormData] = useState({
    patientId: patientIdQuery || (role === 'PATIENT' ? (user?.id || user?._id) : ''),
    doctorId: doctorIdQuery || '',
    scheduledAt: '',
    reason: '',
    notes: '',
  });

  // Doctor & Patient Directory for booking modal
  const [doctorsList, setDoctorsList] = useState([]);
  const [doctorsLoading, setDoctorsLoading] = useState(false);
  const [doctorDeptFilter, setDoctorDeptFilter] = useState('');
  const [doctorSearch, setDoctorSearch] = useState('');

  const [patientsList, setPatientsList] = useState([]);
  const [patientsLoading, setPatientsLoading] = useState(false);

  const fetchAppointments = async (currentPage = 1) => {
    setLoading(true);
    setError(null);
    try {
      const params = { page: currentPage, limit: 10 };
      if (statusFilter) params.status = statusFilter;
      if (patientIdQuery) params.patientId = patientIdQuery;
      if (doctorIdQuery) params.doctorId = doctorIdQuery;

      const response = await appointmentsApi.getAppointments(params);
      const items = Array.isArray(response.data) ? response.data : [];
      const total = response.total ?? response.pagination?.total ?? items.length;
      const pages = response.totalPages ?? response.pagination?.pages ?? 1;

      setAppointments(items);
      setPage(response.page || currentPage);
      setTotalPages(pages);
      setTotalItems(total);
    } catch (err) {
      setError(err.userMessage || 'Failed to load appointments');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAppointments(page);
  }, [page, statusFilter, patientIdQuery, doctorIdQuery]);

  // Load doctors & patients list when booking modal opens
  useEffect(() => {
    if (isModalOpen) {
      if (doctorsList.length === 0) {
        setDoctorsLoading(true);
        doctorsApi.getDoctors({ limit: 200 })
          .then((res) => {
            const list = Array.isArray(res?.data) ? res.data : (res?.doctors || (Array.isArray(res) ? res : []));
            setDoctorsList(list);
          })
          .catch((err) => console.warn('Could not load doctors list:', err))
          .finally(() => setDoctorsLoading(false));
      }

      if (role !== 'PATIENT' && patientsList.length === 0) {
        setPatientsLoading(true);
        patientsApi.getPatients({ limit: 200 })
          .then((res) => {
            const list = Array.isArray(res?.data) ? res.data : (res?.patients || (Array.isArray(res) ? res : []));
            setPatientsList(list);
          })
          .catch((err) => console.warn('Could not load patients list:', err))
          .finally(() => setPatientsLoading(false));
      }
    }
  }, [isModalOpen, doctorsList.length, patientsList.length, role]);

  // Extract distinct departments from loaded doctors
  const doctorDepartments = useMemo(() => {
    const set = new Set();
    doctorsList.forEach((d) => {
      if (d.department) set.add(d.department);
      else if (d.specialization) set.add(d.specialization);
    });
    return Array.from(set).sort();
  }, [doctorsList]);

  // Filtered doctors based on search & department
  const filteredDoctors = useMemo(() => {
    const list = doctorsList.filter((d) => {
      const name = `Dr. ${d.firstName || ''} ${d.lastName || ''}`.toLowerCase();
      const spec = (d.specialization || '').toLowerCase();
      const dept = (d.department || '').toLowerCase();
      const q = doctorSearch.toLowerCase().trim();

      const matchesDept = !doctorDeptFilter || dept === doctorDeptFilter.toLowerCase() || spec === doctorDeptFilter.toLowerCase();
      const matchesSearch = !q || name.includes(q) || spec.includes(q) || dept.includes(q);

      return matchesDept && matchesSearch;
    });

    // Prioritize Dr. Ethan Hawthorne at the top of doctor dropdown
    return list.sort((a, b) => {
      const aIsEthan = String(a._id) === '6aec37d22a60baa12b5b24b0' || (a.firstName === 'Ethan' && a.lastName === 'Hawthorne');
      const bIsEthan = String(b._id) === '6aec37d22a60baa12b5b24b0' || (b.firstName === 'Ethan' && b.lastName === 'Hawthorne');
      if (aIsEthan && !bIsEthan) return -1;
      if (!aIsEthan && bIsEthan) return 1;
      return 0;
    });
  }, [doctorsList, doctorDeptFilter, doctorSearch]);

  // If doctorIdQuery is provided, fetch doctor details and open booking modal
  useEffect(() => {
    if (doctorIdQuery) {
      doctorsApi.getDoctorById(doctorIdQuery)
        .then((res) => {
          const doc = res.data || res;
          setSelectedDoctorObj(doc);
          setFormData((prev) => ({ ...prev, doctorId: doctorIdQuery }));
          setIsModalOpen(true);
        })
        .catch((err) => console.warn('Could not prefetch doctor details:', err));
    }
  }, [doctorIdQuery]);

  // For patients, resolve actual patient profile ID
  useEffect(() => {
    if (role === 'PATIENT' && user) {
      const authUserId = user?.id || user?._id;
      patientsApi.getPatientByUserId(authUserId)
        .then((res) => {
          const profile = res?.data || res;
          if (profile?._id) {
            setFormData((prev) => ({ ...prev, patientId: profile._id }));
          }
        })
        .catch(() => {});
    }
  }, [role, user]);

  // Fetch real availability slots when doctorId and date are set
  const loadSlots = async (docId, date) => {
    if (!docId) return;
    setSlotsLoading(true);
    try {
      const res = await appointmentsApi.getDoctorAvailability(docId, date);
      const data = res?.data || res || {};
      const slotList = Array.isArray(data.slots) ? data.slots : [];
      setSlots(slotList);
    } catch (err) {
      console.warn('Could not load slots:', err);
    } finally {
      setSlotsLoading(false);
    }
  };

  useEffect(() => {
    if (formData.doctorId && isModalOpen) {
      loadSlots(formData.doctorId, selectedDate);
    }
  }, [formData.doctorId, selectedDate, isModalOpen]);

  // Categorize 15-minute slots by period (Morning, Afternoon, Evening)
  const groupedSlots = useMemo(() => {
    const morning = [];
    const afternoon = [];
    const evening = [];

    slots.forEach((s) => {
      if (s.period === 'Morning' || s.time.includes('AM')) {
        morning.push(s);
      } else if (s.period === 'Evening' || (s.time.includes('PM') && parseInt(s.time, 10) >= 4 && parseInt(s.time, 10) !== 12)) {
        evening.push(s);
      } else {
        afternoon.push(s);
      }
    });

    return { morning, afternoon, evening };
  }, [slots]);

  const availableSlotsCount = useMemo(() => {
    return slots.filter((s) => s.available).length;
  }, [slots]);

  const isToday = useMemo(() => {
    return selectedDate === formatLocalDateKey(new Date());
  }, [selectedDate]);

  const allTodaySlotsPassed = useMemo(() => {
    if (!isToday || slotsLoading || slots.length === 0) return false;
    return slots.every((s) => !s.available && s.reason === 'Past');
  }, [isToday, slotsLoading, slots]);

  const handleSelectTomorrow = () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowKey = formatLocalDateKey(tomorrow);
    setSelectedDate(tomorrowKey);
    setSelectedSlot(null);
  };

  const handleStatusChange = async (id, newStatus) => {
    try {
      await appointmentsApi.updateAppointment(id, { status: newStatus });
      fetchAppointments(page);
    } catch (err) {
      alert(err.userMessage || `Failed to set status to ${newStatus}`);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this appointment?')) return;
    try {
      await appointmentsApi.deleteAppointment(id);
      fetchAppointments(page);
    } catch (err) {
      alert(err.userMessage || 'Failed to delete appointment');
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleBookAppointment = async (e) => {
    e.preventDefault();
    setFormError('');
    setSubmitting(true);

    try {
      const scheduledTime = selectedSlot ? selectedSlot.scheduledAt : formData.scheduledAt;
      if (!scheduledTime) {
        throw new Error('Please select an appointment time slot.');
      }

      const docName = selectedDoctorObj ? `Dr. ${selectedDoctorObj.firstName || ''} ${selectedDoctorObj.lastName || ''}`.trim() : '';
      const docSpec = selectedDoctorObj?.specialization || '';
      const docDept = selectedDoctorObj?.department || '';

      const patientEmail = role === 'PATIENT' ? (user?.email || '') : '';
      const patientPhone = role === 'PATIENT' ? (user?.phone || '') : '';
      const patientName = role === 'PATIENT' ? `${user?.firstName || ''} ${user?.lastName || ''}`.trim() : '';

      const payload = {
        patientId: (formData.patientId || user?.id || user?._id || '').trim(),
        doctorId: formData.doctorId.trim(),
        scheduledAt: new Date(scheduledTime).toISOString(),
        reason: formData.reason.trim() || 'General Consultation',
        notes: formData.notes.trim(),
        appointmentCharges: Math.min(30, Math.max(5, Number(selectedDoctorObj?.appointmentCharges ?? 15))),
        patientEmail,
        patientPhone,
        patientName,
        doctorName: docName,
        doctorSpecialization: docSpec,
        doctorDepartment: docDept,
      };

      await appointmentsApi.createAppointment(payload);
      setIsModalOpen(false);
      setSelectedSlot(null);
      setFormData({
        patientId: patientIdQuery || (role === 'PATIENT' ? (user?.id || user?._id) : ''),
        doctorId: doctorIdQuery || '',
        scheduledAt: '',
        reason: '',
        notes: '',
      });
      fetchAppointments(1);
    } catch (err) {
      const status = err.response?.status;
      if (status === 409) {
        setFormError('This slot is no longer available. Please select another time.');
        loadSlots(formData.doctorId, selectedDate);
      } else {
        setFormError(err.userMessage || err.message || 'Failed to book appointment');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Appointments Schedule</h1>
          <p className="text-sm text-slate-500">Manage hospital appointments, doctor bookings and statuses</p>
        </div>
        {canBook && (
          <Button variant="primary" onClick={() => setIsModalOpen(true)} icon={Plus}>
            Book Appointment
          </Button>
        )}
      </div>

      {/* Filter Bar */}
      <Card bodyClassName="p-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center space-x-2">
            <label className="text-xs font-medium text-slate-700">Filter Status:</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="text-xs px-3 py-1.5 border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
            >
              <option value="">All Statuses</option>
              <option value="SCHEDULED">Scheduled</option>
              <option value="COMPLETED">Completed</option>
              <option value="CANCELLED">Cancelled</option>
              <option value="EXPIRED">Expired</option>
              <option value="NO_SHOW">No Show</option>
            </select>
          </div>

          {(patientIdQuery || doctorIdQuery) && (
            <div className="text-xs text-sky-700 bg-sky-50 px-2.5 py-1 rounded border border-sky-200">
              Filtered for specific ID ({patientIdQuery || doctorIdQuery})
            </div>
          )}
        </div>
      </Card>

      {/* Content */}
      {loading ? (
        <LoadingSpinner message="Fetching appointments..." size="lg" className="min-h-[300px]" />
      ) : error ? (
        <ErrorState message={error} onRetry={() => fetchAppointments(page)} />
      ) : appointments.length === 0 ? (
        <EmptyState
          title="No appointments found"
          message="There are no appointments matching your query."
          icon={Calendar}
          actionLabel={canBook ? 'Book Appointment' : undefined}
          onAction={canBook ? () => setIsModalOpen(true) : undefined}
        />
      ) : (
        <Card className="overflow-hidden p-0" bodyClassName="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200 uppercase tracking-wider text-[11px]">
                <tr>
                  <th className="py-3 px-4">Date & Time</th>
                  <th className="py-3 px-4">Patient ID</th>
                  <th className="py-3 px-4">Doctor ID</th>
                  <th className="py-3 px-4">Reason / Notes</th>
                  <th className="py-3 px-4">Charges</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {appointments.map((apt) => (
                  <tr key={apt._id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-3 px-4 font-semibold text-slate-800 whitespace-nowrap">
                      {formatDateTime(apt.scheduledAt)}
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-600 truncate max-w-[120px]">
                      {apt.patientId}
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-600 truncate max-w-[120px]">
                      {apt.doctorId}
                    </td>
                    <td className="py-3 px-4 text-slate-700 max-w-xs truncate">
                      <div className="font-medium text-slate-800">{apt.reason || 'General Consultation'}</div>
                      {apt.notes && <div className="text-slate-500 text-[11px] truncate">{apt.notes}</div>}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                        ${Number(apt.appointmentCharges ?? 15).toFixed(2)}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <Badge status={apt.status} />
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap space-x-1">
                      {apt.status === 'SCHEDULED' && (
                        <>
                          {canComplete && (
                            <Button
                              variant="outline"
                              size="sm"
                              title="Mark Completed"
                              className="text-emerald-700 hover:bg-emerald-50 border-emerald-300"
                              onClick={() => handleStatusChange(apt._id, 'COMPLETED')}
                            >
                              Complete
                            </Button>
                          )}
                          <Button
                            variant="outline"
                            size="sm"
                            title="Cancel Appointment"
                            className="text-rose-700 hover:bg-rose-50 border-rose-300"
                            onClick={() => handleStatusChange(apt._id, 'CANCELLED')}
                          >
                            Cancel
                          </Button>
                        </>
                      )}
                      <Link to={`/appointments/${apt._id}`}>
                        <Button variant="secondary" size="sm" icon={Eye}>
                          View
                        </Button>
                      </Link>
                      {canDelete && (
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => handleDelete(apt._id)}
                          icon={Trash2}
                        />
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <Pagination
            page={page}
            totalPages={totalPages}
            totalItems={totalItems}
            onPageChange={(p) => setPage(p)}
          />
        </Card>
      )}

      {/* Book Appointment Modal with Doctor Selector and 15-Minute Slots */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Schedule New Appointment"
        maxWidth="max-w-2xl"
      >
        {formError && (
          <div className="mb-4 p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg text-xs flex items-center">
            <AlertCircle className="w-4 h-4 mr-2 flex-shrink-0" />
            <span>{formError}</span>
          </div>
        )}

        <form onSubmit={handleBookAppointment} className="space-y-4">
          {/* 1. Doctor / Specialist Selector */}
          {selectedDoctorObj ? (
            <div className="p-3.5 bg-sky-50 border border-sky-200 rounded-xl flex items-start justify-between">
              <div className="flex items-start space-x-3">
                <div className="w-10 h-10 rounded-xl bg-sky-600 text-white flex items-center justify-center font-bold text-sm shadow-xs flex-shrink-0">
                  <Stethoscope className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-sky-700">Selected Specialist</span>
                  <h4 className="font-bold text-slate-900 text-sm">
                    Dr. {selectedDoctorObj.firstName} {selectedDoctorObj.lastName}
                  </h4>
                  <p className="text-xs text-sky-800 font-semibold">
                    {selectedDoctorObj.specialization} • {selectedDoctorObj.department} Department
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {selectedDoctorObj.experience} years experience • {selectedDoctorObj.qualification}
                  </p>
                  <div className="flex items-center space-x-2 mt-1">
                    <span className="text-[11px] font-bold text-emerald-800 bg-emerald-100/90 px-2 py-0.5 rounded border border-emerald-300">
                      Appointment Charges: ${Number(selectedDoctorObj.appointmentCharges ?? 15).toFixed(2)}
                    </span>
                    <span className="text-[10px] text-slate-500 font-medium">(Affordable Fee • $5.00 - $30.00)</span>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedDoctorObj(null);
                  setFormData((prev) => ({ ...prev, doctorId: '' }));
                  setSlots([]);
                  setSelectedSlot(null);
                }}
                className="text-xs text-sky-700 font-bold hover:underline bg-white px-2.5 py-1 rounded-lg border border-sky-200 transition-colors shadow-2xs"
              >
                Change Doctor
              </button>
            </div>
          ) : (
            <div className="space-y-2.5 bg-slate-50/70 p-3.5 rounded-xl border border-slate-200">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-bold text-slate-800 uppercase tracking-wide flex items-center">
                  <Stethoscope className="w-4 h-4 mr-1.5 text-sky-600" />
                  1. Select Doctor / Specialist <span className="text-rose-500 ml-0.5">*</span>
                </label>
                <span className="text-[11px] text-slate-500 font-medium">
                  {filteredDoctors.length} available
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1 flex items-center">
                    <Filter className="w-3 h-3 mr-1 text-slate-400" /> Filter Department
                  </label>
                  <select
                    value={doctorDeptFilter}
                    onChange={(e) => setDoctorDeptFilter(e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500 font-medium"
                  >
                    <option value="">All Departments ({doctorDepartments.length})</option>
                    {doctorDepartments.map((dept) => (
                      <option key={dept} value={dept}>{dept}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1 flex items-center">
                    <Search className="w-3 h-3 mr-1 text-slate-400" /> Search by Name
                  </label>
                  <input
                    type="text"
                    value={doctorSearch}
                    onChange={(e) => setDoctorSearch(e.target.value)}
                    placeholder="Doctor name or specialty..."
                    className="w-full text-xs px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Choose Doctor:
                </label>
                {doctorsLoading ? (
                  <div className="p-3 text-xs text-slate-500 bg-white border rounded-lg flex items-center space-x-2">
                    <LoadingSpinner size="sm" />
                    <span>Loading verified hospital doctors...</span>
                  </div>
                ) : (
                  <select
                    value={formData.doctorId}
                    onChange={(e) => {
                      const id = e.target.value;
                      const doc = doctorsList.find((d) => String(d._id) === String(id));
                      setFormData((prev) => ({ ...prev, doctorId: id }));
                      setSelectedDoctorObj(doc || null);
                      setSelectedSlot(null);
                    }}
                    className="w-full text-xs font-semibold px-3 py-2.5 rounded-lg border border-slate-300 bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  >
                    <option value="">-- Click to Select a Doctor ({filteredDoctors.length} available) --</option>
                    {filteredDoctors.map((doc) => (
                      <option key={doc._id} value={doc._id}>
                        Dr. {doc.firstName} {doc.lastName} — {doc.specialization} (${Number(doc.appointmentCharges ?? 15).toFixed(2)})
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </div>
          )}

          {/* Patient Selection for Staff */}
          {role !== 'PATIENT' && (
            <div>
              <label className="block text-xs font-bold text-slate-800 uppercase tracking-wide mb-1 flex items-center">
                <User className="w-3.5 h-3.5 mr-1 text-sky-600" /> Patient <span className="text-rose-500 ml-0.5">*</span>
              </label>
              {patientsList.length > 0 ? (
                <select
                  value={formData.patientId}
                  onChange={(e) => setFormData((prev) => ({ ...prev, patientId: e.target.value }))}
                  className="w-full text-xs font-semibold px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
                >
                  <option value="">-- Choose Patient ({patientsList.length} registered) --</option>
                  {patientsList.map((p) => (
                    <option key={p._id} value={p._id}>
                      {p.firstName} {p.lastName} — {p.gender}, DOB: {formatDate(p.dateOfBirth)} (ID: {p._id.slice(-6)})
                    </option>
                  ))}
                </select>
              ) : (
                <Input
                  label="Patient ID"
                  name="patientId"
                  required
                  placeholder="Patient MongoDB ID"
                  value={formData.patientId}
                  onChange={handleInputChange}
                />
              )}
            </div>
          )}

          {/* 2. Interactive Calendar */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-bold text-slate-800 uppercase tracking-wide flex items-center">
                <Calendar className="w-4 h-4 mr-1.5 text-sky-600" />
                2. Select Consultation Date
              </label>
              {formData.doctorId && (
                <button
                  type="button"
                  onClick={() => loadSlots(formData.doctorId, selectedDate)}
                  className="text-[11px] text-sky-600 hover:underline flex items-center font-medium"
                >
                  <RefreshCw className="w-3 h-3 mr-1" /> Refresh
                </button>
              )}
            </div>
            <AppointmentCalendar
              selectedDate={selectedDate}
              onSelectDate={(newDate) => {
                setSelectedDate(newDate);
                setSelectedSlot(null);
              }}
              availableCount={formData.doctorId ? availableSlotsCount : undefined}
              isLoadingSlots={slotsLoading}
            />
          </div>

          {/* If all slots for today have ended */}
          {allTodaySlotsPassed && (
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl flex items-start space-x-2.5 text-xs text-amber-900">
              <Clock className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="font-semibold">All consultation slots for today have ended.</p>
                <p className="text-amber-800 text-[11px] mt-0.5">
                  You can view tomorrow's available 15-minute slots or pick another date from the calendar.
                </p>
                <button
                  type="button"
                  onClick={handleSelectTomorrow}
                  className="mt-2 inline-flex items-center px-3 py-1 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-bold shadow-2xs transition-colors"
                >
                  View Tomorrow's Slots <ArrowRight className="w-3 h-3 ml-1" />
                </button>
              </div>
            </div>
          )}

          {/* 3. 15-Minute Available Slots */}
          {!formData.doctorId ? (
            <div className="p-4 bg-sky-50/60 border border-sky-100 rounded-xl text-center text-xs text-sky-800">
              <Stethoscope className="w-6 h-6 mx-auto mb-1 text-sky-600" />
              <p className="font-bold">Please select a doctor above</p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Available 15-minute consultation slots will automatically appear once a specialist is selected.
              </p>
            </div>
          ) : (
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-bold text-slate-800 uppercase tracking-wide flex items-center">
                  <Clock className="w-4 h-4 mr-1.5 text-sky-600" />
                  3. Available 15-Minute Slots
                </label>
                <span className="text-[11px] font-semibold text-slate-500">
                  {availableSlotsCount} of {slots.length} slots open
                </span>
              </div>

              {slotsLoading ? (
                <div className="py-6 flex flex-col items-center justify-center space-y-1.5 text-xs text-slate-500 bg-white rounded-xl border border-slate-200">
                  <LoadingSpinner size="sm" />
                  <span className="font-medium">Loading 15-minute consultation slots...</span>
                </div>
              ) : slots.length === 0 ? (
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-500 text-center">
                  No slots scheduled on this date. Please pick another date.
                </div>
              ) : (
                <div className="space-y-3 bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs max-h-[260px] overflow-y-auto">
                  {/* Morning Slots (09:00 AM - 12:00 PM) */}
                  {groupedSlots.morning.length > 0 && (
                    <div>
                      <div className="flex items-center space-x-1.5 text-[11px] font-bold text-slate-600 mb-1.5 uppercase tracking-wider">
                        <Sunrise className="w-3.5 h-3.5 text-amber-500" />
                        <span>Morning (09:00 AM – 12:00 PM)</span>
                      </div>
                      <div className="grid grid-cols-4 gap-1.5">
                        {groupedSlots.morning.map((slot) => {
                          const isSelected = selectedSlot?.time === slot.time;
                          return (
                            <button
                              key={slot.time}
                              type="button"
                              disabled={!slot.available}
                              onClick={() => setSelectedSlot(slot)}
                              className={`py-1.5 px-1 text-xs font-bold rounded-lg border transition-all flex items-center justify-center gap-1 ${
                                isSelected
                                  ? 'bg-sky-600 text-white border-sky-600 shadow-xs ring-2 ring-sky-300'
                                  : slot.available
                                  ? 'bg-slate-50 hover:bg-sky-50 text-slate-800 border-slate-200 hover:border-sky-400'
                                  : 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed line-through opacity-60'
                              }`}
                            >
                              {isSelected && <Check className="w-3 h-3 text-white" />}
                              <span>{slot.time}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Afternoon Slots (02:00 PM - 04:00 PM) */}
                  {groupedSlots.afternoon.length > 0 && (
                    <div className="pt-2 border-t border-slate-100">
                      <div className="flex items-center space-x-1.5 text-[11px] font-bold text-slate-600 mb-1.5 uppercase tracking-wider">
                        <Sun className="w-3.5 h-3.5 text-amber-600" />
                        <span>Afternoon (02:00 PM – 04:00 PM)</span>
                      </div>
                      <div className="grid grid-cols-4 gap-1.5">
                        {groupedSlots.afternoon.map((slot) => {
                          const isSelected = selectedSlot?.time === slot.time;
                          return (
                            <button
                              key={slot.time}
                              type="button"
                              disabled={!slot.available}
                              onClick={() => setSelectedSlot(slot)}
                              className={`py-1.5 px-1 text-xs font-bold rounded-lg border transition-all flex items-center justify-center gap-1 ${
                                isSelected
                                  ? 'bg-sky-600 text-white border-sky-600 shadow-xs ring-2 ring-sky-300'
                                  : slot.available
                                  ? 'bg-slate-50 hover:bg-sky-50 text-slate-800 border-slate-200 hover:border-sky-400'
                                  : 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed line-through opacity-60'
                              }`}
                            >
                              {isSelected && <Check className="w-3 h-3 text-white" />}
                              <span>{slot.time}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Evening Slots (04:00 PM - 06:00 PM) */}
                  {groupedSlots.evening.length > 0 && (
                    <div className="pt-2 border-t border-slate-100">
                      <div className="flex items-center space-x-1.5 text-[11px] font-bold text-slate-600 mb-1.5 uppercase tracking-wider">
                        <Sunset className="w-3.5 h-3.5 text-indigo-500" />
                        <span>Evening (04:00 PM – 06:00 PM)</span>
                      </div>
                      <div className="grid grid-cols-4 gap-1.5">
                        {groupedSlots.evening.map((slot) => {
                          const isSelected = selectedSlot?.time === slot.time;
                          return (
                            <button
                              key={slot.time}
                              type="button"
                              disabled={!slot.available}
                              onClick={() => setSelectedSlot(slot)}
                              className={`py-1.5 px-1 text-xs font-bold rounded-lg border transition-all flex items-center justify-center gap-1 ${
                                isSelected
                                  ? 'bg-sky-600 text-white border-sky-600 shadow-xs ring-2 ring-sky-300'
                                  : slot.available
                                  ? 'bg-slate-50 hover:bg-sky-50 text-slate-800 border-slate-200 hover:border-sky-400'
                                  : 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed line-through opacity-60'
                              }`}
                            >
                              {isSelected && <Check className="w-3 h-3 text-white" />}
                              <span>{slot.time}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Reason for Visit */}
          <div>
            <label className="block text-xs font-bold text-slate-800 uppercase tracking-wide mb-1">
              4. Reason for Visit <span className="text-rose-500 ml-0.5">*</span>
            </label>
            <Input
              name="reason"
              required
              placeholder="e.g. Annual physical exam, knee pain consultation"
              value={formData.reason}
              onChange={handleInputChange}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Notes (Optional)</label>
            <textarea
              name="notes"
              rows="2"
              placeholder="Additional notes or medical history..."
              value={formData.notes}
              onChange={handleInputChange}
              className="w-full rounded-md border border-slate-300 text-xs px-3 py-2 focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>

          {/* Summary of Selected Slot */}
          {selectedSlot && (
            <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-800 flex items-center justify-between">
              <span className="font-semibold">Selected Slot: {selectedSlot.time} ({selectedSlot.period})</span>
              <span className="font-mono text-[11px] bg-emerald-100 px-2 py-0.5 rounded">{selectedDate}</span>
            </div>
          )}

          <div className="flex justify-end space-x-3 pt-4 border-t border-slate-200">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setIsModalOpen(false)}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              loading={submitting}
              disabled={!selectedSlot || !formData.doctorId}
            >
              Confirm 15-Min Booking
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default AppointmentsList;
