import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { billingApi } from '../../api/billing.api';
import Card from '../../components/ui/Card';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorState from '../../components/common/ErrorState';
import {
  ArrowLeft,
  Receipt,
  CreditCard,
  CheckCircle,
  Calendar,
  User,
  Printer,
} from 'lucide-react';
import { formatDate, formatCurrency, formatDateTime } from '../../utils/formatters';

export const BillDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const canMarkPaid = ['ADMIN', 'RECEPTIONIST'].includes(user?.role?.toUpperCase());
  const [bill, setBill] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [updating, setUpdating] = useState(false);

  const fetchBillDetails = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await billingApi.getBillById(id);
      setBill(response.data || response);
    } catch (err) {
      setError(err.userMessage || 'Failed to load billing invoice');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBillDetails();
  }, [id]);

  const handleUpdateStatus = async (newStatus) => {
    setUpdating(true);
    try {
      const updated = await billingApi.updateBillStatus(id, newStatus);
      setBill(updated.data || updated);
    } catch (err) {
      alert(err.userMessage || 'Failed to update payment status');
    } finally {
      setUpdating(false);
    }
  };

  if (loading) {
    return <LoadingSpinner message="Loading invoice..." size="lg" className="min-h-[400px]" />;
  }

  if (error || !bill) {
    return (
      <div className="space-y-4">
        <Button variant="ghost" size="sm" onClick={() => navigate(-1)} icon={ArrowLeft}>
          Back
        </Button>
        <ErrorState message={error || 'Invoice not found'} onRetry={fetchBillDetails} />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center space-x-3">
          <Button variant="ghost" size="sm" onClick={() => navigate(-1)} icon={ArrowLeft}>
            Back
          </Button>
          <div>
            <div className="flex items-center space-x-2">
              <h1 className="text-2xl font-bold text-slate-800">Invoice Details</h1>
              <Badge status={bill.paymentStatus} />
            </div>
            <p className="text-xs text-slate-500 font-mono mt-0.5">Invoice ID: {bill._id}</p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          {bill.paymentStatus !== 'PAID' && canMarkPaid && (
            <Button
              variant="primary"
              size="sm"
              loading={updating}
              onClick={() => handleUpdateStatus('PAID')}
              className="bg-emerald-600 hover:bg-emerald-700"
            >
              Mark Paid
            </Button>
          )}
          {bill.paymentStatus !== 'PAID' && !canMarkPaid && (
            <span className="text-xs font-medium text-amber-700 bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-lg">
              Payment Pending (Cashier Only)
            </span>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={() => window.print()}
            icon={Printer}
          >
            Print
          </Button>
        </div>
      </div>

      {/* Invoice Card */}
      <Card className="p-8 shadow-sm">
        {/* Hospital Branding Header */}
        <div className="flex justify-between items-start pb-6 border-b border-slate-200">
          <div>
            <h2 className="text-xl font-bold text-slate-900">MediFlow Hospital</h2>
            <p className="text-xs text-slate-500 mt-1">Official Medical Bill & Payment Receipt</p>
          </div>
          <div className="text-right text-xs">
            <p className="font-semibold text-slate-800">Date Issued:</p>
            <p className="text-slate-600">{formatDate(bill.createdAt)}</p>
          </div>
        </div>

        {/* References Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 py-6 border-b border-slate-200 text-xs">
          <div>
            <span className="text-slate-500 block mb-1">Billed To (Patient ID):</span>
            <span className="font-mono font-medium text-slate-800 break-all">{bill.patientId}</span>
          </div>
          <div>
            <span className="text-slate-500 block mb-1">Physician ID:</span>
            <span className="font-mono font-medium text-slate-800 break-all">{bill.doctorId}</span>
          </div>
          <div>
            <span className="text-slate-500 block mb-1">Appointment ID:</span>
            <span className="font-mono font-medium text-slate-800 break-all">{bill.appointmentId}</span>
          </div>
        </div>

        {/* Itemized Table */}
        <div className="py-6">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 text-slate-600 uppercase text-[10px] tracking-wider">
              <tr>
                <th className="py-2.5">Item Description</th>
                <th className="py-2.5 text-center">Qty</th>
                <th className="py-2.5 text-right">Unit Price</th>
                <th className="py-2.5 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {bill.items?.map((item, idx) => (
                <tr key={idx}>
                  <td className="py-3 font-medium text-slate-800">{item.description}</td>
                  <td className="py-3 text-center text-slate-600">{item.quantity}</td>
                  <td className="py-3 text-right text-slate-600">{formatCurrency(item.price)}</td>
                  <td className="py-3 text-right font-semibold text-slate-800">
                    {formatCurrency(item.quantity * item.price)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Financial Summary */}
        <div className="pt-4 border-t border-slate-200 flex justify-end">
          <div className="w-64 space-y-2 text-xs">
            <div className="flex justify-between text-slate-600">
              <span>Subtotal:</span>
              <span className="font-semibold text-slate-800">{formatCurrency(bill.subtotal)}</span>
            </div>
            {bill.discount > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Discount:</span>
                <span>-{formatCurrency(bill.discount)}</span>
              </div>
            )}
            {bill.tax > 0 && (
              <div className="flex justify-between text-slate-600">
                <span>Tax:</span>
                <span>+{formatCurrency(bill.tax)}</span>
              </div>
            )}
            <div className="flex justify-between pt-2 border-t border-slate-200 text-base font-bold text-slate-900">
              <span>Total Amount:</span>
              <span className="text-sky-700">{formatCurrency(bill.totalAmount)}</span>
            </div>
            <div className="flex justify-between pt-2 text-[11px] text-slate-500">
              <span>Payment Method:</span>
              <span className="font-medium text-slate-700">{bill.paymentMethod || 'CARD'}</span>
            </div>
          </div>
        </div>

        {bill.notes && (
          <div className="mt-8 pt-4 border-t border-slate-100 text-xs text-slate-500">
            <span className="font-medium text-slate-700">Notes:</span> {bill.notes}
          </div>
        )}
      </Card>
    </div>
  );
};

export default BillDetails;
