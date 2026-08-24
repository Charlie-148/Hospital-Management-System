import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { medicalRecordsApi } from '../../api/medicalRecords.api';
import Card from '../../components/ui/Card';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import Input from '../../components/ui/Input';
import Pagination from '../../components/common/Pagination';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorState from '../../components/common/ErrorState';
import EmptyState from '../../components/common/EmptyState';
import {
  FileText,
  Plus,
  Eye,
  Trash2,
  AlertCircle,
  Sparkles,
} from 'lucide-react';
import { formatDate } from '../../utils/formatters';

export const MedicalRecordsList = () => {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const role = user?.role?.toUpperCase();
  const canCreate = role === 'ADMIN' || role === 'DOCTOR';
  const canDelete = role === 'ADMIN';

  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  const patientIdQuery = searchParams.get('patientId') || '';
  const doctorIdQuery = searchParams.get('doctorId') || '';
  const appointmentIdQuery = searchParams.get('appointmentId') || '';

  // Create Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [formData, setFormData] = useState({
    patientId: patientIdQuery || '',
    doctorId: doctorIdQuery || (role === 'DOCTOR' ? (user?.id || user?._id) : ''),
    appointmentId: appointmentIdQuery || '',
    diagnosis: '',
    symptoms: '',
    treatment: '',
    notes: '',
  });

  const fetchRecords = async (currentPage = 1) => {
    setLoading(true);
    setError(null);
    try {
      const params = { page: currentPage, limit: 10 };
      if (patientIdQuery) params.patientId = patientIdQuery;
      if (doctorIdQuery) params.doctorId = doctorIdQuery;
      if (appointmentIdQuery) params.appointmentId = appointmentIdQuery;

      const response = await medicalRecordsApi.getMedicalRecords(params);
      const items = response.data?.records || response.records || (Array.isArray(response.data) ? response.data : []);
      const pagination = response.data?.pagination || response.pagination || {
        page: currentPage,
        pages: 1,
        total: items.length,
      };

      setRecords(items);
      setPage(pagination.page || currentPage);
      setTotalPages(pagination.pages || 1);
      setTotalItems(pagination.total || items.length);
    } catch (err) {
      setError(err.userMessage || 'Failed to load medical records');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRecords(page);
  }, [page, patientIdQuery, doctorIdQuery, appointmentIdQuery]);

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this medical record?')) return;
    try {
      await medicalRecordsApi.deleteMedicalRecord(id);
      fetchRecords(page);
    } catch (err) {
      alert(err.userMessage || 'Failed to delete record');
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleCreateRecord = async (e) => {
    e.preventDefault();
    setFormError('');
    setSubmitting(true);

    try {
      const payload = {
        patientId: formData.patientId.trim(),
        doctorId: formData.doctorId.trim(),
        appointmentId: formData.appointmentId.trim(),
        diagnosis: formData.diagnosis.trim(),
        symptoms: formData.symptoms.trim(),
        treatment: formData.treatment.trim(),
        notes: formData.notes.trim(),
      };

      await medicalRecordsApi.createMedicalRecord(payload);
      setIsModalOpen(false);
      setFormData({
        patientId: '',
        doctorId: '',
        appointmentId: '',
        diagnosis: '',
        symptoms: '',
        treatment: '',
        notes: '',
      });
      fetchRecords(1);
    } catch (err) {
      setFormError(err.userMessage || err.response?.data?.message || 'Failed to create record');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Medical Records</h1>
          <p className="text-sm text-slate-500">Patient clinical summaries, diagnoses and treatments</p>
        </div>
        {canCreate && (
          <Button variant="primary" onClick={() => setIsModalOpen(true)} icon={Plus}>
            New Medical Record
          </Button>
        )}
      </div>

      {/* Content */}
      {loading ? (
        <LoadingSpinner message="Fetching medical records..." size="lg" className="min-h-[300px]" />
      ) : error ? (
        <ErrorState message={error} onRetry={() => fetchRecords(page)} />
      ) : records.length === 0 ? (
        <EmptyState
          title="No medical records found"
          message="No clinical records have been documented for this criteria."
          icon={FileText}
          actionLabel={canCreate ? 'Create Medical Record' : undefined}
          onAction={canCreate ? () => setIsModalOpen(true) : undefined}
        />
      ) : (
        <Card className="overflow-hidden p-0" bodyClassName="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200 uppercase tracking-wider text-[11px]">
                <tr>
                  <th className="py-3 px-4">Diagnosis</th>
                  <th className="py-3 px-4">Symptoms</th>
                  <th className="py-3 px-4">Treatment</th>
                  <th className="py-3 px-4">Date Recorded</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {records.map((r) => (
                  <tr key={r._id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-3 px-4 font-semibold text-slate-800 max-w-[200px] truncate">
                      {r.diagnosis}
                    </td>
                    <td className="py-3 px-4 text-slate-600 max-w-[200px] truncate">
                      {r.symptoms || 'N/A'}
                    </td>
                    <td className="py-3 px-4 text-slate-600 max-w-[200px] truncate">
                      {r.treatment || 'N/A'}
                    </td>
                    <td className="py-3 px-4 text-slate-500 whitespace-nowrap">
                      {formatDate(r.createdAt)}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap space-x-2">
                      <Link to={`/medical-records/${r._id}`}>
                        <Button variant="secondary" size="sm" icon={Eye}>
                          View
                        </Button>
                      </Link>
                      {canDelete && (
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => handleDelete(r._id)}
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

      {/* New Medical Record Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Document New Medical Record"
        maxWidth="max-w-2xl"
      >
        {formError && (
          <div className="mb-4 p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg text-xs flex items-center">
            <AlertCircle className="w-4 h-4 mr-2 flex-shrink-0" />
            <span>{formError}</span>
          </div>
        )}

        <form onSubmit={handleCreateRecord} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input
              label="Patient ID"
              name="patientId"
              required
              placeholder="24-hex ID"
              value={formData.patientId}
              onChange={handleInputChange}
            />
            <Input
              label="Doctor ID"
              name="doctorId"
              required
              placeholder="24-hex ID"
              value={formData.doctorId}
              onChange={handleInputChange}
            />
            <Input
              label="Appointment ID"
              name="appointmentId"
              required
              placeholder="24-hex ID"
              value={formData.appointmentId}
              onChange={handleInputChange}
            />
          </div>

          <Input
            label="Primary Diagnosis"
            name="diagnosis"
            required
            placeholder="e.g. Acute Bronchitis, Type 2 Diabetes"
            value={formData.diagnosis}
            onChange={handleInputChange}
          />

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Symptoms Description</label>
            <textarea
              name="symptoms"
              rows="2"
              placeholder="Persistent dry cough, mild fever, fatigue..."
              value={formData.symptoms}
              onChange={handleInputChange}
              className="w-full rounded-md border border-slate-300 text-sm px-3 py-2 focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Prescribed Treatment / Plan</label>
            <textarea
              name="treatment"
              rows="2"
              placeholder="Antibiotics regimen, rest, hydration..."
              value={formData.treatment}
              onChange={handleInputChange}
              className="w-full rounded-md border border-slate-300 text-sm px-3 py-2 focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Doctor Notes (Optional)</label>
            <textarea
              name="notes"
              rows="2"
              placeholder="Follow-up scheduled in 2 weeks..."
              value={formData.notes}
              onChange={handleInputChange}
              className="w-full rounded-md border border-slate-300 text-sm px-3 py-2 focus:outline-none focus:ring-2 focus:ring-sky-500"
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
            <Button type="submit" variant="primary" loading={submitting}>
              Save Medical Record
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default MedicalRecordsList;
