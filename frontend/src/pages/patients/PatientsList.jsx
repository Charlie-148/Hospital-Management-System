import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { patientsApi } from '../../api/patients.api';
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
  Users,
  Plus,
  Eye,
  Trash2,
  Phone,
  AlertCircle,
} from 'lucide-react';
import { formatDate } from '../../utils/formatters';

export const PatientsList = () => {
  const { user } = useAuth();
  const role = user?.role?.toUpperCase();
  const canCreate = role === 'ADMIN' || role === 'RECEPTIONIST';
  const canDelete = role === 'ADMIN';

  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [formData, setFormData] = useState({
    userId: '',
    firstName: '',
    lastName: '',
    dateOfBirth: '',
    gender: 'MALE',
    bloodGroup: 'O+',
    phone: '',
    line1: '',
    city: '',
    state: '',
    postalCode: '',
    country: 'USA',
    emergencyName: '',
    emergencyRelationship: 'Spouse',
    emergencyPhone: '',
  });

  const fetchPatients = async (currentPage = 1) => {
    setLoading(true);
    setError(null);
    try {
      const response = await patientsApi.getPatients({ page: currentPage, limit: 10 });
      const items = Array.isArray(response.data)
        ? response.data
        : response.data?.patients || [];
      const pagination = response.pagination || response.data?.pagination || {
        page: currentPage,
        pages: 1,
        total: items.length,
      };

      setPatients(items);
      setPage(pagination.page || currentPage);
      setTotalPages(pagination.pages || 1);
      setTotalItems(pagination.total || items.length);
    } catch (err) {
      setError(err.userMessage || 'Failed to load patients list');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPatients(page);
  }, [page]);

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this patient profile?')) return;
    try {
      await patientsApi.deletePatient(id);
      fetchPatients(page);
    } catch (err) {
      alert(err.userMessage || 'Failed to delete patient');
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleCreatePatient = async (e) => {
    e.preventDefault();
    setFormError('');
    setSubmitting(true);

    try {
      const payload = {
        userId: formData.userId.trim() || user?.id || user?._id,
        firstName: formData.firstName.trim(),
        lastName: formData.lastName.trim(),
        dateOfBirth: formData.dateOfBirth,
        gender: formData.gender,
        bloodGroup: formData.bloodGroup,
        phone: formData.phone.trim(),
        address: {
          line1: formData.line1.trim(),
          city: formData.city.trim(),
          state: formData.state.trim(),
          postalCode: formData.postalCode.trim(),
          country: formData.country.trim(),
        },
        emergencyContact: {
          name: formData.emergencyName.trim(),
          relationship: formData.emergencyRelationship.trim(),
          phone: formData.emergencyPhone.trim(),
        },
      };

      await patientsApi.createPatient(payload);
      setIsModalOpen(false);
      setFormData({
        userId: '',
        firstName: '',
        lastName: '',
        dateOfBirth: '',
        gender: 'MALE',
        bloodGroup: 'O+',
        phone: '',
        line1: '',
        city: '',
        state: '',
        postalCode: '',
        country: 'USA',
        emergencyName: '',
        emergencyRelationship: 'Spouse',
        emergencyPhone: '',
      });
      fetchPatients(1);
    } catch (err) {
      setFormError(err.userMessage || err.response?.data?.message || 'Failed to register patient');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Patients Registry</h1>
          <p className="text-sm text-slate-500">Manage patient demographics, contacts and medical history</p>
        </div>
        {canCreate && (
          <Button
            variant="primary"
            onClick={() => setIsModalOpen(true)}
            icon={Plus}
          >
            Register Patient
          </Button>
        )}
      </div>

      {/* Content */}
      {loading ? (
        <LoadingSpinner message="Fetching patients..." size="lg" className="min-h-[300px]" />
      ) : error ? (
        <ErrorState message={error} onRetry={() => fetchPatients(page)} />
      ) : patients.length === 0 ? (
        <EmptyState
          title="No patients found"
          message="No patient records found in the database. Register a new patient to get started."
          icon={Users}
          actionLabel={canCreate ? 'Register Patient' : undefined}
          onAction={canCreate ? () => setIsModalOpen(true) : undefined}
        />
      ) : (
        <Card className="overflow-hidden p-0" bodyClassName="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200 uppercase tracking-wider text-[11px]">
                <tr>
                  <th className="py-3 px-4">Patient Name</th>
                  <th className="py-3 px-4">Gender</th>
                  <th className="py-3 px-4">Blood Group</th>
                  <th className="py-3 px-4">Phone</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Registered</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {patients.map((p) => (
                  <tr key={p._id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-3 px-4 font-semibold text-slate-800">
                      {p.firstName} {p.lastName}
                    </td>
                    <td className="py-3 px-4 text-slate-600">{p.gender || 'N/A'}</td>
                    <td className="py-3 px-4">
                      {p.bloodGroup ? (
                        <span className="font-mono bg-rose-50 text-rose-700 px-2 py-0.5 rounded border border-rose-200 text-[11px]">
                          {p.bloodGroup}
                        </span>
                      ) : (
                        'N/A'
                      )}
                    </td>
                    <td className="py-3 px-4 text-slate-600 font-mono">
                      {p.phone || 'N/A'}
                    </td>
                    <td className="py-3 px-4">
                      <Badge status={p.profileStatus || (p.isActive !== false ? 'ACTIVE' : 'INACTIVE')} />
                    </td>
                    <td className="py-3 px-4 text-slate-500 whitespace-nowrap">
                      {formatDate(p.createdAt)}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap space-x-2">
                      <Link to={`/patients/${p._id}`}>
                        <Button variant="secondary" size="sm" icon={Eye}>
                          View
                        </Button>
                      </Link>
                      {canDelete && (
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => handleDelete(p._id)}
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

      {/* Register Patient Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Register New Patient Profile"
        maxWidth="max-w-2xl"
      >
        {formError && (
          <div className="mb-4 p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg text-xs flex items-center">
            <AlertCircle className="w-4 h-4 mr-2 flex-shrink-0" />
            <span>{formError}</span>
          </div>
        )}

        <form onSubmit={handleCreatePatient} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="User ID (24-hex MongoDB ID)"
              name="userId"
              required
              placeholder="e.g. 60c72b2f9b1d8b2bad000001"
              value={formData.userId}
              onChange={handleInputChange}
              helperText="The authenticated User ID from auth service"
            />
            <Input
              label="Phone Number"
              name="phone"
              required
              placeholder="+1 555-0199"
              value={formData.phone}
              onChange={handleInputChange}
            />
            <Input
              label="First Name"
              name="firstName"
              required
              value={formData.firstName}
              onChange={handleInputChange}
            />
            <Input
              label="Last Name"
              name="lastName"
              required
              value={formData.lastName}
              onChange={handleInputChange}
            />
            <Input
              label="Date of Birth"
              type="date"
              name="dateOfBirth"
              required
              value={formData.dateOfBirth}
              onChange={handleInputChange}
            />
            <Select
              label="Gender"
              name="gender"
              required
              value={formData.gender}
              onChange={handleInputChange}
              options={[
                { value: 'MALE', label: 'Male' },
                { value: 'FEMALE', label: 'Female' },
                { value: 'OTHER', label: 'Other' },
                { value: 'PREFER_NOT_TO_SAY', label: 'Prefer not to say' },
              ]}
            />
            <Select
              label="Blood Group"
              name="bloodGroup"
              value={formData.bloodGroup}
              onChange={handleInputChange}
              options={[
                { value: 'A+', label: 'A+' },
                { value: 'A-', label: 'A-' },
                { value: 'B+', label: 'B+' },
                { value: 'B-', label: 'B-' },
                { value: 'AB+', label: 'AB+' },
                { value: 'AB-', label: 'AB-' },
                { value: 'O+', label: 'O+' },
                { value: 'O-', label: 'O-' },
              ]}
            />
          </div>

          <div className="border-t border-slate-200 pt-3">
            <h4 className="text-xs font-semibold uppercase text-slate-600 mb-2">Address Information</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                label="Street Address (line1)"
                name="line1"
                required
                value={formData.line1}
                onChange={handleInputChange}
              />
              <Input
                label="City"
                name="city"
                required
                value={formData.city}
                onChange={handleInputChange}
              />
              <Input
                label="State / Province"
                name="state"
                required
                value={formData.state}
                onChange={handleInputChange}
              />
              <Input
                label="Postal Code"
                name="postalCode"
                required
                value={formData.postalCode}
                onChange={handleInputChange}
              />
              <Input
                label="Country"
                name="country"
                required
                value={formData.country}
                onChange={handleInputChange}
              />
            </div>
          </div>

          <div className="border-t border-slate-200 pt-3">
            <h4 className="text-xs font-semibold uppercase text-slate-600 mb-2">Emergency Contact</h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Input
                label="Contact Name"
                name="emergencyName"
                required
                value={formData.emergencyName}
                onChange={handleInputChange}
              />
              <Input
                label="Relationship"
                name="emergencyRelationship"
                required
                value={formData.emergencyRelationship}
                onChange={handleInputChange}
              />
              <Input
                label="Emergency Phone"
                name="emergencyPhone"
                required
                value={formData.emergencyPhone}
                onChange={handleInputChange}
              />
            </div>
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
              Register Patient
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default PatientsList;
