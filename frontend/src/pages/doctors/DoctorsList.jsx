import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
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
  Stethoscope,
  Plus,
  Eye,
  Trash2,
  Phone,
  Mail,
  AlertCircle,
  CheckCircle,
  XCircle,
} from 'lucide-react';

export const DoctorsList = () => {
  const { user } = useAuth();
  const role = user?.role?.toUpperCase();
  const canCreate = role === 'ADMIN';
  const canDelete = role === 'ADMIN';

  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  // Filters
  const [departmentFilter, setDepartmentFilter] = useState('');
  const [availableFilter, setAvailableFilter] = useState('');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [formData, setFormData] = useState({
    userId: '',
    firstName: '',
    lastName: '',
    specialization: 'Cardiology',
    qualification: 'MD, FACC',
    licenseNumber: '',
    phone: '',
    email: '',
    experience: 5,
    department: 'Cardiology',
    available: true,
    line1: '123 Medical Center Way',
    city: 'Metropolis',
    state: 'NY',
    postalCode: '10001',
    country: 'USA',
  });

  const fetchDoctors = async (currentPage = 1) => {
    setLoading(true);
    setError(null);
    try {
      const params = { page: currentPage, limit: 10 };
      if (departmentFilter) params.department = departmentFilter;
      if (availableFilter !== '') params.available = availableFilter === 'true';

      const response = await doctorsApi.getDoctors(params);
      const items = Array.isArray(response.data)
        ? response.data
        : response.data?.doctors || [];
      const pagination = response.pagination || response.data?.pagination || {
        page: currentPage,
        pages: 1,
        total: items.length,
      };

      setDoctors(items);
      setPage(pagination.page || currentPage);
      setTotalPages(pagination.pages || 1);
      setTotalItems(pagination.total || items.length);
    } catch (err) {
      setError(err.userMessage || 'Failed to load doctors directory');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDoctors(page);
  }, [page, departmentFilter, availableFilter]);

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this doctor profile?')) return;
    try {
      await doctorsApi.deleteDoctor(id);
      fetchDoctors(page);
    } catch (err) {
      alert(err.userMessage || 'Failed to delete doctor profile');
    }
  };

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleCreateDoctor = async (e) => {
    e.preventDefault();
    setFormError('');
    setSubmitting(true);

    try {
      const payload = {
        userId: formData.userId.trim(),
        firstName: formData.firstName.trim(),
        lastName: formData.lastName.trim(),
        specialization: formData.specialization.trim(),
        qualification: formData.qualification.trim(),
        licenseNumber: formData.licenseNumber.trim(),
        phone: formData.phone.trim(),
        email: formData.email.trim(),
        experience: Number(formData.experience) || 1,
        department: formData.department.trim(),
        available: Boolean(formData.available),
        address: {
          line1: formData.line1.trim(),
          city: formData.city.trim(),
          state: formData.state.trim(),
          postalCode: formData.postalCode.trim(),
          country: formData.country.trim(),
        },
      };

      await doctorsApi.createDoctor(payload);
      setIsModalOpen(false);
      fetchDoctors(1);
    } catch (err) {
      setFormError(err.userMessage || err.response?.data?.message || 'Failed to add doctor');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Doctors Directory</h1>
          <p className="text-sm text-slate-500">Manage medical practitioners, departments and on-duty status</p>
        </div>
        {canCreate && (
          <Button variant="primary" onClick={() => setIsModalOpen(true)} icon={Plus}>
            Add Doctor
          </Button>
        )}
      </div>

      {/* Filter Bar */}
      <Card bodyClassName="p-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Department</label>
            <input
              type="text"
              placeholder="e.g. Cardiology, Neurology"
              value={departmentFilter}
              onChange={(e) => setDepartmentFilter(e.target.value)}
              className="w-full text-xs px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Availability</label>
            <select
              value={availableFilter}
              onChange={(e) => setAvailableFilter(e.target.value)}
              className="w-full text-xs px-3 py-2 border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
            >
              <option value="">All Statuses</option>
              <option value="true">Available Only</option>
              <option value="false">Unavailable</option>
            </select>
          </div>
          <div className="flex items-end">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setDepartmentFilter('');
                setAvailableFilter('');
              }}
              className="w-full"
            >
              Reset Filters
            </Button>
          </div>
        </div>
      </Card>

      {/* Content */}
      {loading ? (
        <LoadingSpinner message="Fetching doctors..." size="lg" className="min-h-[300px]" />
      ) : error ? (
        <ErrorState message={error} onRetry={() => fetchDoctors(page)} />
      ) : doctors.length === 0 ? (
        <EmptyState
          title="No doctors found"
          message="No doctor profiles match the current criteria."
          icon={Stethoscope}
          actionLabel={canCreate ? 'Add Doctor' : undefined}
          onAction={canCreate ? () => setIsModalOpen(true) : undefined}
        />
      ) : (
        <Card className="overflow-hidden p-0" bodyClassName="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200 uppercase tracking-wider text-[11px]">
                <tr>
                  <th className="py-3 px-4">Doctor Name</th>
                  <th className="py-3 px-4">Department & Specialty</th>
                  <th className="py-3 px-4">License No</th>
                  <th className="py-3 px-4">Experience</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {doctors.map((d) => (
                  <tr key={d._id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-800">
                        Dr. {d.firstName} {d.lastName}
                      </div>
                      <div className="text-slate-500 text-[11px]">{d.qualification}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="text-slate-800 font-medium">{d.specialization}</div>
                      <div className="text-slate-500 text-[11px]">{d.department}</div>
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-600">
                      {d.licenseNumber || 'N/A'}
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      {d.experience ? `${d.experience} yrs` : 'N/A'}
                    </td>
                    <td className="py-3 px-4">
                      <Badge variant={d.available ? 'success' : 'secondary'}>
                        {d.available ? 'Available' : 'Unavailable'}
                      </Badge>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap space-x-2">
                      <Link to={`/doctors/${d._id}`}>
                        <Button variant="secondary" size="sm" icon={Eye}>
                          View
                        </Button>
                      </Link>
                      {canDelete && (
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => handleDelete(d._id)}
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

      {/* Add Doctor Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Add New Doctor Profile"
        maxWidth="max-w-2xl"
      >
        {formError && (
          <div className="mb-4 p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg text-xs flex items-center">
            <AlertCircle className="w-4 h-4 mr-2 flex-shrink-0" />
            <span>{formError}</span>
          </div>
        )}

        <form onSubmit={handleCreateDoctor} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="User ID (24-hex MongoDB ID)"
              name="userId"
              required
              placeholder="e.g. 60c72b2f9b1d8b2bad000002"
              value={formData.userId}
              onChange={handleInputChange}
              helperText="The authenticated User ID from auth service"
            />
            <Input
              label="License Number"
              name="licenseNumber"
              required
              placeholder="MD-987654"
              value={formData.licenseNumber}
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
              label="Specialization"
              name="specialization"
              required
              placeholder="Cardiology, Oncology, Pediatrics..."
              value={formData.specialization}
              onChange={handleInputChange}
            />
            <Input
              label="Department"
              name="department"
              required
              placeholder="Cardiology"
              value={formData.department}
              onChange={handleInputChange}
            />
            <Input
              label="Qualification"
              name="qualification"
              required
              placeholder="MD, MBBS, MS..."
              value={formData.qualification}
              onChange={handleInputChange}
            />
            <Input
              label="Years of Experience"
              name="experience"
              type="number"
              min="0"
              required
              value={formData.experience}
              onChange={handleInputChange}
            />
            <Input
              label="Contact Phone"
              name="phone"
              required
              placeholder="+1 555-0102"
              value={formData.phone}
              onChange={handleInputChange}
            />
            <Input
              label="Work Email"
              name="email"
              type="email"
              required
              placeholder="doctor@hospital.com"
              value={formData.email}
              onChange={handleInputChange}
            />
          </div>

          <div className="flex items-center space-x-2 pt-2">
            <input
              type="checkbox"
              id="available"
              name="available"
              checked={formData.available}
              onChange={handleInputChange}
              className="rounded border-slate-300 text-sky-600 focus:ring-sky-500 h-4 w-4"
            />
            <label htmlFor="available" className="text-xs font-medium text-slate-700">
              Doctor is currently available for appointments
            </label>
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
              Save Doctor
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default DoctorsList;
