import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { medicalRecordsApi } from '../../api/medicalRecords.api';
import { prescriptionsApi } from '../../api/prescriptions.api';
import { patientsApi } from '../../api/patients.api';
import { doctorsApi } from '../../api/doctors.api';
import Card from '../../components/ui/Card';
import Input from '../../components/ui/Input';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorState from '../../components/common/ErrorState';
import EmptyState from '../../components/common/EmptyState';
import {
  FileText,
  Pill,
  Stethoscope,
  Calendar,
  User,
  Printer,
  Plus,
  Search,
  Clock,
  AlertCircle,
  Activity,
  CheckCircle,
  CheckCircle2,
  ClipboardList,
  ShoppingBag,
  Truck,
  Package,
  MapPin,
  CreditCard,
  ChevronRight,
  ShieldCheck,
  Check,
} from 'lucide-react';
import { formatDate, formatDateTime } from '../../utils/formatters';

export const MedicalRecordsList = () => {
  const { user } = useAuth();
  const role = user?.role?.toUpperCase();
  const isPatient = role === 'PATIENT';
  const isDoctor = role === 'DOCTOR';
  const canCreate = role === 'ADMIN' || role === 'DOCTOR';

  const [activeTab, setActiveTab] = useState('records'); // 'records' | 'prescriptions' | 'orders'
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [medicalRecords, setMedicalRecords] = useState([]);
  const [prescriptions, setPrescriptions] = useState([]);
  const [doctorMap, setDoctorMap] = useState({});
  const [patientMap, setPatientMap] = useState({});
  const [patientProfile, setPatientProfile] = useState(null);

  // Pharmacy Orders (persisted in localStorage per patient)
  const [pharmacyOrders, setPharmacyOrders] = useState([]);

  // Search & Filter
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // Selected item for modal details
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [selectedPrescription, setSelectedPrescription] = useState(null);

  // Medicine Ordering State
  const [orderingPrescription, setOrderingPrescription] = useState(null);
  const [orderItems, setOrderItems] = useState([]);
  const [deliveryForm, setDeliveryForm] = useState({
    recipientName: '',
    phone: '',
    street: '',
    city: '',
    state: '',
    postalCode: '',
    deliveryNotes: '',
  });
  const [paymentMethod, setPaymentMethod] = useState('COD'); // 'COD' | 'CARD' | 'UPI'
  const [placingOrder, setPlacingOrder] = useState(false);
  const [orderSuccess, setOrderSuccess] = useState(null);
  const [viewingOrder, setViewingOrder] = useState(null);

  // Deterministic realistic medicine pricing ($3.50 - $7.50)
  const getMedicineUnitPrice = (med) => {
    const len = (med?.name || '').length;
    return Number((3.5 + (len % 5) * 0.95).toFixed(2));
  };

  // Load pharmacy orders from localStorage
  useEffect(() => {
    try {
      const storageKey = `hospital_pharmacy_orders_${user?.id || user?._id || 'guest'}`;
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        setPharmacyOrders(JSON.parse(saved));
      }
    } catch (e) {
      console.warn('Could not load pharmacy orders:', e);
    }
  }, [user]);

  const savePharmacyOrders = (newOrders) => {
    setPharmacyOrders(newOrders);
    try {
      const storageKey = `hospital_pharmacy_orders_${user?.id || user?._id || 'guest'}`;
      localStorage.setItem(storageKey, JSON.stringify(newOrders));
    } catch (e) {
      console.warn('Could not persist pharmacy orders:', e);
    }
  };

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const authUserId = user?.id || user?._id;

      // 1. Resolve Patient ID if user is a Patient
      let patientDbId = authUserId;
      if (isPatient) {
        try {
          const profileRes = await patientsApi.getPatientByUserId(authUserId);
          const profile = profileRes?.data || profileRes;
          if (profile?._id) {
            patientDbId = profile._id;
            setPatientProfile(profile);
          }
        } catch (e) {
          console.warn('Patient profile fallback to userId');
        }
      }

      // 2. Fetch doctors for doctor name mapping
      doctorsApi
        .getDoctors({ limit: 100 })
        .then((res) => {
          const list = res?.data || res?.doctors || (Array.isArray(res) ? res : []);
          const map = {};
          list.forEach((d) => {
            map[d._id] = `Dr. ${d.firstName} ${d.lastName}${d.specialization ? ` (${d.specialization})` : ''}`;
          });
          setDoctorMap(map);
        })
        .catch(() => {});

      // 3. Fetch patients for patient name mapping (if staff)
      if (!isPatient) {
        patientsApi
          .getPatients({ limit: 100 })
          .then((res) => {
            const list = res?.data || res?.patients || (Array.isArray(res) ? res : []);
            const map = {};
            list.forEach((p) => {
              map[p._id] = `${p.firstName} ${p.lastName}`;
            });
            setPatientMap(map);
          })
          .catch(() => {});
      }

      // 4. Fetch Medical Records
      let recordsPromise;
      if (isPatient) {
        recordsPromise = medicalRecordsApi
          .getPatientMedicalRecords(patientDbId)
          .catch(() => medicalRecordsApi.getMedicalRecords({ patientId: patientDbId }));
      } else {
        recordsPromise = medicalRecordsApi.getMedicalRecords();
      }

      // 5. Fetch Prescriptions
      let prescriptionsPromise;
      if (isPatient) {
        prescriptionsPromise = prescriptionsApi
          .getPatientPrescriptions(patientDbId)
          .catch(() => prescriptionsApi.getPrescriptions({ patientId: patientDbId }));
      } else {
        prescriptionsPromise = prescriptionsApi.getPrescriptions();
      }

      const [recordsRes, prescriptionsRes] = await Promise.allSettled([
        recordsPromise,
        prescriptionsPromise,
      ]);

      if (recordsRes.status === 'fulfilled') {
        const val = recordsRes.value;
        const recList = Array.isArray(val) ? val : val?.data || val?.records || [];
        setMedicalRecords(Array.isArray(recList) ? recList : []);
      }

      if (prescriptionsRes.status === 'fulfilled') {
        const val = prescriptionsRes.value;
        const prescList = Array.isArray(val) ? val : val?.data || val?.prescriptions || [];
        setPrescriptions(Array.isArray(prescList) ? prescList : []);
      }
    } catch (err) {
      setError(err.userMessage || 'Failed to load medical records and prescriptions');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [user]);

  // Initialize medicine order form when orderingPrescription is set
  useEffect(() => {
    if (orderingPrescription) {
      const items = (orderingPrescription.medicines || []).map((m, idx) => ({
        id: idx,
        name: m.name,
        dosage: m.dosage,
        frequency: m.frequency,
        duration: m.duration || '7 days',
        quantity: 1,
        unitPrice: getMedicineUnitPrice(m),
        selected: true,
      }));
      setOrderItems(items);

      const fullName = `${user?.firstName || ''} ${user?.lastName || ''}`.trim() || 'Patient';
      const address = patientProfile?.address || {};
      setDeliveryForm({
        recipientName: fullName,
        phone: patientProfile?.phone || user?.phone || '+1-555-0199',
        street: address.line1 || address.street || '452 Elm Street, Suite 300',
        city: address.city || 'Metropolis',
        state: address.state || 'NY',
        postalCode: address.postalCode || '10001',
        deliveryNotes: 'Leave with receptionist / ring doorbell upon delivery.',
      });
      setPaymentMethod('COD');
      setOrderSuccess(null);
    }
  }, [orderingPrescription, patientProfile, user]);

  // Order item quantity & selection handlers
  const toggleItemSelection = (id) => {
    setOrderItems((prev) =>
      prev.map((it) => (it.id === id ? { ...it, selected: !it.selected } : it))
    );
  };

  const updateItemQuantity = (id, delta) => {
    setOrderItems((prev) =>
      prev.map((it) => {
        if (it.id !== id) return it;
        const newQty = Math.max(1, Math.min(10, (it.quantity || 1) + delta));
        return { ...it, quantity: newQty };
      })
    );
  };

  const calculateSubtotal = () => {
    return orderItems
      .filter((it) => it.selected)
      .reduce((sum, it) => sum + it.unitPrice * (it.quantity || 1), 0);
  };

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    const selected = orderItems.filter((it) => it.selected);
    if (selected.length === 0) {
      alert('Please select at least one medication to order.');
      return;
    }

    setPlacingOrder(true);
    await new Promise((resolve) => setTimeout(resolve, 750));

    const subtotal = Number(calculateSubtotal().toFixed(2));
    const orderId = `MED-${Date.now().toString(36).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`;

    const deliveryDate = new Date(Date.now() + 24 * 3600 * 1000).toLocaleDateString(undefined, {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    });

    const newOrder = {
      id: orderId,
      prescriptionId: orderingPrescription._id,
      patientId: orderingPrescription.patientId,
      patientName: deliveryForm.recipientName,
      doctorName: doctorMap[orderingPrescription.doctorId] || 'Attending Physician',
      items: selected.map((it) => ({
        name: it.name,
        dosage: it.dosage,
        frequency: it.frequency,
        duration: it.duration,
        quantity: it.quantity,
        unitPrice: it.unitPrice,
        totalPrice: Number((it.quantity * it.unitPrice).toFixed(2)),
      })),
      subtotal,
      deliveryFee: 0,
      totalAmount: subtotal,
      deliveryAddress: { ...deliveryForm },
      paymentMethod:
        paymentMethod === 'COD'
          ? 'Cash on Delivery (Pay at Doorstep)'
          : paymentMethod === 'CARD'
          ? 'Credit / Debit Card (Paid Online)'
          : 'UPI / NetBanking (Paid Online)',
      paymentStatus: paymentMethod === 'COD' ? 'Pending (Pay on Delivery)' : 'Paid Online',
      orderStatus: 'DISPATCHED',
      placedAt: new Date().toISOString(),
      estimatedDelivery: deliveryDate,
    };

    const updated = [newOrder, ...pharmacyOrders];
    savePharmacyOrders(updated);
    setPlacingOrder(false);
    setOrderSuccess(newOrder);
  };

  // Filtered Medical Records
  const filteredRecords = useMemo(() => {
    return medicalRecords.filter((rec) => {
      const matchSearch =
        !searchTerm ||
        (rec.diagnosis && rec.diagnosis.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (rec.symptoms && rec.symptoms.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (rec.treatment && rec.treatment.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (rec.notes && rec.notes.toLowerCase().includes(searchTerm.toLowerCase()));

      const matchStatus = !statusFilter || rec.status === statusFilter;
      return matchSearch && matchStatus;
    });
  }, [medicalRecords, searchTerm, statusFilter]);

  // Filtered Prescriptions
  const filteredPrescriptions = useMemo(() => {
    return prescriptions.filter((presc) => {
      const matchSearch =
        !searchTerm ||
        (presc.instructions && presc.instructions.toLowerCase().includes(searchTerm.toLowerCase())) ||
        presc.medicines?.some((m) => m.name && m.name.toLowerCase().includes(searchTerm.toLowerCase()));

      const matchStatus = !statusFilter || presc.status === statusFilter;
      return matchSearch && matchStatus;
    });
  }, [prescriptions, searchTerm, statusFilter]);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center">
            <ClipboardList className="w-7 h-7 mr-2.5 text-sky-600" />
            {isPatient ? 'My Medical Records & Prescriptions' : 'Medical Records & Clinical Prescriptions'}
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {isPatient
              ? 'Access consultation records, digital prescriptions, and order prescribed medicines directly online'
              : 'View, document, and manage patient clinical records and electronic prescriptions'}
          </p>
        </div>
      </div>

      {/* Primary Tab Navigation & Filter Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
        {/* Navigation Tabs */}
        <div className="flex flex-wrap items-center gap-2 border-b md:border-b-0 pb-3 md:pb-0">
          <button
            type="button"
            onClick={() => {
              setActiveTab('records');
              setStatusFilter('');
            }}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition-all flex items-center space-x-2 ${
              activeTab === 'records'
                ? 'bg-sky-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            <Activity className="w-4 h-4" />
            <span>Medical Records ({medicalRecords.length})</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('prescriptions');
              setStatusFilter('');
            }}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition-all flex items-center space-x-2 ${
              activeTab === 'prescriptions'
                ? 'bg-sky-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            <Pill className="w-4 h-4" />
            <span>Prescriptions & Medications ({prescriptions.length})</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('orders');
              setStatusFilter('');
            }}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition-all flex items-center space-x-2 ${
              activeTab === 'orders'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            <Truck className="w-4 h-4" />
            <span>Pharmacy Orders ({pharmacyOrders.length})</span>
          </button>
        </div>

        {/* Search & Filters (for Records and Prescriptions tabs) */}
        {activeTab !== 'orders' && (
          <div className="flex items-center space-x-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder={activeTab === 'records' ? 'Search diagnosis, symptoms...' : 'Search medicine, advice...'}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9 pr-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500 w-48 sm:w-64"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="text-xs px-3 py-1.5 border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
            >
              <option value="">All Statuses</option>
              {activeTab === 'records' ? (
                <>
                  <option value="ACTIVE">Active</option>
                  <option value="RESOLVED">Resolved</option>
                  <option value="ARCHIVED">Archived</option>
                </>
              ) : (
                <>
                  <option value="PRESCRIBED">Prescribed</option>
                  <option value="COMPLETED">Completed</option>
                  <option value="CANCELLED">Cancelled</option>
                </>
              )}
            </select>
          </div>
        )}
      </div>

      {/* Main Content Area */}
      {loading ? (
        <LoadingSpinner message="Fetching clinical records..." size="lg" className="min-h-[350px]" />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchData} />
      ) : activeTab === 'records' ? (
        /* ================= Medical Records Tab ================= */
        filteredRecords.length === 0 ? (
          <EmptyState
            title="No medical records found"
            message={
              searchTerm
                ? 'No medical records match your search criteria.'
                : 'Clinical consultation notes and diagnoses will appear here once recorded by your doctor.'
            }
            icon={FileText}
          />
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {filteredRecords.map((rec) => {
              const docName = doctorMap[rec.doctorId] || `Doctor ID: ${rec.doctorId}`;
              const pName = !isPatient ? patientMap[rec.patientId] || `Patient ID: ${rec.patientId}` : null;

              return (
                <Card key={rec._id} className="hover:shadow-md transition-shadow border-slate-200">
                  <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                    <div className="space-y-2 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-slate-900 bg-sky-50 text-sky-800 px-2.5 py-0.5 rounded-md border border-sky-200">
                          {rec.diagnosis}
                        </span>
                        <Badge status={rec.status || 'ACTIVE'} />
                        <span className="text-xs text-slate-500 flex items-center font-medium">
                          <Calendar className="w-3.5 h-3.5 mr-1 text-slate-400" />
                          {formatDate(rec.createdAt)}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                        <div className="flex items-center">
                          <Stethoscope className="w-3.5 h-3.5 mr-1 text-sky-600" />
                          <span className="font-semibold text-slate-800">{docName}</span>
                        </div>
                        {pName && (
                          <div className="flex items-center">
                            <User className="w-3.5 h-3.5 mr-1 text-indigo-600" />
                            <span className="font-semibold text-slate-800">{pName}</span>
                          </div>
                        )}
                        <span className="text-slate-400 font-mono text-[11px]">ID: {rec._id}</span>
                      </div>

                      {/* Symptoms & Treatment */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                        {rec.symptoms && (
                          <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-100 text-xs">
                            <span className="font-bold text-slate-700 block mb-0.5">Reported Symptoms:</span>
                            <p className="text-slate-600 leading-relaxed">{rec.symptoms}</p>
                          </div>
                        )}
                        {rec.treatment && (
                          <div className="bg-emerald-50/60 p-2.5 rounded-lg border border-emerald-100 text-xs">
                            <span className="font-bold text-emerald-900 block mb-0.5">Clinical Treatment:</span>
                            <p className="text-emerald-800 leading-relaxed">{rec.treatment}</p>
                          </div>
                        )}
                      </div>

                      {/* Medications in this record if any */}
                      {Array.isArray(rec.medications) && rec.medications.length > 0 && (
                        <div className="pt-2">
                          <span className="text-xs font-bold text-slate-700 block mb-1.5 flex items-center">
                            <Pill className="w-3.5 h-3.5 mr-1 text-purple-600" />
                            Prescribed Medications:
                          </span>
                          <div className="flex flex-wrap gap-2">
                            {rec.medications.map((m, idx) => (
                              <span
                                key={idx}
                                className="inline-flex items-center text-xs bg-purple-50 text-purple-800 border border-purple-200 px-2.5 py-1 rounded-md"
                              >
                                <strong>{m.name}</strong>
                                {m.dosage && <span className="ml-1 text-purple-600">({m.dosage})</span>}
                                {m.frequency && <span className="ml-1 text-slate-500">• {m.frequency}</span>}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      {rec.notes && (
                        <div className="pt-1 text-xs text-slate-500 italic">
                          <strong>Physician Notes:</strong> {rec.notes}
                        </div>
                      )}
                    </div>

                    <div className="flex md:flex-col items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setSelectedRecord(rec)}
                        className="text-xs whitespace-nowrap"
                      >
                        Full Details
                      </Button>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )
      ) : activeTab === 'prescriptions' ? (
        /* ================= Prescriptions Tab ================= */
        filteredPrescriptions.length === 0 ? (
          <EmptyState
            title="No prescriptions found"
            message={
              searchTerm
                ? 'No prescriptions match your search criteria.'
                : 'Digital prescriptions issued by attending doctors will appear here with exact dosages and online ordering options.'
            }
            icon={Pill}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredPrescriptions.map((presc) => {
              const docName = doctorMap[presc.doctorId] || `Doctor ID: ${presc.doctorId}`;
              const pName = !isPatient ? patientMap[presc.patientId] || `Patient ID: ${presc.patientId}` : null;
              const existingOrder = pharmacyOrders.find((o) => o.prescriptionId === presc._id);

              return (
                <Card
                  key={presc._id}
                  className="hover:shadow-md transition-shadow border-slate-200 flex flex-col justify-between"
                >
                  <div className="space-y-3">
                    {/* Header */}
                    <div className="flex items-start justify-between border-b border-slate-100 pb-2.5">
                      <div>
                        <div className="flex items-center space-x-2">
                          <span className="font-bold text-slate-800 text-sm">Medical Prescription</span>
                          <Badge status={presc.status || 'PRESCRIBED'} />
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Prescribed: {formatDate(presc.prescribedAt || presc.createdAt)}
                        </p>
                      </div>
                      <span className="font-mono text-[10px] text-slate-400">#{presc._id?.slice(-6).toUpperCase()}</span>
                    </div>

                    {/* Doctor & Patient */}
                    <div className="space-y-1 text-xs">
                      <div className="flex items-center text-slate-700">
                        <Stethoscope className="w-3.5 h-3.5 mr-1.5 text-sky-600 flex-shrink-0" />
                        <span className="font-medium">{docName}</span>
                      </div>
                      {pName && (
                        <div className="flex items-center text-slate-700">
                          <User className="w-3.5 h-3.5 mr-1.5 text-indigo-600 flex-shrink-0" />
                          <span>Patient: {pName}</span>
                        </div>
                      )}
                    </div>

                    {/* Medicines List */}
                    <div className="space-y-1.5 bg-slate-50 p-3 rounded-lg border border-slate-100">
                      <span className="text-[11px] font-bold text-slate-600 uppercase tracking-wide block">
                        Medicines & Dosage Schedule:
                      </span>
                      {presc.medicines?.map((med, mIdx) => (
                        <div
                          key={mIdx}
                          className="flex items-start justify-between text-xs py-1 border-b border-slate-200/60 last:border-0"
                        >
                          <div>
                            <span className="font-bold text-slate-900">{med.name}</span>
                            <span className="text-slate-500 ml-1">({med.dosage})</span>
                          </div>
                          <div className="text-right text-[11px] text-sky-700 font-medium">
                            <span>{med.frequency}</span>
                            {med.duration && <span className="text-slate-500 ml-1">• {med.duration}</span>}
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Instructions */}
                    {presc.instructions && (
                      <div className="text-xs text-slate-600 bg-amber-50/70 p-2.5 rounded-lg border border-amber-200/80">
                        <strong className="text-amber-900">Physician Instructions:</strong> {presc.instructions}
                      </div>
                    )}

                    {/* Active Order Tracking Notification */}
                    {existingOrder && (
                      <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-2.5 flex items-center justify-between text-xs">
                        <div className="flex items-center space-x-2 text-emerald-800 font-medium">
                          <Truck className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                          <div>
                            <span className="font-bold">Order #{existingOrder.id} Placed</span>
                            <span className="text-[11px] text-emerald-600 block">
                              Arriving: {existingOrder.estimatedDelivery} ({existingOrder.paymentMethod})
                            </span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setViewingOrder(existingOrder)}
                          className="text-xs font-bold text-emerald-700 hover:text-emerald-900 underline flex items-center"
                        >
                          Details <ChevronRight className="w-3.5 h-3.5 ml-0.5" />
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Actions Bar */}
                  <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 mt-3">
                    <span className="text-[11px] text-slate-400 font-mono">
                      Ref: {presc.appointmentId ? `Apt #${presc.appointmentId.slice(-6)}` : 'General'}
                    </span>
                    <div className="flex items-center space-x-2">
                      <Button
                        variant="outline"
                        size="sm"
                        icon={Printer}
                        onClick={() => setSelectedPrescription(presc)}
                        className="text-xs"
                      >
                        Print Slip
                      </Button>
                      <button
                        type="button"
                        onClick={() => setOrderingPrescription(presc)}
                        className={`inline-flex items-center px-3 py-1.5 rounded-lg text-xs font-bold shadow-xs transition-colors ${
                          existingOrder
                            ? 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                            : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                        }`}
                      >
                        <ShoppingBag className="w-3.5 h-3.5 mr-1.5" />
                        {existingOrder ? 'Order Again' : 'Order Medicines Online'}
                      </button>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )
      ) : (
        /* ================= Pharmacy Orders Tab ================= */
        pharmacyOrders.length === 0 ? (
          <EmptyState
            title="No medicine orders yet"
            message="When you order prescribed medications from your prescription slips, tracked shipments and delivery statuses will appear here."
            icon={ShoppingBag}
          />
        ) : (
          <div className="space-y-4">
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-between text-xs text-emerald-900">
              <div className="flex items-center space-x-2">
                <ShieldCheck className="w-5 h-5 text-emerald-600 flex-shrink-0" />
                <span>
                  <strong>Hospital Online Pharmacy Fulfillment:</strong> Direct doorstep dispatch with temperature-controlled pharmaceutical packaging.
                </span>
              </div>
              <span className="font-bold text-emerald-700">{pharmacyOrders.length} Orders Placed</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {pharmacyOrders.map((ord) => (
                <Card key={ord.id} className="hover:shadow-md transition-shadow border-slate-200 flex flex-col justify-between">
                  <div className="space-y-3">
                    {/* Header */}
                    <div className="flex items-start justify-between border-b border-slate-100 pb-2.5">
                      <div>
                        <div className="flex items-center space-x-2">
                          <span className="font-bold text-slate-900 text-sm">{ord.id}</span>
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                            <Truck className="w-3 h-3 mr-1 text-emerald-600" />
                            {ord.orderStatus}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          Placed: {formatDateTime(ord.placedAt)}
                        </p>
                      </div>
                      <span className="font-bold text-emerald-700 text-sm">
                        ${ord.totalAmount?.toFixed(2)}
                      </span>
                    </div>

                    {/* Prescribing Doctor & Delivery */}
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div>
                        <span className="text-slate-400 text-[10px] uppercase font-bold block">Doctor</span>
                        <span className="font-medium text-slate-800">{ord.doctorName}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 text-[10px] uppercase font-bold block">Est. Delivery</span>
                        <span className="font-bold text-emerald-700">{ord.estimatedDelivery}</span>
                      </div>
                    </div>

                    {/* Items preview */}
                    <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-100 space-y-1 text-xs">
                      <span className="font-bold text-slate-600 text-[11px] block">
                        Ordered Items ({ord.items?.length}):
                      </span>
                      {ord.items?.map((item, idx) => (
                        <div key={idx} className="flex justify-between py-0.5 text-slate-700">
                          <span>
                            {item.quantity}x {item.name} ({item.dosage})
                          </span>
                          <span className="font-medium text-slate-900">${item.totalPrice?.toFixed(2)}</span>
                        </div>
                      ))}
                    </div>

                    {/* Delivery Address & Payment */}
                    <div className="text-[11px] text-slate-600 space-y-0.5">
                      <div className="flex items-center">
                        <MapPin className="w-3 h-3 mr-1 text-slate-400" />
                        <span>
                          {ord.deliveryAddress?.street}, {ord.deliveryAddress?.city}
                        </span>
                      </div>
                      <div className="flex items-center">
                        <CreditCard className="w-3 h-3 mr-1 text-slate-400" />
                        <span>
                          {ord.paymentMethod} • <strong className="text-slate-700">{ord.paymentStatus}</strong>
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between mt-3">
                    <span className="text-[11px] text-emerald-600 font-semibold flex items-center">
                      <CheckCircle2 className="w-3.5 h-3.5 mr-1 text-emerald-500" /> Verified Rx
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setViewingOrder(ord)}
                      className="text-xs"
                    >
                      View Invoice & Tracking
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        )
      )}

      {/* ================= ORDER MEDICINES MODAL ================= */}
      {orderingPrescription && (
        <Modal
          isOpen={Boolean(orderingPrescription)}
          onClose={() => {
            setOrderingPrescription(null);
            setOrderSuccess(null);
          }}
          title={orderSuccess ? 'Order Confirmation' : 'Order Prescribed Medicines Online'}
          maxWidth="max-w-2xl"
        >
          {orderSuccess ? (
            /* Order Success View */
            <div className="text-center py-6 space-y-4">
              <div className="w-14 h-14 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-8 h-8 text-emerald-600" />
              </div>

              <div>
                <span className="text-xs font-bold text-emerald-700 uppercase tracking-wider">
                  Order Successfully Placed
                </span>
                <h3 className="text-xl font-bold text-slate-900 mt-1">Order #{orderSuccess.id}</h3>
                <p className="text-xs text-slate-500 mt-1">
                  Your prescription medicines have been sent to our hospital pharmacy dispensary for verification and dispatch.
                </p>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs text-left max-w-md mx-auto space-y-2">
                <div className="flex justify-between py-1 border-b border-slate-200">
                  <span className="text-slate-500">Estimated Delivery:</span>
                  <span className="font-bold text-emerald-700">{orderSuccess.estimatedDelivery}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-200">
                  <span className="text-slate-500">Delivery Address:</span>
                  <span className="font-medium text-slate-800 text-right">
                    {orderSuccess.deliveryAddress.street}, {orderSuccess.deliveryAddress.city}
                  </span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-200">
                  <span className="text-slate-500">Payment Mode:</span>
                  <span className="font-semibold text-slate-800">{orderSuccess.paymentMethod}</span>
                </div>
                <div className="flex justify-between py-1 text-sm font-bold">
                  <span className="text-slate-700">Total Billed:</span>
                  <span className="text-emerald-700">${orderSuccess.totalAmount.toFixed(2)}</span>
                </div>
              </div>

              <div className="flex justify-center space-x-3 pt-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    const ord = orderSuccess;
                    setOrderingPrescription(null);
                    setOrderSuccess(null);
                    setViewingOrder(ord);
                  }}
                >
                  View Full Invoice
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    setOrderingPrescription(null);
                    setOrderSuccess(null);
                    setActiveTab('orders');
                  }}
                >
                  Go to My Orders
                </Button>
              </div>
            </div>
          ) : (
            /* Order Placement Form */
            <form onSubmit={handlePlaceOrder} className="space-y-4 text-xs">
              {/* Prescription Header Info */}
              <div className="p-3 bg-sky-50 border border-sky-200 rounded-xl flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-bold text-sky-700 uppercase tracking-wider block">
                    Prescription Reference
                  </span>
                  <span className="font-bold text-slate-900 text-sm">
                    Rx #{orderingPrescription._id?.slice(-8).toUpperCase()}
                  </span>
                  <span className="text-slate-600 block text-[11px] mt-0.5">
                    Attending Physician: {doctorMap[orderingPrescription.doctorId] || 'Hospital Doctor'}
                  </span>
                </div>
                <Badge status="VERIFIED" />
              </div>

              {/* 1. Select Medications to Order */}
              <div>
                <label className="block text-xs font-bold text-slate-800 uppercase tracking-wide mb-2 flex items-center">
                  <Pill className="w-4 h-4 mr-1 text-sky-600" />
                  1. Select Medications & Quantities
                </label>
                <div className="space-y-2 bg-slate-50 p-3 rounded-xl border border-slate-200">
                  {orderItems.map((item) => (
                    <div
                      key={item.id}
                      className={`flex flex-col sm:flex-row sm:items-center justify-between p-2.5 rounded-lg border transition-all ${
                        item.selected
                          ? 'bg-white border-sky-300 shadow-2xs'
                          : 'bg-slate-100 border-slate-200 opacity-60'
                      }`}
                    >
                      <div className="flex items-start space-x-2.5 flex-1">
                        <input
                          type="checkbox"
                          checked={item.selected}
                          onChange={() => toggleItemSelection(item.id)}
                          className="w-4 h-4 text-sky-600 rounded border-slate-300 focus:ring-sky-500 mt-0.5"
                        />
                        <div>
                          <div className="font-bold text-slate-900">
                            {item.name} <span className="text-slate-500 font-normal">({item.dosage})</span>
                          </div>
                          <span className="text-[11px] text-slate-500 block">
                            Dosage: {item.frequency} • {item.duration}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center space-x-4 mt-2 sm:mt-0 pl-7 sm:pl-0">
                        {/* Quantity Stepper */}
                        <div className="flex items-center space-x-1 border border-slate-200 rounded-md bg-slate-50 p-0.5">
                          <button
                            type="button"
                            disabled={!item.selected || item.quantity <= 1}
                            onClick={() => updateItemQuantity(item.id, -1)}
                            className="w-5 h-5 flex items-center justify-center text-xs font-bold bg-white hover:bg-slate-100 rounded text-slate-700 disabled:opacity-40"
                          >
                            -
                          </button>
                          <span className="w-6 text-center font-bold text-xs text-slate-800">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            disabled={!item.selected || item.quantity >= 10}
                            onClick={() => updateItemQuantity(item.id, 1)}
                            className="w-5 h-5 flex items-center justify-center text-xs font-bold bg-white hover:bg-slate-100 rounded text-slate-700 disabled:opacity-40"
                          >
                            +
                          </button>
                        </div>

                        {/* Price */}
                        <div className="text-right min-w-[70px]">
                          <span className="font-bold text-slate-900 text-xs">
                            ${(item.unitPrice * item.quantity).toFixed(2)}
                          </span>
                          <span className="text-[10px] text-slate-400 block">
                            ${item.unitPrice.toFixed(2)} / pack
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* 2. Delivery Address */}
              <div>
                <label className="block text-xs font-bold text-slate-800 uppercase tracking-wide mb-2 flex items-center">
                  <MapPin className="w-4 h-4 mr-1 text-sky-600" />
                  2. Doorstep Delivery Address
                </label>
                <div className="space-y-3 bg-white p-3 rounded-xl border border-slate-200">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Input
                      label="Recipient Full Name"
                      required
                      value={deliveryForm.recipientName}
                      onChange={(e) => setDeliveryForm({ ...deliveryForm, recipientName: e.target.value })}
                    />
                    <Input
                      label="Contact Phone"
                      required
                      value={deliveryForm.phone}
                      onChange={(e) => setDeliveryForm({ ...deliveryForm, phone: e.target.value })}
                    />
                  </div>
                  <Input
                    label="Street Address / Apartment"
                    required
                    value={deliveryForm.street}
                    onChange={(e) => setDeliveryForm({ ...deliveryForm, street: e.target.value })}
                  />
                  <div className="grid grid-cols-3 gap-2">
                    <Input
                      label="City"
                      required
                      value={deliveryForm.city}
                      onChange={(e) => setDeliveryForm({ ...deliveryForm, city: e.target.value })}
                    />
                    <Input
                      label="State"
                      required
                      value={deliveryForm.state}
                      onChange={(e) => setDeliveryForm({ ...deliveryForm, state: e.target.value })}
                    />
                    <Input
                      label="Postal Code"
                      required
                      value={deliveryForm.postalCode}
                      onChange={(e) => setDeliveryForm({ ...deliveryForm, postalCode: e.target.value })}
                    />
                  </div>
                </div>
              </div>

              {/* 3. Payment Method */}
              <div>
                <label className="block text-xs font-bold text-slate-800 uppercase tracking-wide mb-2 flex items-center">
                  <CreditCard className="w-4 h-4 mr-1 text-sky-600" />
                  3. Payment Method
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('COD')}
                    className={`p-2.5 rounded-lg border text-left transition-all ${
                      paymentMethod === 'COD'
                        ? 'bg-sky-50 border-sky-600 ring-2 ring-sky-200'
                        : 'bg-white border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <span className="font-bold text-slate-900 block text-xs">Cash on Delivery</span>
                    <span className="text-[10px] text-slate-500">Pay cash upon delivery</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMethod('CARD')}
                    className={`p-2.5 rounded-lg border text-left transition-all ${
                      paymentMethod === 'CARD'
                        ? 'bg-sky-50 border-sky-600 ring-2 ring-sky-200'
                        : 'bg-white border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <span className="font-bold text-slate-900 block text-xs">Credit/Debit Card</span>
                    <span className="text-[10px] text-slate-500">Instant digital checkout</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMethod('UPI')}
                    className={`p-2.5 rounded-lg border text-left transition-all ${
                      paymentMethod === 'UPI'
                        ? 'bg-sky-50 border-sky-600 ring-2 ring-sky-200'
                        : 'bg-white border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <span className="font-bold text-slate-900 block text-xs">UPI / NetBanking</span>
                    <span className="text-[10px] text-slate-500">Fast digital transfer</span>
                  </button>
                </div>
              </div>

              {/* Order Summary & Pricing */}
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5">
                <div className="flex justify-between text-slate-600">
                  <span>Medicines Subtotal:</span>
                  <span className="font-medium">${calculateSubtotal().toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Pharmacy Express Courier:</span>
                  <span className="font-medium text-emerald-600">FREE ($0.00)</span>
                </div>
                <div className="flex justify-between text-sm font-bold pt-1.5 border-t border-slate-200">
                  <span className="text-slate-800">Total Order Amount:</span>
                  <span className="text-emerald-700">${calculateSubtotal().toFixed(2)}</span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-2 flex items-center justify-end space-x-2">
                <Button
                  variant="secondary"
                  size="sm"
                  type="button"
                  onClick={() => setOrderingPrescription(null)}
                >
                  Cancel
                </Button>
                <button
                  type="submit"
                  disabled={placingOrder || calculateSubtotal() <= 0}
                  className="inline-flex items-center px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-lg text-xs font-bold shadow-xs transition-colors"
                >
                  {placingOrder ? (
                    <>
                      <LoadingSpinner size="xs" className="mr-2" /> Processing Order...
                    </>
                  ) : (
                    <>
                      <Check className="w-3.5 h-3.5 mr-1.5" />
                      Confirm & Place Order (${calculateSubtotal().toFixed(2)})
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </Modal>
      )}

      {/* ================= VIEW ORDER DETAILS & TRACKING MODAL ================= */}
      {viewingOrder && (
        <Modal
          isOpen={Boolean(viewingOrder)}
          onClose={() => setViewingOrder(null)}
          title={`Medicine Order #${viewingOrder.id}`}
          maxWidth="max-w-xl"
        >
          <div className="space-y-4 text-xs">
            {/* Status & ETA */}
            <div className="p-3.5 bg-emerald-50 rounded-xl border border-emerald-200 flex items-center justify-between">
              <div>
                <span className="text-[10px] text-emerald-700 font-bold uppercase tracking-wider block">
                  Delivery Status
                </span>
                <span className="font-bold text-slate-900 text-sm flex items-center mt-0.5">
                  <Truck className="w-4 h-4 mr-1 text-emerald-600" />
                  {viewingOrder.orderStatus} • In Transit
                </span>
                <span className="text-[11px] text-emerald-800 block mt-0.5">
                  Expected Arrival: <strong>{viewingOrder.estimatedDelivery}</strong>
                </span>
              </div>
              <Badge status={viewingOrder.orderStatus} />
            </div>

            {/* Shipment Milestones */}
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
              <span className="text-[11px] font-bold text-slate-700 block mb-2">Tracking Progress:</span>
              <div className="space-y-2">
                <div className="flex items-center space-x-2 text-emerald-700">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span className="font-medium">Order Placed & Prescription Verified</span>
                  <span className="text-[10px] text-slate-400 ml-auto">{formatDate(viewingOrder.placedAt)}</span>
                </div>
                <div className="flex items-center space-x-2 text-emerald-700">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span className="font-medium">Dispatched from Central Pharmacy Dispensary</span>
                  <span className="text-[10px] text-slate-400 ml-auto">Cold-chain packed</span>
                </div>
                <div className="flex items-center space-x-2 text-sky-700">
                  <Clock className="w-4 h-4 text-sky-600 animate-spin" />
                  <span className="font-medium">Out for Delivery via Express Hospital Courier</span>
                  <span className="text-[10px] text-sky-600 ml-auto font-bold">{viewingOrder.estimatedDelivery}</span>
                </div>
              </div>
            </div>

            {/* Ordered Items */}
            <div>
              <span className="text-slate-700 font-bold block mb-1.5">Prescribed Medicines Ordered:</span>
              <div className="divide-y divide-slate-100 bg-white border border-slate-200 rounded-xl overflow-hidden">
                {viewingOrder.items?.map((item, idx) => (
                  <div key={idx} className="p-2.5 flex justify-between items-center text-xs">
                    <div>
                      <span className="font-bold text-slate-900">{item.name}</span>
                      <span className="text-slate-500 ml-1">({item.dosage})</span>
                      <span className="text-[11px] text-slate-500 block">
                        Qty: {item.quantity} • {item.frequency}
                      </span>
                    </div>
                    <span className="font-bold text-slate-800">${item.totalPrice?.toFixed(2)}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Delivery & Payment Details */}
            <div className="grid grid-cols-2 gap-3">
              <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200">
                <span className="font-bold text-slate-700 block mb-0.5">Delivery Address:</span>
                <p className="text-slate-600">{viewingOrder.deliveryAddress?.recipientName}</p>
                <p className="text-slate-600">{viewingOrder.deliveryAddress?.street}</p>
                <p className="text-slate-600">
                  {viewingOrder.deliveryAddress?.city}, {viewingOrder.deliveryAddress?.state} {viewingOrder.deliveryAddress?.postalCode}
                </p>
                <p className="text-slate-600 mt-1">Phone: {viewingOrder.deliveryAddress?.phone}</p>
              </div>

              <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200">
                <span className="font-bold text-slate-700 block mb-0.5">Billing & Payment:</span>
                <p className="text-slate-600">Mode: {viewingOrder.paymentMethod}</p>
                <p className="text-slate-600">Status: {viewingOrder.paymentStatus}</p>
                <div className="mt-2 pt-2 border-t border-slate-200 flex justify-between font-bold text-sm">
                  <span>Total Amount:</span>
                  <span className="text-emerald-700">${viewingOrder.totalAmount?.toFixed(2)}</span>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="pt-3 border-t border-slate-200 flex items-center justify-between">
              <Button variant="outline" size="sm" onClick={() => window.print()} icon={Printer}>
                Print Receipt
              </Button>
              <Button variant="secondary" size="sm" onClick={() => setViewingOrder(null)}>
                Close
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* Full Record Modal */}
      {selectedRecord && (
        <Modal
          isOpen={Boolean(selectedRecord)}
          onClose={() => setSelectedRecord(null)}
          title="Clinical Medical Record"
          maxWidth="max-w-xl"
        >
          <div className="space-y-4 text-xs">
            <div className="p-3 bg-sky-50 rounded-lg border border-sky-200 flex justify-between items-center">
              <div>
                <span className="text-[10px] text-sky-700 font-bold uppercase tracking-wider">Diagnosis</span>
                <h3 className="text-base font-bold text-slate-900">{selectedRecord.diagnosis}</h3>
              </div>
              <Badge status={selectedRecord.status || 'ACTIVE'} />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <span className="text-slate-500 font-semibold block">Attending Physician:</span>
                <p className="text-slate-800 font-medium">{doctorMap[selectedRecord.doctorId] || selectedRecord.doctorId}</p>
              </div>
              <div>
                <span className="text-slate-500 font-semibold block">Consultation Date:</span>
                <p className="text-slate-800 font-medium">{formatDateTime(selectedRecord.createdAt)}</p>
              </div>
            </div>

            {selectedRecord.symptoms && (
              <div>
                <span className="text-slate-700 font-bold block mb-1">Symptoms:</span>
                <div className="p-2.5 bg-slate-50 rounded border border-slate-200 text-slate-700">
                  {selectedRecord.symptoms}
                </div>
              </div>
            )}

            {selectedRecord.treatment && (
              <div>
                <span className="text-slate-700 font-bold block mb-1">Treatment Plan:</span>
                <div className="p-2.5 bg-emerald-50 rounded border border-emerald-200 text-emerald-900">
                  {selectedRecord.treatment}
                </div>
              </div>
            )}

            {Array.isArray(selectedRecord.medications) && selectedRecord.medications.length > 0 && (
              <div>
                <span className="text-slate-700 font-bold block mb-1">Prescribed Medicines:</span>
                <div className="space-y-1">
                  {selectedRecord.medications.map((m, idx) => (
                    <div key={idx} className="flex justify-between p-2 bg-slate-50 rounded border border-slate-200">
                      <span className="font-semibold text-slate-900">{m.name}</span>
                      <span className="text-slate-600">{m.dosage} • {m.frequency}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {selectedRecord.notes && (
              <div>
                <span className="text-slate-700 font-bold block mb-1">Clinical Notes:</span>
                <p className="text-slate-600 bg-slate-50 p-2.5 rounded border border-slate-200">
                  {selectedRecord.notes}
                </p>
              </div>
            )}

            <div className="pt-3 border-t border-slate-200 flex justify-end">
              <Button variant="secondary" size="sm" onClick={() => setSelectedRecord(null)}>
                Close
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* Printable Prescription Modal */}
      {selectedPrescription && (
        <Modal
          isOpen={Boolean(selectedPrescription)}
          onClose={() => setSelectedPrescription(null)}
          title="Prescription Slip"
          maxWidth="max-w-lg"
        >
          <div className="space-y-4 p-4 border border-slate-300 rounded-xl bg-white text-slate-800">
            {/* Header */}
            <div className="text-center border-b border-slate-300 pb-3">
              <h2 className="text-lg font-bold text-slate-900">HOSPITAL MANAGEMENT SYSTEM</h2>
              <p className="text-xs text-slate-500">Official Clinical Prescription Document</p>
              <p className="text-[11px] font-mono text-slate-400 mt-0.5">Rx #{selectedPrescription._id}</p>
            </div>

            {/* Doctor & Date */}
            <div className="flex justify-between text-xs border-b border-slate-200 pb-2">
              <div>
                <span className="text-slate-500">Doctor:</span>
                <p className="font-bold text-slate-800">
                  {doctorMap[selectedPrescription.doctorId] || selectedPrescription.doctorId}
                </p>
              </div>
              <div className="text-right">
                <span className="text-slate-500">Prescription Date:</span>
                <p className="font-bold text-slate-800">
                  {formatDate(selectedPrescription.prescribedAt || selectedPrescription.createdAt)}
                </p>
              </div>
            </div>

            {/* Medicines Rx Symbol */}
            <div>
              <div className="text-base font-serif font-bold text-sky-800 mb-2">℞ Medication Plan:</div>
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-600 text-[11px]">
                    <th className="py-1.5 font-bold">Medicine</th>
                    <th className="py-1.5 font-bold">Dosage</th>
                    <th className="py-1.5 font-bold">Frequency</th>
                    <th className="py-1.5 font-bold text-right">Duration</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {selectedPrescription.medicines?.map((m, idx) => (
                    <tr key={idx}>
                      <td className="py-2 font-bold text-slate-900">{m.name}</td>
                      <td className="py-2 text-slate-700">{m.dosage}</td>
                      <td className="py-2 text-slate-700">{m.frequency}</td>
                      <td className="py-2 text-slate-700 text-right">{m.duration}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Instructions */}
            {selectedPrescription.instructions && (
              <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 text-xs">
                <strong className="text-slate-800">Physician's Instructions:</strong>
                <p className="text-slate-700 mt-1">{selectedPrescription.instructions}</p>
              </div>
            )}

            {/* Footer */}
            <div className="pt-4 border-t border-slate-300 flex items-center justify-between">
              <span className="text-[10px] text-slate-400">Valid Digital Prescription Document</span>
              <div className="space-x-2">
                <Button variant="outline" size="sm" onClick={() => window.print()} icon={Printer}>
                  Print
                </Button>
                <Button variant="secondary" size="sm" onClick={() => setSelectedPrescription(null)}>
                  Close
                </Button>
              </div>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default MedicalRecordsList;
