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
  Search,
  Filter,
  Users,
  RefreshCw,
  Calendar,
} from 'lucide-react';

const DEPARTMENTS = [
  'All Departments',
  'Cardiology',
  'Neurology',
  'Orthopedics',
  'Pediatrics',
  'Dermatology',
  'General Medicine',
  'Gastroenterology',
  'Pulmonology',
  'ENT',
  'Ophthalmology',
  'Emergency Medicine',
];

export const DoctorsList = () => {
  const { user } = useAuth();
  const role = user?.role?.toUpperCase();
  const canCreate = role === 'ADMIN';
  const canDelete = role === 'ADMIN';

  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  // Filters
  const [searchFilter, setSearchFilter] = useState('');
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
    appointmentCharges: 20,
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

  const fetchDoctors = async (currentPage = page, currentLimit = limit, currentSearch = searchFilter) => {
    setLoading(true);
    setError(null);
    try {
      const params = { page: currentPage, limit: currentLimit };
      if (departmentFilter && departmentFilter !== 'All Departments') {
        params.department = departmentFilter;
      }
      if (availableFilter !== '') {
        params.available = availableFilter === 'true';
      }
      const querySearch = typeof currentSearch === 'string' ? currentSearch.trim() : '';
      if (querySearch) {
        params.search = querySearch;
      }

      const response = await doctorsApi.getDoctors(params);
      const items = Array.isArray(response.data)
        ? response.data
        : response.data?.doctors || [];
      const pagination = response.pagination || response.data?.pagination || {};
      const total = pagination.total ?? items.length;
      const calculatedPages =
        pagination.totalPages ||
        pagination.pages ||
        Math.ceil(total / currentLimit) ||
        1;

      // Keep Dr. Ethan Hawthorne prominently featured at top on Page 1 if no specific search query
      let sortedItems = items;
      if (currentPage === 1 && !querySearch) {
        const ethanIdx = items.findIndex(
          (d) =>
            String(d._id) === '6aec37d22a60baa12b5b24b0' ||
            (d.firstName === 'Ethan' && d.lastName === 'Hawthorne')
        );
        if (ethanIdx > 0) {
          const [ethan] = items.splice(ethanIdx, 1);
          sortedItems = [ethan, ...items];
        }
      }

      setDoctors(sortedItems);
      setPage(pagination.page || currentPage);
      setTotalPages(calculatedPages);
      setTotalItems(total);
    } catch (err) {
      setError(err.userMessage || 'Failed to load doctors directory');
    } finally {
      setLoading(false);
    }
  };

  // Live debounced search when user types in searchFilter
  useEffect(() => {
    const handler = setTimeout(() => {
      setPage(1);
      fetchDoctors(1, limit, searchFilter);
    }, 350);

    return () => clearTimeout(handler);
  }, [searchFilter]);

  // Refetch when page, limit, department, or availability changes
  useEffect(() => {
    fetchDoctors(page, limit, searchFilter);
  }, [page, limit, departmentFilter, availableFilter]);

  const handleSearchSubmit = (e) => {
    e?.preventDefault();
    setPage(1);
    fetchDoctors(1, limit, searchFilter);
  };

  const handleResetFilters = () => {
    setSearchFilter('');
    setDepartmentFilter('');
    setAvailableFilter('');
    setPage(1);
    fetchDoctors(1, limit, '');
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this doctor profile?')) return;
    try {
      await doctorsApi.deleteDoctor(id);
      fetchDoctors(page, limit);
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

    const charges = Number(formData.appointmentCharges);
    if (charges < 5 || charges > 30) {
      setFormError('Appointment charges must be between $5.00 and $30.00');
      return;
    }

    try {
      const payload = {
        userId: formData.userId.trim(),
        firstName: formData.firstName.trim(),
        lastName: formData.lastName.trim(),
        specialization: formData.specialization.trim(),
        qualification: formData.qualification.trim(),
        appointmentCharges: Math.min(30, Math.max(5, charges || 15)),
        licenseNumber: formData.licenseNumber?.trim() || `LIC-MED-${Date.now().toString(36).toUpperCase()}`,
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
      fetchDoctors(1, limit);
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
          <div className="flex items-center space-x-3">
            <h1 className="text-2xl font-bold text-slate-800">Doctors Directory</h1>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-sky-100 text-sky-800 border border-sky-200">
              <Users className="w-3.5 h-3.5 mr-1 text-sky-600" />
              {totalItems} Registered Doctors
            </span>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Browse hospital specialists, filter departments, search by name, and manage on-duty status
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => fetchDoctors(page, limit)}
            icon={RefreshCw}
          >
            Refresh
          </Button>
          {canCreate && (
            <Button variant="primary" onClick={() => setIsModalOpen(true)} icon={Plus}>
              Add Doctor
            </Button>
          )}
        </div>
      </div>

      {/* Filter Bar */}
      <Card bodyClassName="p-4">
        <form onSubmit={handleSearchSubmit} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
            {/* Search Input */}
            <div className="md:col-span-1">
              <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center">
                <Search className="w-3.5 h-3.5 mr-1 text-slate-400" /> Search Doctor
              </label>
              <div className="relative">
                <input
                  type="text"
                  placeholder="Doctor name or specialty..."
                  value={searchFilter}
                  onChange={(e) => setSearchFilter(e.target.value)}
                  className="w-full text-xs pl-3 pr-8 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
                {searchFilter && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchFilter('');
                      setPage(1);
                      fetchDoctors(1, limit);
                    }}
                    className="absolute right-2 top-2 text-slate-400 hover:text-slate-600 text-xs"
                  >
                    ×
                  </button>
                )}
              </div>
            </div>

            {/* Department Dropdown */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center">
                <Filter className="w-3.5 h-3.5 mr-1 text-slate-400" /> Department
              </label>
              <select
                value={departmentFilter}
                onChange={(e) => {
                  setDepartmentFilter(e.target.value);
                  setPage(1);
                }}
                className="w-full text-xs px-3 py-2 border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-sky-500 font-medium"
              >
                {DEPARTMENTS.map((dept) => (
                  <option key={dept} value={dept === 'All Departments' ? '' : dept}>
                    {dept}
                  </option>
                ))}
              </select>
            </div>

            {/* Availability Status */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Availability</label>
              <select
                value={availableFilter}
                onChange={(e) => {
                  setAvailableFilter(e.target.value);
                  setPage(1);
                }}
                className="w-full text-xs px-3 py-2 border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-sky-500 font-medium"
              >
                <option value="">All Statuses</option>
                <option value="true">Available / On Duty</option>
                <option value="false">Unavailable / On Leave</option>
              </select>
            </div>

            {/* Page Size Selector */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Show Per Page</label>
              <select
                value={limit}
                onChange={(e) => {
                  const newLimit = Number(e.target.value);
                  setLimit(newLimit);
                  setPage(1);
                  fetchDoctors(1, newLimit);
                }}
                className="w-full text-xs px-3 py-2 border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-sky-500 font-medium"
              >
                <option value="10">10 doctors per page</option>
                <option value="25">25 doctors per page</option>
                <option value="50">50 doctors per page</option>
                <option value="100">100 doctors per page (View All)</option>
              </select>
            </div>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
            <span className="text-slate-500">
              Showing <strong>{doctors.length}</strong> of <strong>{totalItems}</strong> matching doctors
            </span>
            <div className="flex items-center space-x-2">
              {(searchFilter || departmentFilter || availableFilter) && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="text-xs text-sky-600 hover:underline font-medium"
                >
                  Clear Filters
                </button>
              )}
              <Button type="submit" variant="secondary" size="sm">
                Apply Search
              </Button>
            </div>
          </div>
        </form>
      </Card>

      {/* Content */}
      {loading ? (
        <LoadingSpinner message="Fetching doctors directory..." size="lg" className="min-h-[300px]" />
      ) : error ? (
        <ErrorState message={error} onRetry={() => fetchDoctors(page, limit)} />
      ) : doctors.length === 0 ? (
        <EmptyState
          title="No doctors found"
          message="No doctor profiles match the current search criteria or filters."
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
                  <th className="py-3 px-4">Appointment Charges</th>
                  <th className="py-3 px-4">Contact</th>
                  <th className="py-3 px-4">Experience</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {doctors.map((d) => (
                  <tr key={d._id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-800 text-sm">
                        Dr. {d.firstName} {d.lastName}
                      </div>
                      <div className="text-slate-500 text-[11px] font-medium">{d.qualification}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="text-slate-900 font-semibold">{d.specialization}</div>
                      <div className="text-sky-700 text-[11px] font-medium">{d.department} Department</div>
                    </td>
                    <td className="py-3 px-4 text-xs">
                      <span className="font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded border border-emerald-200 inline-flex items-center">
                        ${Number(d.appointmentCharges ?? 15).toFixed(2)}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      <div className="flex items-center text-[11px]">
                        <Phone className="w-3 h-3 mr-1 text-slate-400" />
                        {d.phone || 'N/A'}
                      </div>
                      <div className="flex items-center text-[11px] text-slate-500 mt-0.5">
                        <Mail className="w-3 h-3 mr-1 text-slate-400" />
                        {d.email || 'N/A'}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-slate-700 font-medium">
                      {d.experience ? `${d.experience} yrs` : 'N/A'}
                    </td>
                    <td className="py-3 px-4">
                      <Badge variant={d.available ? 'success' : 'secondary'}>
                        {d.available ? 'Available' : 'On Leave'}
                      </Badge>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap space-x-2">
                      <Link to={`/appointments?doctorId=${d._id}`}>
                        <Button
                          variant="outline"
                          size="sm"
                          icon={Calendar}
                          className="text-sky-700 border-sky-300 hover:bg-sky-50 text-xs"
                        >
                          Book Appointment
                        </Button>
                      </Link>
                      <Link to={`/doctors/${d._id}`}>
                        <Button variant="secondary" size="sm" icon={Eye} className="text-xs">
                          View Profile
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
            limit={limit}
            onPageChange={(p) => {
              setPage(p);
              fetchDoctors(p, limit);
            }}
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
          <Input
            label="User ID (Auth User Account ID)"
            name="userId"
            required
            placeholder="24-character MongoDB User ID"
            value={formData.userId}
            onChange={handleInputChange}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Specialization"
              name="specialization"
              required
              placeholder="e.g. Cardiology, Orthopedic Surgery"
              value={formData.specialization}
              onChange={handleInputChange}
            />
            <Input
              label="Department"
              name="department"
              required
              placeholder="e.g. Cardiology, Surgery"
              value={formData.department}
              onChange={handleInputChange}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input
              label="Qualification"
              name="qualification"
              required
              placeholder="MD, MBBS, MS"
              value={formData.qualification}
              onChange={handleInputChange}
            />
            <Input
              label="Appointment Charges ($)"
              name="appointmentCharges"
              type="number"
              min="5"
              max="30"
              step="1"
              required
              helperText="Experience-based rate between $5.00 and $30.00"
              placeholder="e.g. 15"
              value={formData.appointmentCharges}
              onChange={handleInputChange}
            />
            <Input
              label="Experience (Years)"
              name="experience"
              type="number"
              min="0"
              required
              value={formData.experience}
              onChange={handleInputChange}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Phone"
              name="phone"
              required
              placeholder="+1-555-0123"
              value={formData.phone}
              onChange={handleInputChange}
            />
            <Input
              label="Email"
              name="email"
              type="email"
              required
              placeholder="doctor@hospital.org"
              value={formData.email}
              onChange={handleInputChange}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Address Line 1"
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
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input
              label="State"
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
              Doctor is currently available on-duty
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
              Create Doctor Profile
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default DoctorsList;
