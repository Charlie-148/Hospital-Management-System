import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { appointmentsApi } from '../../api/appointments.api';
import { doctorsApi } from '../../api/doctors.api';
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
} from 'lucide-react';
import { formatDateTime, formatDate } from '../../utils/formatters';

export const AppointmentsList = () => {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const role = user?.role?.toUpperCase();
  const canBook = role === 'ADMIN' || role === 'RECEPTIONIST' || role === 'PATIENT';
  const canDelete = role === 'ADMIN';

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
  const [selectedDate, setSelectedDate] = useState(() => {
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  });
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

  // If doctorIdQuery is provided, fetch doctor details
  useEffect(() => {
    if (doctorIdQuery) {
      doctorsApi.getDoctorById(doctorIdQuery)
        .then((res) => {
          setSelectedDoctorObj(res.data || res);
          setFormData((prev) => ({ ...prev, doctorId: doctorIdQuery }));
        })
        .catch((err) => console.warn('Could not prefetch doctor details:', err));
    }
  }, [doctorIdQuery]);

  // Fetch real availability slots when doctorId and date are set
  const loadSlots = async (docId, date) => {
    if (!docId) return;
    setSlotsLoading(true);
    try {
      const res = await appointmentsApi.getDoctorAvailability(docId, date);
      const slotList = res?.data?.slots || [];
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

      const payload = {
        patientId: (formData.patientId || user?.id || user?._id || '').trim(),
        doctorId: formData.doctorId.trim(),
        scheduledAt: new Date(scheduledTime).toISOString(),
        reason: formData.reason.trim() || 'General Consultation',
        notes: formData.notes.trim(),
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
                    <td className="py-3 px-4">
                      <Badge status={apt.status} />
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap space-x-1">
                      {apt.status === 'SCHEDULED' && (
                        <>
                          <Button
                            variant="outline"
                            size="sm"
                            title="Mark Completed"
                            className="text-emerald-700 hover:bg-emerald-50 border-emerald-300"
                            onClick={() => handleStatusChange(apt._id, 'COMPLETED')}
                          >
                            Complete
                          </Button>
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

      {/* Book Appointment Modal with Real Time Slots */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Schedule New Appointment"
        maxWidth="max-w-lg"
      >
        {formError && (
          <div className="mb-4 p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg text-xs flex items-center">
            <AlertCircle className="w-4 h-4 mr-2 flex-shrink-0" />
            <span>{formError}</span>
          </div>
        )}

        <form onSubmit={handleBookAppointment} className="space-y-4">
          {selectedDoctorObj && (
            <div className="p-3 bg-sky-50 border border-sky-200 rounded-xl">
              <span className="text-[10px] font-bold uppercase tracking-wider text-sky-600">Selected Specialist</span>
              <h4 className="font-bold text-slate-900 text-sm">
                Dr. {selectedDoctorObj.firstName} {selectedDoctorObj.lastName}
              </h4>
              <p className="text-xs text-sky-800 font-medium">
                {selectedDoctorObj.specialization} ({selectedDoctorObj.department})
              </p>
            </div>
          )}

          {!selectedDoctorObj && (
            <Input
              label="Doctor ID (24-hex ID)"
              name="doctorId"
              required
              placeholder="e.g. 60c72b2f9b1d8b2bad000002"
              value={formData.doctorId}
              onChange={handleInputChange}
            />
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Appointment Date</label>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="w-full text-xs px-3 py-2 rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>

            {role !== 'PATIENT' && (
              <Input
                label="Patient ID"
                name="patientId"
                required
                placeholder="24-hex ID"
                value={formData.patientId}
                onChange={handleInputChange}
              />
            )}
          </div>

          {/* Real Availability Slots Grid */}
          {formData.doctorId && (
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-slate-700">Available Time Slots</label>
                <button
                  type="button"
                  onClick={() => loadSlots(formData.doctorId, selectedDate)}
                  className="text-[11px] text-sky-600 hover:underline flex items-center"
                >
                  <RefreshCw className="w-3 h-3 mr-1" /> Refresh
                </button>
              </div>

              {slotsLoading ? (
                <div className="py-4 text-center text-xs text-slate-500">
                  <LoadingSpinner size="sm" message="Loading slots..." />
                </div>
              ) : slots.length === 0 ? (
                <div className="p-2 bg-slate-50 border border-slate-200 rounded text-xs text-slate-500">
                  No slots available on this date.
                </div>
              ) : (
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                  {slots.map((slot) => (
                    <button
                      key={slot.time}
                      type="button"
                      disabled={!slot.available}
                      onClick={() => setSelectedSlot(slot)}
                      className={`py-1.5 px-2 text-xs font-semibold rounded-lg border transition-all ${
                        selectedSlot?.time === slot.time
                          ? 'bg-sky-600 text-white border-sky-600 shadow-xs'
                          : slot.available
                          ? 'bg-white hover:bg-sky-50 text-slate-800 border-slate-300 hover:border-sky-300'
                          : 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed line-through'
                      }`}
                    >
                      {slot.time}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          <Input
            label="Reason for Visit"
            name="reason"
            required
            placeholder="e.g. Annual physical exam, knee pain consultation"
            value={formData.reason}
            onChange={handleInputChange}
          />

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Notes (Optional)</label>
            <textarea
              name="notes"
              rows="2"
              placeholder="Additional notes for medical staff..."
              value={formData.notes}
              onChange={handleInputChange}
              className="w-full rounded-md border border-slate-300 text-xs px-3 py-2 focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>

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
              disabled={!selectedSlot && !formData.scheduledAt}
            >
              Confirm Booking
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default AppointmentsList;
