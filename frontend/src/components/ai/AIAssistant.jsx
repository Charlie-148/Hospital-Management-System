import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { useAIChat } from '../../context/AIChatContext';
import { appointmentsApi } from '../../api/appointments.api';
import {
  Sparkles,
  X,
  Send,
  Bot,
  User,
  RotateCcw,
  AlertCircle,
  ShieldAlert,
  Loader2,
  Calendar,
  UserCheck,
  Phone,
  ArrowRight,
  Stethoscope,
  Minimize2,
  MapPin,
  Clock,
  CheckCircle2,
  Award,
  RefreshCw,
  ChevronRight,
  Check,
} from 'lucide-react';
import { formatDate, formatDateTime } from '../../utils/formatters';

export const AIAssistant = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const {
    isOpen,
    messages,
    loading,
    error,
    toggleOpen,
    closeChat,
    sendMessage,
    clearChat,
  } = useAIChat();

  const [input, setInput] = useState('');
  const messagesEndRef = useRef(null);
  const textareaRef = useRef(null);

  // Booking Flow State for Selected Doctor
  const [bookingDoctor, setBookingDoctor] = useState(null);
  const [selectedDate, setSelectedDate] = useState(() => {
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  });
  const [slots, setSlots] = useState([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [slotsError, setSlotsError] = useState(null);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [bookingReason, setBookingReason] = useState('Consultation via AI Assistant recommendation');
  const [bookingSubmitting, setBookingSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState(null);
  const [bookingSuccess, setBookingSuccess] = useState(null);
  const [step, setStep] = useState('select'); // 'select' | 'confirm' | 'success'

  // Auto-scroll to bottom of messages container
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isOpen && !bookingDoctor) {
      scrollToBottom();
      const timer = setTimeout(() => {
        textareaRef.current?.focus();
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [isOpen, messages, loading, bookingDoctor]);

  // Fetch real availability slots when bookingDoctor or selectedDate changes
  const fetchAvailability = async (doctorId, date) => {
    if (!doctorId) return;
    setSlotsLoading(true);
    setSlotsError(null);
    setSelectedSlot(null);
    try {
      const response = await appointmentsApi.getDoctorAvailability(doctorId, date);
      const data = response?.data || response || {};
      const slotList = Array.isArray(data.slots) ? data.slots : [];
      setSlots(slotList);
      if (slotList.length === 0 || data.isAvailable === false) {
        setSlotsError('This doctor has no open appointment slots on this date.');
      }
    } catch (err) {
      console.warn('Failed to fetch doctor availability:', err);
      // Fallback standard slots if endpoint error
      setSlotsError('Could not load real-time slots. Please try another date or refresh.');
    } finally {
      setSlotsLoading(false);
    }
  };

  useEffect(() => {
    if (bookingDoctor) {
      fetchAvailability(bookingDoctor.doctorId || bookingDoctor.id || bookingDoctor._id, selectedDate);
    }
  }, [bookingDoctor, selectedDate]);

  const handleSend = (e) => {
    e?.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || loading) return;

    setInput('');
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
    sendMessage(trimmed);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleTextareaChange = (e) => {
    setInput(e.target.value);
    e.target.style.height = 'auto';
    e.target.style.height = `${Math.min(e.target.scrollHeight, 140)}px`;
  };

  // Doctor Action Handlers
  const handleViewDoctorProfile = (doc) => {
    const docId = doc.doctorId || doc.id || doc._id;
    navigate(`/doctors/${docId}`);
  };

  const handleStartBooking = (doc) => {
    setBookingDoctor(doc);
    setStep('select');
    setBookingError(null);
    setBookingSuccess(null);
    setSelectedSlot(null);
  };

  const handleCloseBooking = () => {
    setBookingDoctor(null);
    setBookingSuccess(null);
    setBookingError(null);
    setStep('select');
  };

  const handleConfirmAppointment = async () => {
    if (!bookingDoctor || !selectedSlot) return;

    setBookingSubmitting(true);
    setBookingError(null);

    try {
      const patientId = user?.id || user?._id;
      const doctorId = bookingDoctor.doctorId || bookingDoctor.id || bookingDoctor._id;

      if (!patientId) {
        throw new Error('Please log in again to book an appointment.');
      }

      const payload = {
        patientId,
        doctorId,
        scheduledAt: selectedSlot.scheduledAt,
        reason: bookingReason || 'Consultation via AI Assistant recommendation',
        notes: `Booked via HMS AI Clinical Assistant for ${bookingDoctor.specialization}`,
      };

      const response = await appointmentsApi.createAppointment(payload);
      const appointment = response?.data || response;

      setBookingSuccess({
        appointmentId: appointment?._id || appointment?.id || 'APPT-' + Date.now().toString().slice(-6),
        doctorName: bookingDoctor.name,
        specialty: bookingDoctor.specialization,
        date: selectedDate,
        time: selectedSlot.time,
        scheduledAt: selectedSlot.scheduledAt,
      });
      setStep('success');
    } catch (err) {
      console.error('Appointment booking error:', err);
      const status = err.response?.status;
      if (status === 409) {
        setBookingError('This slot is no longer available. Please select another time.');
        fetchAvailability(bookingDoctor.doctorId || bookingDoctor.id || bookingDoctor._id, selectedDate);
      } else if (status === 403) {
        setBookingError('This doctor is currently unavailable. Please choose another available doctor.');
      } else if (status === 401) {
        setBookingError('Please log in again to book an appointment.');
      } else {
        setBookingError(err.userMessage || 'We could not book the appointment right now. Please try again.');
      }
    } finally {
      setBookingSubmitting(false);
    }
  };

  return (
    <>
      {/* Floating Action Button (When closed / minimized) */}
      {!isOpen && (
        <aside className="fixed bottom-6 right-6 z-50 flex items-center">
          <button
            type="button"
            onClick={toggleOpen}
            aria-label="Open HMS AI Assistant"
            className="group relative flex items-center gap-3 px-5 py-3.5 rounded-full bg-gradient-to-r from-sky-600 via-indigo-600 to-indigo-700 text-white shadow-2xl hover:shadow-indigo-500/40 hover:scale-105 active:scale-95 transition-all duration-200 focus:outline-none focus:ring-4 focus:ring-sky-300"
          >
            <div className="relative">
              <Sparkles className="w-5 h-5 animate-pulse text-amber-300" />
              <span className="absolute -inset-1 rounded-full bg-sky-300 opacity-40 group-hover:opacity-75 animate-ping pointer-events-none" />
            </div>
            <span className="text-sm font-bold tracking-wide">AI Assistant</span>
          </button>
        </aside>
      )}

      {/* Large Right-Side AI Assistant Panel */}
      {isOpen && (
        <aside
          role="dialog"
          aria-modal="false"
          aria-label="HMS AI Assistant Panel"
          className="fixed top-4 sm:top-6 right-3 sm:right-6 z-50 w-[calc(100vw-1.5rem)] sm:w-[420px] md:w-[450px] h-[calc(100vh-2rem)] sm:h-[calc(100vh-3rem)] max-h-[90vh] bg-white rounded-2xl shadow-2xl border border-slate-200/90 flex flex-col overflow-hidden animate-in fade-in slide-in-from-right-5 duration-200"
        >
          {/* Header (18-20px typography) */}
          <header className="bg-gradient-to-r from-sky-700 via-indigo-700 to-indigo-800 text-white px-5 py-4 flex items-center justify-between flex-shrink-0 shadow-md">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-xl bg-white/15 backdrop-blur-md border border-white/20 flex items-center justify-center text-sky-200 shadow-inner">
                <Bot className="w-6 h-6 text-sky-100" />
              </div>
              <div>
                <div className="flex items-center space-x-2">
                  <h2 className="text-lg sm:text-xl font-bold tracking-tight text-white">HMS AI Assistant</h2>
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/25 text-emerald-200 border border-emerald-400/30">
                    Online
                  </span>
                </div>
                <p className="text-xs text-sky-100/90">Clinical triage & live doctor consultations</p>
              </div>
            </div>

            <div className="flex items-center space-x-1">
              <button
                type="button"
                onClick={clearChat}
                title="Reset conversation"
                aria-label="Reset conversation"
                className="p-2 rounded-lg text-sky-200 hover:text-white hover:bg-white/15 transition-colors focus:outline-none focus:ring-2 focus:ring-white/40"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={closeChat}
                title="Minimize assistant"
                aria-label="Minimize AI Assistant"
                className="p-2 rounded-lg text-sky-200 hover:text-white hover:bg-white/15 transition-colors focus:outline-none focus:ring-2 focus:ring-white/40"
              >
                <Minimize2 className="w-4 h-4" />
              </button>
            </div>
          </header>

          {/* Safety Notice Subheader */}
          <div className="bg-amber-50 border-b border-amber-200/70 px-4 py-2 flex items-center space-x-2 text-xs text-amber-900 flex-shrink-0 font-medium">
            <ShieldAlert className="w-4 h-4 text-amber-700 flex-shrink-0" />
            <span className="truncate">Informational guidance • Doctor recommendations from live database • Non-diagnostic</span>
          </div>

          {/* Main Content Area: Either Chat or Doctor Appointment Booking Flow */}
          {!bookingDoctor ? (
            /* Normal Chat Messages */
            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5 bg-slate-50 text-base leading-relaxed">
              {messages.map((msg) => {
                const isUser = msg.sender === 'user';
                const hasRecommendations = Array.isArray(msg.recommendations) && msg.recommendations.length > 0;

                return (
                  <div
                    key={msg.id}
                    className={`flex items-end gap-2.5 ${
                      isUser ? 'justify-end' : 'justify-start'
                    }`}
                  >
                    {!isUser && (
                      <div className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center flex-shrink-0 mb-1 shadow-xs">
                        <Bot className="w-5 h-5" />
                      </div>
                    )}

                    <div
                      className={`max-w-[88%] rounded-2xl px-4 py-3.5 shadow-xs text-base leading-relaxed ${
                        isUser
                          ? 'bg-sky-600 text-white rounded-br-xs'
                          : msg.isError
                          ? 'bg-rose-50 border border-rose-200 text-rose-900 rounded-bl-xs'
                          : msg.isEmergency
                          ? 'bg-rose-50 border-2 border-rose-400 text-rose-900 rounded-bl-xs'
                          : 'bg-white border border-slate-200 text-slate-800 rounded-bl-xs'
                      }`}
                    >
                      {/* Emergency Alert Tag */}
                      {msg.isEmergency && (
                        <div className="mb-3 p-3 bg-rose-100/90 border border-rose-300 rounded-xl text-rose-900">
                          <div className="flex items-center space-x-1.5 font-bold text-sm text-rose-800 mb-1">
                            <AlertCircle className="w-5 h-5 text-rose-600 animate-bounce flex-shrink-0" />
                            <span>HIGH PRIORITY EMERGENCY ADVISORY</span>
                          </div>
                          <p className="text-xs leading-normal font-medium">
                            These symptoms could require urgent emergency medical attention. Please call emergency services (911/112) or go to the nearest emergency department immediately. Do not wait for a routine appointment.
                          </p>
                        </div>
                      )}

                      {/* Possible Specialty Tag */}
                      {!isUser && msg.specialty && !msg.isEmergency && (
                        <div className="mb-2.5 inline-flex items-center px-2.5 py-1 rounded-md bg-indigo-50 border border-indigo-200 text-indigo-800 text-xs font-bold">
                          <Stethoscope className="w-3.5 h-3.5 mr-1.5 text-indigo-600" />
                          Possible Specialty: {msg.specialty}
                        </div>
                      )}

                      {/* Main Message Text */}
                      <div className="whitespace-pre-wrap break-words text-sm sm:text-base font-normal">
                        {msg.text}
                      </div>

                      {/* Recommended Doctor Cards */}
                      {hasRecommendations && (
                        <div className="mt-4 space-y-3 pt-3 border-t border-slate-200">
                          <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                            <span className="flex items-center">
                              <Stethoscope className="w-4 h-4 mr-1 text-sky-600" />
                              Available Doctors (Live Database)
                            </span>
                            <span className="text-[11px] text-slate-500 font-normal">Verified Directory</span>
                          </div>

                          {msg.recommendations.map((doc) => (
                            <div
                              key={doc.doctorId || doc.name}
                              className="bg-slate-50 hover:bg-slate-100/90 border border-slate-200 rounded-xl p-3.5 transition-colors shadow-2xs"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="space-y-1">
                                  <h4 className="text-[17px] sm:text-[18px] font-bold text-slate-900 leading-snug">
                                    {doc.name}
                                  </h4>
                                  <p className="text-sm font-semibold text-sky-700">{doc.specialization}</p>
                                  <p className="text-xs text-slate-600 font-medium">
                                    {doc.experience} years experience • {doc.qualification}
                                  </p>
                                  <p className="text-xs text-slate-500 flex items-center">
                                    <MapPin className="w-3 h-3 mr-1 text-slate-400" />
                                    {doc.department} Department • {doc.location || 'Hospital Campus'}
                                  </p>
                                </div>
                                <span
                                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold flex-shrink-0 ${
                                    doc.available
                                      ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                                      : 'bg-amber-100 text-amber-800 border border-amber-200'
                                  }`}
                                >
                                  {doc.available ? 'Available today' : 'On Leave'}
                                </span>
                              </div>

                              <div className="mt-3 pt-2.5 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">
                                <span className="text-xs text-slate-500 flex items-center font-mono">
                                  <Phone className="w-3.5 h-3.5 mr-1 text-slate-400" />
                                  {doc.phone}
                                </span>
                                <div className="flex items-center space-x-2">
                                  <button
                                    type="button"
                                    onClick={() => handleViewDoctorProfile(doc)}
                                    className="inline-flex items-center px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 transition-colors shadow-2xs"
                                  >
                                    View Profile
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleStartBooking(doc)}
                                    className="inline-flex items-center px-3 py-1.5 rounded-lg text-xs font-bold text-white bg-sky-600 hover:bg-sky-700 transition-colors shadow-2xs"
                                  >
                                    Book Appointment <ChevronRight className="w-3.5 h-3.5 ml-0.5" />
                                  </button>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Retry Button */}
                      {msg.isError && msg.failedUserText && (
                        <button
                          type="button"
                          onClick={() => sendMessage(msg.failedUserText)}
                          className="mt-2.5 text-xs font-bold text-rose-700 underline hover:text-rose-900 flex items-center"
                        >
                          <RotateCcw className="w-3.5 h-3.5 mr-1" /> Retry sending
                        </button>
                      )}
                    </div>

                    {isUser && (
                      <div className="w-8 h-8 rounded-full bg-sky-100 text-sky-700 flex items-center justify-center flex-shrink-0 mb-1 shadow-xs">
                        <User className="w-5 h-5" />
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Loading Indicator */}
              {loading && (
                <div className="flex items-end gap-2.5 justify-start">
                  <div className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center flex-shrink-0 mb-1">
                    <Bot className="w-5 h-5" />
                  </div>
                  <div className="bg-white border border-slate-200 rounded-2xl rounded-bl-xs px-4 py-3 text-sm text-slate-600 shadow-xs flex items-center space-x-2">
                    <Loader2 className="w-4 h-4 animate-spin text-sky-600" />
                    <span className="italic font-medium">Checking medical specialties & database doctors...</span>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>
          ) : (
            /* Integrated Doctor Appointment Booking Flow */
            <div className="flex-1 overflow-y-auto p-4 sm:p-5 bg-slate-50 flex flex-col justify-between">
              <div className="space-y-4">
                {/* Doctor Selected Header */}
                <div className="bg-white p-4 rounded-xl border border-sky-200 shadow-xs">
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-sky-600">Selected Specialist</span>
                      <h3 className="text-lg font-bold text-slate-900">{bookingDoctor.name}</h3>
                      <p className="text-xs font-semibold text-slate-600">{bookingDoctor.specialization} ({bookingDoctor.department})</p>
                      <p className="text-xs text-slate-500">{bookingDoctor.experience} yrs exp • {bookingDoctor.qualification}</p>
                    </div>
                    <button
                      type="button"
                      onClick={handleCloseBooking}
                      className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                </div>

                {/* Step 1: Select Date & Slot */}
                {step === 'select' && (
                  <div className="space-y-4">
                    {/* Date Selector */}
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        1. Select Consultation Date:
                      </label>
                      <input
                        type="date"
                        value={selectedDate}
                        onChange={(e) => setSelectedDate(e.target.value)}
                        className="w-full text-sm font-medium px-3.5 py-2 rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                      />
                    </div>

                    {/* Available Time Slots */}
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="text-xs font-bold text-slate-700">
                          2. Available Time Slots:
                        </label>
                        <button
                          type="button"
                          onClick={() => fetchAvailability(bookingDoctor.doctorId || bookingDoctor.id || bookingDoctor._id, selectedDate)}
                          className="text-[11px] text-sky-600 hover:underline flex items-center"
                        >
                          <RefreshCw className="w-3 h-3 mr-1" /> Refresh
                        </button>
                      </div>

                      {slotsLoading ? (
                        <div className="py-6 flex items-center justify-center space-x-2 text-xs text-slate-500 bg-white rounded-xl border border-slate-200">
                          <Loader2 className="w-4 h-4 animate-spin text-sky-600" />
                          <span>Checking doctor availability slots...</span>
                        </div>
                      ) : slotsError ? (
                        <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800">
                          {slotsError}
                        </div>
                      ) : (
                        <div className="grid grid-cols-3 gap-2">
                          {slots.map((slot) => (
                            <button
                              key={slot.time}
                              type="button"
                              disabled={!slot.available}
                              onClick={() => setSelectedSlot(slot)}
                              className={`py-2 px-1 text-xs font-bold rounded-lg border transition-all ${
                                selectedSlot?.time === slot.time
                                  ? 'bg-sky-600 text-white border-sky-600 shadow-sm'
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

                    {/* Reason for Visit */}
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        3. Reason for Visit (Optional):
                      </label>
                      <input
                        type="text"
                        value={bookingReason}
                        onChange={(e) => setBookingReason(e.target.value)}
                        placeholder="e.g. Follow-up consultation for knee pain"
                        className="w-full text-xs px-3.5 py-2 rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                      />
                    </div>

                    {/* Booking Error Banner */}
                    {bookingError && (
                      <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-center">
                        <AlertCircle className="w-4 h-4 mr-2 flex-shrink-0" />
                        <span>{bookingError}</span>
                      </div>
                    )}
                  </div>
                )}

                {/* Step 2: Confirm Appointment */}
                {step === 'confirm' && (
                  <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-3">
                    <h4 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2">
                      Confirm Appointment Booking
                    </h4>
                    <div className="text-xs space-y-2 text-slate-700">
                      <div className="flex justify-between py-1 border-b border-slate-100">
                        <span className="text-slate-500">Doctor</span>
                        <span className="font-bold text-slate-900">{bookingDoctor.name}</span>
                      </div>
                      <div className="flex justify-between py-1 border-b border-slate-100">
                        <span className="text-slate-500">Specialty</span>
                        <span className="font-semibold text-sky-700">{bookingDoctor.specialization}</span>
                      </div>
                      <div className="flex justify-between py-1 border-b border-slate-100">
                        <span className="text-slate-500">Date</span>
                        <span className="font-semibold text-slate-900">{formatDate(selectedDate)}</span>
                      </div>
                      <div className="flex justify-between py-1 border-b border-slate-100">
                        <span className="text-slate-500">Time Slot</span>
                        <span className="font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                          {selectedSlot?.time}
                        </span>
                      </div>
                      <div className="flex justify-between py-1">
                        <span className="text-slate-500">Reason</span>
                        <span className="font-medium text-slate-800 truncate max-w-[200px]">{bookingReason}</span>
                      </div>
                    </div>

                    {bookingError && (
                      <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-center">
                        <AlertCircle className="w-4 h-4 mr-2 flex-shrink-0" />
                        <span>{bookingError}</span>
                      </div>
                    )}
                  </div>
                )}

                {/* Step 3: Success State */}
                {step === 'success' && bookingSuccess && (
                  <div className="bg-emerald-50 border border-emerald-200 p-5 rounded-2xl text-center space-y-3">
                    <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-inner">
                      <CheckCircle2 className="w-7 h-7" />
                    </div>
                    <h3 className="text-base font-bold text-emerald-900">Appointment Booked Successfully!</h3>
                    <div className="text-xs text-slate-700 bg-white p-3 rounded-xl border border-emerald-200 text-left space-y-1.5">
                      <p><span className="font-semibold text-slate-500">Doctor:</span> <span className="font-bold text-slate-900">{bookingSuccess.doctorName}</span></p>
                      <p><span className="font-semibold text-slate-500">Specialty:</span> {bookingSuccess.specialty}</p>
                      <p><span className="font-semibold text-slate-500">Date:</span> {formatDate(bookingSuccess.date)}</p>
                      <p><span className="font-semibold text-slate-500">Time:</span> <span className="font-bold text-emerald-700">{bookingSuccess.time}</span></p>
                      <p className="font-mono text-[11px] text-slate-500 pt-1 border-t border-slate-100">
                        Appointment ID: {bookingSuccess.appointmentId}
                      </p>
                    </div>
                    <div className="flex items-center space-x-2 pt-2">
                      <button
                        type="button"
                        onClick={() => {
                          handleCloseBooking();
                          navigate(`/appointments/${bookingSuccess.appointmentId}`);
                        }}
                        className="flex-1 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs shadow-xs"
                      >
                        View Appointment
                      </button>
                      <button
                        type="button"
                        onClick={handleCloseBooking}
                        className="flex-1 py-2 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 font-semibold text-xs"
                      >
                        Back to Chat
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Action Buttons for Booking Flow */}
              {step !== 'success' && (
                <div className="pt-4 border-t border-slate-200 flex items-center justify-end space-x-2">
                  <button
                    type="button"
                    onClick={step === 'confirm' ? () => setStep('select') : handleCloseBooking}
                    className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 bg-white border border-slate-300 hover:bg-slate-100"
                  >
                    {step === 'confirm' ? 'Back' : 'Cancel'}
                  </button>

                  {step === 'select' ? (
                    <button
                      type="button"
                      disabled={!selectedSlot}
                      onClick={() => setStep('confirm')}
                      className="px-4 py-2 rounded-lg text-xs font-bold text-white bg-sky-600 hover:bg-sky-700 disabled:opacity-40 disabled:cursor-not-allowed shadow-xs"
                    >
                      Continue
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={bookingSubmitting}
                      onClick={handleConfirmAppointment}
                      className="px-4 py-2 rounded-lg text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 shadow-xs flex items-center"
                    >
                      {bookingSubmitting ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin mr-1.5" />
                          Booking...
                        </>
                      ) : (
                        'Confirm Appointment'
                      )}
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Input Footer (16px font input) */}
          {!bookingDoctor && (
            <form
              onSubmit={handleSend}
              className="p-3.5 sm:p-4 bg-white border-t border-slate-200 flex items-end gap-2.5 flex-shrink-0 shadow-inner"
            >
              <div className="flex-1 relative">
                <textarea
                  ref={textareaRef}
                  rows={1}
                  value={input}
                  onChange={handleTextareaChange}
                  onKeyDown={handleKeyDown}
                  disabled={loading}
                  placeholder="Describe your symptoms (e.g. knee pain, fever) or ask for doctors..."
                  aria-label="Describe symptoms or ask for doctors"
                  className="w-full text-base px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white transition-colors disabled:opacity-50 resize-none leading-relaxed"
                  style={{ maxHeight: '140px' }}
                />
                <div className="text-[10px] text-slate-400 px-1 mt-1 flex justify-between font-medium">
                  <span>Enter to send • Shift+Enter for newline</span>
                </div>
              </div>
              <button
                type="submit"
                disabled={!input.trim() || loading}
                aria-label="Send message"
                className="p-3 mb-4 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-medium shadow-md transition-colors disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center focus:outline-none focus:ring-2 focus:ring-sky-500 focus:ring-offset-1"
              >
                <Send className="w-5 h-5" />
              </button>
            </form>
          )}
        </aside>
      )}
    </>
  );
};

export default AIAssistant;
