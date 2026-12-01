import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  HeartPulse,
  ShieldCheck,
  Stethoscope,
  Users,
  Clock,
  Award,
  ArrowRight,
  ChevronRight,
  ChevronDown,
  CheckCircle2,
  Sparkles,
  Briefcase,
  UserPlus,
  ClipboardCheck,
  Microscope,
  Pill,
  PhoneCall,
  Menu,
  X,
  FileText,
  Building2,
  Send,
  LayoutDashboard,
  Star,
  LogIn,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { publicApi } from '../api/public.api';
import Modal from '../components/common/Modal';

const DEFAULT_CRITICAL_CASES = [
  {
    id: 'case-stemi-01',
    code: 'CODE STEMI',
    title: 'Acute Anterior Wall Myocardial Infarction',
    department: 'Cardiology',
    severity: 'Critical Cardiac',
    responseTime: '18 mins Door-to-Balloon',
    outcome: 'Full Cardiac Recovery',
    summary:
      'Rapid emergency primary angioplasty and stenting performed for an acute total LAD coronary occlusion, restoring myocardial perfusion within 18 minutes of ER arrival.',
    protocolSteps: [
      'Pre-hospital ECG & AI red-flag triage alert',
      'Direct Cath-Lab activation bypassing standard intake',
      'Primary PCI with post-procedure CCU monitoring',
    ],
  },
  {
    id: 'case-stroke-02',
    code: 'STROKE CODE',
    title: 'Acute Ischemic Stroke (MCA Occlusion)',
    department: 'Neurology',
    severity: 'Neuro Emergency',
    responseTime: '24 mins Door-to-Needle',
    outcome: 'Zero Neurological Deficit',
    summary:
      'Immediate CT-angiography and intravenous thrombolysis followed by mechanical thrombectomy for a sudden-onset left hemispheric ischemic stroke.',
    protocolSteps: [
      'Immediate FAST triage & stat non-contrast head CT',
      'IV alteplase initiated inside 24 minutes',
      'Neuro-ICU monitoring & early neuro-rehabilitation',
    ],
  },
  {
    id: 'case-trauma-03',
    code: 'LEVEL-1 TRAUMA',
    title: 'Multi-System Polytrauma & Pelvic Stabilization',
    department: 'Orthopedics',
    severity: 'Level-1 Trauma',
    responseTime: '9 mins Trauma Team Activation',
    outcome: 'Stabilized & Walking',
    summary:
      'Coordinated orthopedic, vascular, and critical-care resuscitation for complex pelvic ring fracture and hemorrhagic shock following high-impact trauma.',
    protocolSteps: [
      'Massive transfusion protocol & bedside FAST ultrasound',
      'External pelvic fixation & damage-control surgery',
      'Multidisciplinary ICU & reconstructive follow-up',
    ],
  },
  {
    id: 'case-ards-04',
    code: 'ACUTE ICU',
    title: 'Severe ARDS & Acute Respiratory Failure',
    department: 'Pulmonology',
    severity: 'Intensive Care',
    responseTime: '6 mins ICU Intubation',
    outcome: 'Weaned & Discharged',
    summary:
      'Lung-protective mechanical ventilation, prone positioning, and targeted antimicrobial therapy reversing severe hypoxemic respiratory failure.',
    protocolSteps: [
      'Rapid-sequence airway stabilization & arterial monitoring',
      'Prone-positioning cycles & continuous FiO2 titration',
      'Gradual ventilator weaning & pulmonary rehab',
    ],
  },
  {
    id: 'case-nicu-05',
    code: 'NICU CRITICAL',
    title: 'Preterm Neonatal Sepsis & Respiratory Distress',
    department: 'Pediatrics',
    severity: 'Neonatal ICU',
    responseTime: '5 mins NICU Response',
    outcome: 'Healthy Growth Milestone',
    summary:
      'Surfactant therapy, non-invasive CPAP support, and precision neonatal sepsis bundle for a 29-week preterm infant.',
    protocolSteps: [
      'Thermal stabilization & non-invasive CPAP ventilation',
      'Empiric targeted neonatal antimicrobial coverage',
      '24/7 neonatologist & specialized NICU nursing care',
    ],
  },
  {
    id: 'case-gi-06',
    code: 'GI BLEED',
    title: 'Massive Upper GI Hemorrhage & Shock',
    department: 'Gastroenterology',
    severity: 'Emergency Endoscopy',
    responseTime: '22 mins Endoscopy',
    outcome: 'Hemostasis Achieved',
    summary:
      'Urgent hemodynamic resuscitation and dual-modality endoscopic hemostasis arresting active arterial bleeding without open surgery.',
    protocolSteps: [
      'Dual large-bore IV resuscitation & blood typing',
      'Emergent bedside therapeutic upper GI endoscopy',
      'High-dose PPI infusion & 48-hour step-down care',
    ],
  },
];

const CAREER_ROLES = [
  {
    id: 'DOCTOR',
    title: 'Doctor / Specialist',
    badge: 'Clinical Leadership',
    icon: Stethoscope,
    accent: 'sky',
    defaultDept: 'Cardiology',
    defaultQualification: 'MBBS, MD / MS',
    needsLicense: true,
    licenseLabel: 'Medical Council Registration / License No.',
    description:
      'Join as Attending Physician, Surgeon, or Specialist across 10+ clinical departments with AI-assisted EHR.',
    requirements: ['Valid Medical License', 'MD/MS/DNB or MBBS', 'OPD & Emergency Care'],
  },
  {
    id: 'NURSE',
    title: 'Registered Nurse',
    badge: 'ICU & Ward Care',
    icon: HeartPulse,
    accent: 'emerald',
    defaultDept: 'Emergency & ICU',
    defaultQualification: 'B.Sc Nursing / GNM',
    needsLicense: true,
    licenseLabel: 'State Nursing Council Registration No.',
    description:
      'Deliver compassionate bedside care across Level-1 Trauma, Cardiac ICU, NICU, and Surgical Wards.',
    requirements: ['Active Nursing Registration', 'BLS / ACLS Preferred', 'Rotational Shifts'],
  },
  {
    id: 'RECEPTIONIST',
    title: 'Front-Desk Receptionist',
    badge: 'Patient Experience',
    icon: ClipboardCheck,
    accent: 'indigo',
    defaultDept: 'Front Desk & Admissions',
    defaultQualification: 'Bachelor’s Degree / Healthcare Admin',
    needsLicense: false,
    description:
      'Coordinate patient check-ins, appointment scheduling, billing desk operations, and family guidance.',
    requirements: ['Clear Communication', 'Digital HMS Proficiency', 'Patient-First Empathy'],
  },
  {
    id: 'PHARMACIST',
    title: 'Clinical Pharmacist',
    badge: 'Medication Safety',
    icon: Pill,
    accent: 'teal',
    defaultDept: 'Hospital Pharmacy',
    defaultQualification: 'B.Pharm / M.Pharm',
    needsLicense: true,
    licenseLabel: 'Pharmacy Council Registration No.',
    description:
      'Oversee inpatient & outpatient digital prescriptions, drug-interaction checks, and counseling.',
    requirements: ['Registered Pharmacist', 'Clinical Dispensing', 'Inventory Oversight'],
  },
  {
    id: 'LAB_TECHNICIAN',
    title: 'Lab & Diagnostics Tech',
    badge: 'Pathology & Imaging',
    icon: Microscope,
    accent: 'amber',
    defaultDept: 'Diagnostics & Pathology',
    defaultQualification: 'BMLT / DMLT / Radiology Tech',
    needsLicense: false,
    description:
      'Execute rapid STAT diagnostics, hematology panels, and digital imaging uploads directly to charts.',
    requirements: ['Certified Lab Tech', 'STAT Turnaround', 'Quality Calibration'],
  },
  {
    id: 'OTHER',
    title: 'Other Hospital Roles',
    badge: 'Admin, Ops & Support',
    icon: Briefcase,
    accent: 'slate',
    defaultDept: 'Hospital Operations',
    defaultQualification: 'Relevant Degree / Certification',
    needsLicense: false,
    description:
      'Apply as Hospital Administrator, Care Coordinator, Biomedical Engineer, Health IT, or Support Staff.',
    requirements: ['Specify Custom Role', 'Healthcare Passion', 'Team Collaboration'],
  },
];

const SEVERITY_BADGE_MAP = {
  'CODE STEMI': 'bg-rose-50 text-rose-700 border-rose-200',
  'STROKE CODE': 'bg-amber-50 text-amber-800 border-amber-200',
  'LEVEL-1 TRAUMA': 'bg-red-50 text-red-700 border-red-200',
  'ACUTE ICU': 'bg-sky-50 text-sky-700 border-sky-200',
  'NICU CRITICAL': 'bg-violet-50 text-violet-700 border-violet-200',
  'GI BLEED': 'bg-teal-50 text-teal-700 border-teal-200',
};

const ROLE_CARD_STYLES = {
  sky: {
    iconBg: 'bg-sky-50 text-sky-600',
    badge: 'bg-sky-50 text-sky-700',
    cta: 'text-sky-700 group-hover:text-sky-800',
  },
  emerald: {
    iconBg: 'bg-emerald-50 text-emerald-600',
    badge: 'bg-emerald-50 text-emerald-700',
    cta: 'text-emerald-700 group-hover:text-emerald-800',
  },
  indigo: {
    iconBg: 'bg-indigo-50 text-indigo-600',
    badge: 'bg-indigo-50 text-indigo-700',
    cta: 'text-indigo-700 group-hover:text-indigo-800',
  },
  teal: {
    iconBg: 'bg-teal-50 text-teal-600',
    badge: 'bg-teal-50 text-teal-700',
    cta: 'text-teal-700 group-hover:text-teal-800',
  },
  amber: {
    iconBg: 'bg-amber-50 text-amber-700',
    badge: 'bg-amber-50 text-amber-800',
    cta: 'text-amber-800 group-hover:text-amber-900',
  },
  slate: {
    iconBg: 'bg-slate-100 text-slate-700',
    badge: 'bg-slate-100 text-slate-700',
    cta: 'text-slate-800 group-hover:text-slate-950',
  },
};

export const Home = ({ initialSection = null }) => {
  const { isAuthenticated, user } = useAuth();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [portalMenuOpen, setPortalMenuOpen] = useState(false);
  const [telemetry, setTelemetry] = useState(null);
  const [telemetryLive, setTelemetryLive] = useState(false);
  const [criticalCases, setCriticalCases] = useState(DEFAULT_CRITICAL_CASES);
  const [recentActivity, setRecentActivity] = useState([]);
  const [selectedDept, setSelectedDept] = useState('ALL');
  const [activeCaseModal, setActiveCaseModal] = useState(null);

  // Career application modal state (hidden until user clicks a role)
  const [careerModalOpen, setCareerModalOpen] = useState(false);
  const [selectedRole, setSelectedRole] = useState('DOCTOR');
  const [careerForm, setCareerForm] = useState({
    otherRoleTitle: '',
    fullName: '',
    email: '',
    phone: '',
    department: 'Cardiology',
    qualification: '',
    experienceYears: '2',
    licenseNumber: '',
    availability: 'FULL_TIME',
    coverNote: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submittedReceipt, setSubmittedReceipt] = useState(null);

  useEffect(() => {
    let active = true;
    const loadPublicTelemetry = async () => {
      try {
        const res = await publicApi.getPublicStats();
        const data = res?.data;
        if (active && data) {
          if (data.telemetry) {
            setTelemetry(data.telemetry);
            setTelemetryLive(true);
          }
          if (Array.isArray(data.criticalCases) && data.criticalCases.length > 0) {
            setCriticalCases(data.criticalCases);
          }
          if (Array.isArray(data.recentClinicalActivity)) {
            setRecentActivity(data.recentClinicalActivity);
          }
        }
      } catch {
        // Gracefully retain curated clinical highlights if backend is offline
      }
    };
    loadPublicTelemetry();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (initialSection) {
      const el = document.getElementById(initialSection);
      if (el) {
        setTimeout(() => el.scrollIntoView({ behavior: 'smooth' }), 120);
      }
    }
  }, [initialSection]);

  const getDashboardPath = () => {
    switch (user?.role?.toUpperCase()) {
      case 'ADMIN':
        return '/admin/dashboard';
      case 'DOCTOR':
        return '/doctor/dashboard';
      case 'PATIENT':
        return '/patient/dashboard';
      case 'RECEPTIONIST':
        return '/receptionist/dashboard';
      case 'NURSE':
      case 'PHARMACIST':
      case 'LAB_TECHNICIAN':
      case 'STAFF':
        return '/staff/dashboard';
      default:
        return '/login';
    }
  };

  const activeRoleConfig =
    CAREER_ROLES.find((r) => r.id === selectedRole) || CAREER_ROLES[0];

  const openRoleApplicationModal = (roleObj) => {
    setSelectedRole(roleObj.id);
    setSubmittedReceipt(null);
    setSubmitError('');
    setCareerForm((prev) => ({
      ...prev,
      department: roleObj.defaultDept,
    }));
    setCareerModalOpen(true);
  };

  const handleCareerChange = (e) => {
    const { name, value } = e.target;
    setCareerForm((prev) => ({ ...prev, [name]: value }));
    setSubmitError('');
  };

  const handleCareerSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');

    const cleanPhone = careerForm.phone.replace(/\D/g, '').slice(-10);
    if (cleanPhone.length !== 10) {
      setSubmitError('Please enter a valid 10-digit contact phone number.');
      return;
    }

    if (selectedRole === 'OTHER' && careerForm.otherRoleTitle.trim().length < 2) {
      setSubmitError('Please specify the role title you are applying for.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await publicApi.submitCareerApplication({
        role: selectedRole,
        otherRoleTitle: selectedRole === 'OTHER' ? careerForm.otherRoleTitle.trim() : '',
        fullName: careerForm.fullName.trim(),
        email: careerForm.email.trim().toLowerCase(),
        phone: cleanPhone,
        department: careerForm.department.trim() || activeRoleConfig.defaultDept,
        qualification: careerForm.qualification.trim(),
        experienceYears: Number(careerForm.experienceYears) || 0,
        licenseNumber: careerForm.licenseNumber.trim(),
        availability: careerForm.availability,
        coverNote: careerForm.coverNote.trim(),
      });

      setSubmittedReceipt(
        res?.data || {
          applicationRef: 'SUBMITTED',
          role: selectedRole,
          fullName: careerForm.fullName.trim(),
        }
      );
      setCareerForm({
        otherRoleTitle: '',
        fullName: '',
        email: '',
        phone: '',
        department: activeRoleConfig.defaultDept,
        qualification: '',
        experienceYears: '2',
        licenseNumber: '',
        availability: 'FULL_TIME',
        coverNote: '',
      });
    } catch (err) {
      setSubmitError(
        err.response?.data?.message ||
          'Could not submit your application right now. Please check your details and try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const departments = ['ALL', ...new Set(criticalCases.map((c) => c.department))];
  const visibleCases =
    selectedDept === 'ALL'
      ? criticalCases
      : criticalCases.filter((c) => c.department === selectedDept);

  const patientsTreatedDisplay = telemetryLive
    ? (telemetry.registeredPatients || 0) + (telemetry.completedConsultations || 0)
    : null;
  const activeDoctorsDisplay = telemetryLive ? telemetry.activeDoctors : null;
  const medicalRecordsDisplay = telemetryLive ? telemetry.medicalRecordsManaged : null;
  const departmentsCountDisplay = telemetryLive ? telemetry.departmentsCount : 10;

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex flex-col">
      {/* =====================================================================
          CLEAN LIGHT NAVIGATION BAR (Single Portal Trigger — Hidden Until Clicked)
      ===================================================================== */}
      <header className="sticky top-0 z-40 bg-white/85 backdrop-blur-xl border-b border-slate-200/70">
        <div className="w-full px-4 sm:px-6 lg:px-10 xl:px-14 2xl:px-20 h-20 flex items-center justify-between">
          <Link to="/" className="flex items-center space-x-3 group">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-sky-600 to-teal-500 text-white flex items-center justify-center shadow-md shadow-sky-600/20">
              <Activity className="w-5 h-5" />
            </div>
            <div className="leading-tight">
              <span className="font-extrabold text-lg tracking-tight text-slate-900 block">
                MediFlow <span className="text-sky-600">Medical</span>
              </span>
              <span className="text-[11px] font-medium text-slate-500 hidden sm:block">
                Smart Clinical & Trauma Centre
              </span>
            </div>
          </Link>

          {/* Center Section Links */}
          <nav className="hidden lg:flex items-center bg-slate-100/80 border border-slate-200/70 rounded-full px-2 py-1.5 text-sm font-medium text-slate-600">
            <a
              href="#impact"
              className="px-4 py-1.5 rounded-full hover:bg-white hover:text-slate-900 hover:shadow-sm transition-all"
            >
              Patients Treated
            </a>
            <a
              href="#critical-cases"
              className="px-4 py-1.5 rounded-full hover:bg-white hover:text-slate-900 hover:shadow-sm transition-all"
            >
              Critical Cases
            </a>
            <a
              href="#specialties"
              className="px-4 py-1.5 rounded-full hover:bg-white hover:text-slate-900 hover:shadow-sm transition-all"
            >
              Specialties
            </a>
            <a
              href="#careers"
              className="px-4 py-1.5 rounded-full hover:bg-white hover:text-slate-900 hover:shadow-sm transition-all"
            >
              Careers
            </a>
          </nav>

          {/* Right Single Action Control */}
          <div className="hidden md:flex items-center space-x-3 relative">
            <div className="hidden xl:flex items-center gap-2 px-3.5 py-2 rounded-full bg-rose-50 border border-rose-100 text-rose-700 text-xs font-semibold">
              <PhoneCall className="w-3.5 h-3.5" />
              <span>24/7 ER: 108 / 112</span>
            </div>

            {isAuthenticated ? (
              <Link
                to={getDashboardPath()}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-slate-900 hover:bg-slate-800 text-white font-semibold text-sm transition-all shadow-sm"
              >
                <LayoutDashboard className="w-4 h-4" />
                Dashboard
              </Link>
            ) : (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setPortalMenuOpen((prev) => !prev)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-sky-600 hover:bg-sky-700 text-white font-semibold text-sm transition-all shadow-md shadow-sky-600/20"
                >
                  <span>Portal & Join</span>
                  <ChevronDown
                    className={`w-4 h-4 transition-transform ${
                      portalMenuOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {portalMenuOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-10"
                      onClick={() => setPortalMenuOpen(false)}
                    />
                    <div className="absolute right-0 mt-2.5 w-60 rounded-2xl bg-white border border-slate-200 shadow-xl py-2 z-20">
                      <Link
                        to="/login"
                        onClick={() => setPortalMenuOpen(false)}
                        className="flex items-center gap-3 px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-sky-50 hover:text-sky-700 transition-colors"
                      >
                        <LogIn className="w-4 h-4 text-sky-600" />
                        <div>
                          <div>Sign In</div>
                          <div className="text-[11px] font-normal text-slate-500">
                            Patient, Doctor & Staff Portal
                          </div>
                        </div>
                      </Link>
                      <Link
                        to="/register"
                        onClick={() => setPortalMenuOpen(false)}
                        className="flex items-center gap-3 px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-sky-50 hover:text-sky-700 transition-colors"
                      >
                        <UserPlus className="w-4 h-4 text-emerald-600" />
                        <div>
                          <div>Patient Registration</div>
                          <div className="text-[11px] font-normal text-slate-500">
                            Create new patient account
                          </div>
                        </div>
                      </Link>
                      <a
                        href="#careers"
                        onClick={() => setPortalMenuOpen(false)}
                        className="flex items-center gap-3 px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-sky-50 hover:text-sky-700 transition-colors border-t border-slate-100 mt-1 pt-2.5"
                      >
                        <Briefcase className="w-4 h-4 text-teal-600" />
                        <div>
                          <div>Apply for Careers</div>
                          <div className="text-[11px] font-normal text-slate-500">
                            Doctor, Nurse, Receptionist
                          </div>
                        </div>
                      </a>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>

          {/* Mobile Menu Button */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden p-2.5 rounded-xl text-slate-600 hover:bg-slate-100"
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Mobile Menu Dropdown */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-slate-200 bg-white px-5 py-5 space-y-3 text-sm shadow-lg">
            <a
              href="#impact"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2 font-medium text-slate-700 hover:text-sky-600"
            >
              Patients Treated
            </a>
            <a
              href="#critical-cases"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2 font-medium text-slate-700 hover:text-sky-600"
            >
              Critical Cases
            </a>
            <a
              href="#specialties"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2 font-medium text-slate-700 hover:text-sky-600"
            >
              Specialties
            </a>
            <a
              href="#careers"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2 font-medium text-slate-700 hover:text-sky-600"
            >
              Careers & Roles
            </a>
            <div className="pt-3 border-t border-slate-100 flex flex-col gap-2.5">
              {isAuthenticated ? (
                <Link
                  to={getDashboardPath()}
                  className="w-full text-center py-3 rounded-full bg-slate-900 text-white font-semibold"
                >
                  Go to Dashboard
                </Link>
              ) : (
                <>
                  <Link
                    to="/login"
                    className="w-full text-center py-2.5 rounded-full border border-slate-300 text-slate-800 font-semibold"
                  >
                    Sign In
                  </Link>
                  <Link
                    to="/register"
                    className="w-full text-center py-2.5 rounded-full bg-sky-600 text-white font-semibold"
                  >
                    Patient Registration
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      {/* =====================================================================
          HERO SECTION — CLEAN EDITORIAL SHOWCASE (FULL-WIDTH)
      ===================================================================== */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#EBF4FF] via-[#F5FAFF] to-[#F8FAFC] pt-10 pb-16 sm:pt-14 sm:pb-20">
        <div className="w-full px-4 sm:px-6 lg:px-10 xl:px-14 2xl:px-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Hero Left Copy */}
            <div className="lg:col-span-6 space-y-7">
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white border border-sky-100 shadow-sm text-xs font-semibold text-slate-700">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span>Trusted Multi-Specialty Care • 24/7 AI Triage & Trauma Center</span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-[3.6rem] font-extrabold tracking-tight text-slate-900 leading-[1.08]">
                Your Health Is Our{' '}
                <span className="text-sky-600">Highest Priority.</span>
              </h1>

              <p className="text-base sm:text-lg text-slate-600 max-w-xl leading-relaxed font-normal">
                From emergency life-saving cardiac and trauma interventions to everyday specialist
                consultations, MediFlow delivers compassionate clinical care powered by real-time
                intelligence.
              </p>

              <div className="flex flex-wrap items-center gap-3.5">
                <a
                  href="#critical-cases"
                  className="inline-flex items-center gap-2 px-7 py-4 rounded-full bg-sky-600 hover:bg-sky-700 text-white font-bold text-sm transition-all shadow-lg shadow-sky-600/25"
                >
                  Explore Critical Care
                  <ArrowRight className="w-4 h-4" />
                </a>

                <a
                  href="#careers"
                  className="inline-flex items-center gap-2 px-7 py-4 rounded-full bg-white hover:bg-slate-50 border border-slate-200 text-slate-800 font-bold text-sm transition-all shadow-sm"
                >
                  <Briefcase className="w-4 h-4 text-sky-600" />
                  Hospital Careers
                </a>
              </div>

              {/* Compact Trust & Patients Treated Pill Row */}
              <div className="pt-2 flex flex-wrap items-center gap-6">
                <div className="flex items-center gap-3 bg-white rounded-2xl px-4 py-3 border border-slate-200/80 shadow-sm">
                  <div className="flex -space-x-2">
                    <span className="w-8 h-8 rounded-full bg-sky-100 border-2 border-white flex items-center justify-center text-[11px] font-bold text-sky-700">
                      DR
                    </span>
                    <span className="w-8 h-8 rounded-full bg-teal-100 border-2 border-white flex items-center justify-center text-[11px] font-bold text-teal-700">
                      RN
                    </span>
                    <span className="w-8 h-8 rounded-full bg-emerald-100 border-2 border-white flex items-center justify-center text-[11px] font-bold text-emerald-700">
                      ER
                    </span>
                  </div>
                  <div>
                    <div className="text-sm font-extrabold text-slate-900 tabular-nums">
                      {patientsTreatedDisplay !== null
                        ? `${patientsTreatedDisplay.toLocaleString()} Patients Treated`
                        : '18,450+ Patients Treated'}
                    </div>
                    <div className="text-[11px] text-slate-500 flex items-center gap-1">
                      <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
                      <span>4.9/5 Clinical Outcome Score</span>
                    </div>
                  </div>
                </div>

                <div className="text-xs text-slate-500 space-y-1">
                  <div className="flex items-center gap-1.5 font-semibold text-slate-700">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    <span>{departmentsCountDisplay}+ Specialized Departments</span>
                  </div>
                  <div className="pl-5">Same-day triage & digital EHR</div>
                </div>
              </div>
            </div>

            {/* Hero Right Visual Frame with Floating Glass Cards */}
            <div className="lg:col-span-6 relative">
              <div className="relative rounded-[32px] overflow-hidden bg-white p-2.5 shadow-[0_28px_70px_-18px_rgba(2,132,199,0.22)] border border-white">
                <img
                  src="/images/hero-medical-centre.jpg"
                  alt="MediFlow Medical Centre Specialist"
                  className="w-full h-[360px] sm:h-[440px] object-cover object-top rounded-[24px]"
                />

                {/* Top Left Live Telemetry Pill */}
                <div className="absolute top-6 left-6 bg-white/90 backdrop-blur-md border border-white rounded-2xl px-4 py-2.5 shadow-lg flex items-center gap-2.5">
                  <span
                    className={`w-2.5 h-2.5 rounded-full animate-pulse ${
                      telemetryLive ? 'bg-emerald-500' : 'bg-sky-500'
                    }`}
                  />
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      {telemetryLive ? 'Live Hospital Telemetry' : '24/7 Care Center'}
                    </p>
                    <p className="text-xs font-extrabold text-slate-900">
                      {activeDoctorsDisplay !== null
                        ? `${activeDoctorsDisplay} Verified Doctors Online`
                        : '45+ Verified Specialists'}
                    </p>
                  </div>
                </div>

                {/* Bottom Floating Clinical Impact Card */}
                <div className="absolute bottom-6 left-6 right-6 sm:right-auto sm:max-w-xs bg-white/92 backdrop-blur-md border border-white rounded-2xl p-4 shadow-xl">
                  <div className="flex items-center justify-between gap-3">
                    <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center flex-shrink-0">
                      <HeartPulse className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-900">
                        98.6% Critical Stabilization
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        STEMI, Stroke & Level-1 Trauma response under 4 mins
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          BENTO METRICS & CRITICAL CARE SUITE (#impact)
      ===================================================================== */}
      <section id="impact" className="w-full px-4 sm:px-6 lg:px-10 xl:px-14 2xl:px-20 py-12 sm:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left Architectural ICU Visual Card */}
          <div className="lg:col-span-5 relative rounded-[28px] overflow-hidden shadow-md border border-slate-200/80 min-h-[300px] flex flex-col justify-end">
            <img
              src="/images/critical-care-suite.jpg"
              alt="Intensive Care and Trauma Suite"
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-900/35 to-transparent" />
            <div className="relative p-6 sm:p-8 text-white">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 backdrop-blur-md text-[11px] font-semibold uppercase tracking-wider mb-3">
                <Sparkles className="w-3 h-3 text-sky-300" />
                Level-1 Critical Care
              </span>
              <h2 className="text-2xl font-extrabold leading-snug">
                Advanced ICU, Cath-Lab & Rapid Trauma Suites
              </h2>
              <p className="text-xs sm:text-sm text-slate-200 mt-2 leading-relaxed">
                Dedicated 24/7 critical care beds, bedside telemetry, and multidisciplinary trauma
                activation protocols.
              </p>
            </div>
          </div>

          {/* Right 2x2 Bento Stats Grid */}
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="rounded-[24px] bg-white border border-slate-200/80 p-6 shadow-sm hover:shadow-md transition-all flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-sky-700 bg-sky-50 px-3 py-1 rounded-full">
                  Patients Treated
                </span>
                <div className="w-10 h-10 rounded-2xl bg-sky-50 text-sky-600 flex items-center justify-center">
                  <Users className="w-5 h-5" />
                </div>
              </div>
              <div className="mt-5">
                <div className="text-4xl font-extrabold text-slate-900 tabular-nums">
                  {patientsTreatedDisplay !== null
                    ? patientsTreatedDisplay.toLocaleString()
                    : '18,450+'}
                </div>
                <p className="text-xs text-slate-500 mt-2">
                  {telemetryLive
                    ? `${telemetry.registeredPatients} registered patients • ${telemetry.completedConsultations} completed visits`
                    : 'Verified patient treatments across OPD, IPD & ER'}
                </p>
              </div>
            </div>

            <div className="rounded-[24px] bg-[#FFF5F6] border border-rose-100 p-6 shadow-sm hover:shadow-md transition-all flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-rose-700 bg-white px-3 py-1 rounded-full border border-rose-100">
                  Critical Care Success
                </span>
                <div className="w-10 h-10 rounded-2xl bg-white text-rose-600 flex items-center justify-center shadow-sm">
                  <HeartPulse className="w-5 h-5" />
                </div>
              </div>
              <div className="mt-5">
                <div className="text-4xl font-extrabold text-slate-900 tabular-nums">98.6%</div>
                <p className="text-xs text-slate-600 mt-2">
                  Emergency stabilization rate across Code STEMI, Stroke & Polytrauma protocols
                </p>
              </div>
            </div>

            <div className="rounded-[24px] bg-[#F0FDF9] border border-emerald-100 p-6 shadow-sm hover:shadow-md transition-all flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 bg-white px-3 py-1 rounded-full border border-emerald-100">
                  EHR Records Handled
                </span>
                <div className="w-10 h-10 rounded-2xl bg-white text-emerald-600 flex items-center justify-center shadow-sm">
                  <FileText className="w-5 h-5" />
                </div>
              </div>
              <div className="mt-5">
                <div className="text-4xl font-extrabold text-slate-900 tabular-nums">
                  {medicalRecordsDisplay !== null
                    ? medicalRecordsDisplay.toLocaleString()
                    : '24,800+'}
                </div>
                <p className="text-xs text-slate-600 mt-2">
                  {telemetryLive
                    ? `${telemetry.resolvedCases} clinical cases marked resolved`
                    : 'Longitudinal diagnoses, prescriptions & diagnostic scans'}
                </p>
              </div>
            </div>

            <div className="rounded-[24px] bg-[#F0F7FF] border border-sky-100 p-6 shadow-sm hover:shadow-md transition-all flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-sky-700 bg-white px-3 py-1 rounded-full border border-sky-100">
                  ER Triage Speed
                </span>
                <div className="w-10 h-10 rounded-2xl bg-white text-sky-600 flex items-center justify-center shadow-sm">
                  <Clock className="w-5 h-5" />
                </div>
              </div>
              <div className="mt-5">
                <div className="text-4xl font-extrabold text-slate-900">&lt; 4 Mins</div>
                <p className="text-xs text-slate-600 mt-2">
                  Median AI + Triage Nurse assessment time upon emergency arrival
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          MOST CRITICAL CASES HANDLED (#critical-cases)
      ===================================================================== */}
      <section id="critical-cases" className="w-full px-4 sm:px-6 lg:px-10 xl:px-14 2xl:px-20 py-12 sm:py-16">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-sky-600 bg-sky-50 px-3 py-1 rounded-full mb-3">
              <HeartPulse className="w-3.5 h-3.5" />
              High-Acuity Clinical Outcomes
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900">
              Most Critical Cases Handled
            </h2>
            <p className="text-slate-600 text-sm sm:text-base mt-2 max-w-2xl">
              Explore the life-saving interventions executed by our cardiac, neuro, trauma,
              pulmonary, and neonatal ICU specialists.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {departments.map((dept) => (
              <button
                key={dept}
                type="button"
                onClick={() => setSelectedDept(dept)}
                className={`px-4 py-2 rounded-full text-xs font-semibold transition-all border ${
                  selectedDept === dept
                    ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                    : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                {dept === 'ALL' ? 'All Units' : dept}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {visibleCases.map((item) => {
            const badgeStyle =
              SEVERITY_BADGE_MAP[item.code] || 'bg-slate-100 text-slate-700 border-slate-200';
            return (
              <article
                key={item.id}
                className="bg-white rounded-[24px] border border-slate-200/80 p-6 shadow-sm hover:shadow-xl hover:-translate-y-0.5 transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <span
                      className={`inline-flex items-center px-3 py-1 rounded-full text-[11px] font-bold tracking-wide border ${badgeStyle}`}
                    >
                      {item.code}
                    </span>
                    <span className="text-xs font-semibold text-slate-500">
                      {item.department}
                    </span>
                  </div>

                  <h3 className="text-lg font-extrabold text-slate-900 leading-snug">
                    {item.title}
                  </h3>

                  <p className="text-sm text-slate-600 mt-2.5 leading-relaxed">
                    {item.summary}
                  </p>
                </div>

                <div className="mt-6 pt-4 border-t border-slate-100 space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500 flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-sky-600" />
                      Response Time
                    </span>
                    <span className="font-bold text-slate-900">{item.responseTime}</span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500 flex items-center gap-1.5">
                      <Award className="w-3.5 h-3.5 text-emerald-600" />
                      Outcome
                    </span>
                    <span className="font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full">
                      {item.outcome}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => setActiveCaseModal(item)}
                    className="w-full mt-2 py-2.5 px-4 rounded-full bg-slate-50 hover:bg-sky-600 text-slate-700 hover:text-white border border-slate-200 hover:border-sky-600 text-xs font-bold flex items-center justify-center gap-1.5 transition-all"
                  >
                    View Clinical Protocol
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>

        {/* Live Anonymized Clinical Activity Strip */}
        {recentActivity.length > 0 && (
          <div className="mt-8 bg-white rounded-[24px] border border-slate-200/80 p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                <h3 className="text-sm font-bold text-slate-900">
                  Recent Live Clinical Cases Handled (Anonymized)
                </h3>
              </div>
              <span className="text-[11px] font-medium text-slate-500">
                Synced from Medical Record Service
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              {recentActivity.map((rec, idx) => (
                <div
                  key={`${rec.diagnosis}-${idx}`}
                  className="rounded-2xl bg-slate-50 border border-slate-200/70 p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-900 truncate">
                      {rec.diagnosis}
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                        rec.status === 'RESOLVED'
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-sky-100 text-sky-700'
                      }`}
                    >
                      {rec.status || 'ACTIVE'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1.5 line-clamp-2">
                    {rec.treatment || 'Protocol-driven inpatient & specialist management'}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* =====================================================================
          CLINICAL CAPABILITIES & SPECIALTIES (#specialties)
      ===================================================================== */}
      <section id="specialties" className="bg-white border-y border-slate-200/80 py-14 sm:py-16">
        <div className="w-full px-4 sm:px-6 lg:px-10 xl:px-14 2xl:px-20">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="inline-block text-xs font-bold uppercase tracking-wider text-sky-600 bg-sky-50 px-3.5 py-1 rounded-full mb-3">
              Integrated Care Architecture
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900">
              Everything Connected for Better Outcomes
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              {
                icon: Sparkles,
                title: 'AI Symptom Triage',
                desc: 'Gemini 3.6 Flash analyzes symptoms across 10 specialties and flags red-flag emergencies instantly.',
                color: 'text-sky-600 bg-sky-50',
              },
              {
                icon: Building2,
                title: '9 Microservices Core',
                desc: 'Dedicated services for Auth, Patients, Doctors, Appointments, Prescriptions, Records, Billing & AI.',
                color: 'text-teal-600 bg-teal-50',
              },
              {
                icon: ShieldCheck,
                title: 'Role-Isolated Portals',
                desc: 'Dedicated workspaces for Admin, Doctor, Patient, and Receptionist secured by JWT & OTP.',
                color: 'text-indigo-600 bg-indigo-50',
              },
              {
                icon: UserPlus,
                title: 'Seamless Patient Flow',
                desc: 'Verify via email OTP, book live doctor slots, and access digital prescriptions & bills anytime.',
                color: 'text-emerald-600 bg-emerald-50',
              },
            ].map((feat) => {
              const IconComp = feat.icon;
              return (
                <div
                  key={feat.title}
                  className="rounded-[24px] border border-slate-200/80 p-6 bg-[#F8FAFC] hover:bg-white hover:shadow-lg transition-all"
                >
                  <div
                    className={`w-11 h-11 rounded-2xl flex items-center justify-center mb-4 ${feat.color}`}
                  >
                    <IconComp className="w-5 h-5" />
                  </div>
                  <h3 className="font-bold text-slate-900 text-base">{feat.title}</h3>
                  <p className="text-xs sm:text-sm text-slate-600 mt-2 leading-relaxed">
                    {feat.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* =====================================================================
          CAREERS & ROLE CARDS (Application Form Opens Only When Clicked)
      ===================================================================== */}
      <section id="careers" className="w-full px-4 sm:px-6 lg:px-10 xl:px-14 2xl:px-20 py-14 sm:py-20">
        <div className="rounded-[32px] bg-gradient-to-br from-[#EEF6FF] via-white to-[#ECFDF5] border border-sky-100 p-6 sm:p-10 lg:p-12 shadow-sm">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-sky-700 bg-white px-3.5 py-1.5 rounded-full border border-sky-100 shadow-sm mb-3">
                <Briefcase className="w-3.5 h-3.5" />
                Careers at MediFlow Medical Centre
              </span>
              <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900">
                Join Our Medical & Hospital Team
              </h2>
              <p className="text-slate-600 text-sm sm:text-base mt-2.5">
                Click any role below to open the application form for <strong>Doctor</strong>,{' '}
                <strong>Nurse</strong>, <strong>Receptionist</strong>,{' '}
                <strong>Pharmacist</strong>, <strong>Lab Technician</strong>, or{' '}
                <strong>Other Hospital Roles</strong>.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {CAREER_ROLES.map((roleObj) => {
              const IconComp = roleObj.icon;
              const styleSet = ROLE_CARD_STYLES[roleObj.accent];

              return (
                <button
                  key={roleObj.id}
                  type="button"
                  onClick={() => openRoleApplicationModal(roleObj)}
                  className="group text-left rounded-[24px] border border-slate-200/80 bg-white/90 hover:bg-white hover:border-sky-300 hover:shadow-xl hover:-translate-y-0.5 p-6 transition-all flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-4">
                      <div
                        className={`w-11 h-11 rounded-2xl flex items-center justify-center ${styleSet.iconBg}`}
                      >
                        <IconComp className="w-5 h-5" />
                      </div>
                      <span
                        className={`text-[10px] font-bold uppercase tracking-wide px-2.5 py-1 rounded-full ${styleSet.badge}`}
                      >
                        {roleObj.badge}
                      </span>
                    </div>

                    <h3 className="font-extrabold text-slate-900 text-lg">{roleObj.title}</h3>
                    <p className="text-xs sm:text-sm text-slate-600 mt-2 leading-relaxed">
                      {roleObj.description}
                    </p>
                  </div>

                  <div className="mt-5 pt-4 border-t border-slate-100">
                    <div className="flex flex-wrap gap-1.5 mb-3">
                      {roleObj.requirements.map((req) => (
                        <span
                          key={req}
                          className="text-[10px] font-semibold bg-slate-100 text-slate-700 px-2.5 py-0.5 rounded-full"
                        >
                          {req}
                        </span>
                      ))}
                    </div>
                    <div className={`flex items-center justify-between text-xs font-bold ${styleSet.cta}`}>
                      <span>Apply as {roleObj.title.split(' / ')[0]}</span>
                      <ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* =====================================================================
          CLEAN FOOTER
      ===================================================================== */}
      <footer className="mt-auto bg-white border-t border-slate-200">
        <div className="w-full px-4 sm:px-6 lg:px-10 xl:px-14 2xl:px-20 py-10 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-sky-600 text-white flex items-center justify-center">
              <Activity className="w-4 h-4" />
            </div>
            <span className="text-sm font-bold text-slate-900">
              MediFlow Medical Centre
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs font-medium text-slate-500">
            <a href="#impact" className="hover:text-sky-600 transition-colors">
              Patients Treated
            </a>
            <a href="#critical-cases" className="hover:text-sky-600 transition-colors">
              Critical Cases
            </a>
            <a href="#careers" className="hover:text-sky-600 transition-colors">
              Careers
            </a>
            <Link to="/login" className="hover:text-sky-600 transition-colors">
              Portal Sign In
            </Link>
            <Link to="/register" className="hover:text-sky-600 transition-colors">
              Patient Sign Up
            </Link>
          </div>
        </div>
      </footer>

      {/* =====================================================================
          CRITICAL CASE PROTOCOL MODAL (Hidden Until Clicked)
      ===================================================================== */}
      <Modal
        isOpen={Boolean(activeCaseModal)}
        onClose={() => setActiveCaseModal(null)}
        title={activeCaseModal ? `${activeCaseModal.code} — ${activeCaseModal.title}` : ''}
        maxWidth="max-w-xl"
      >
        {activeCaseModal && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="px-3 py-1 rounded-full bg-sky-50 text-sky-700 font-bold border border-sky-200">
                {activeCaseModal.department}
              </span>
              <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-800 font-bold border border-slate-200">
                {activeCaseModal.responseTime}
              </span>
              <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 font-bold border border-emerald-200">
                Outcome: {activeCaseModal.outcome}
              </span>
            </div>

            <p className="text-sm text-slate-600 leading-relaxed">
              {activeCaseModal.summary}
            </p>

            <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-3">
                Emergency Clinical Response Protocol
              </h4>
              <ol className="space-y-2.5">
                {(activeCaseModal.protocolSteps || []).map((step, i) => (
                  <li key={step} className="flex items-start gap-2.5 text-sm text-slate-700">
                    <span className="w-5 h-5 rounded-full bg-sky-600 text-white text-xs font-bold flex items-center justify-center flex-shrink-0 mt-0.5">
                      {i + 1}
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setActiveCaseModal(null)}
                className="px-5 py-2.5 rounded-full bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
              >
                Close Protocol
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* =====================================================================
          CAREER APPLICATION MODAL (Hidden Until Role Card Is Clicked)
      ===================================================================== */}
      <Modal
        isOpen={careerModalOpen}
        onClose={() => setCareerModalOpen(false)}
        title={`Apply as ${activeRoleConfig.title}`}
        maxWidth="max-w-2xl"
      >
        {submittedReceipt ? (
          <div className="py-6 text-center space-y-4">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h3 className="text-2xl font-extrabold text-slate-900">
              Application Submitted!
            </h3>
            <p className="text-sm text-slate-600 max-w-md mx-auto">
              Thank you,{' '}
              <span className="font-semibold text-slate-900">
                {submittedReceipt.fullName}
              </span>
              . Your application for{' '}
              <span className="font-semibold text-sky-700">
                {submittedReceipt.role === 'OTHER' && submittedReceipt.otherRoleTitle
                  ? submittedReceipt.otherRoleTitle
                  : submittedReceipt.role.replace('_', ' ')}
              </span>{' '}
              has been received by our Medical Credentialing & HR Team.
            </p>

            <div className="max-w-xs mx-auto rounded-2xl bg-sky-50 border border-sky-200 p-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-sky-700">
                Application Reference ID
              </p>
              <p className="text-xl font-extrabold text-slate-900 tracking-wide mt-1">
                {submittedReceipt.applicationRef}
              </p>
            </div>

            <div className="pt-2 flex justify-center gap-3">
              <button
                type="button"
                onClick={() => setSubmittedReceipt(null)}
                className="px-5 py-2.5 rounded-full bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold transition-colors"
              >
                Apply for Another Role
              </button>
              <button
                type="button"
                onClick={() => setCareerModalOpen(false)}
                className="px-5 py-2.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        ) : (
          <div>
            {submitError && (
              <div className="mb-4 rounded-2xl bg-rose-50 border border-rose-200 px-4 py-3 text-xs sm:text-sm text-rose-700">
                {submitError}
              </div>
            )}

            <form onSubmit={handleCareerSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Position Applying For *
                </label>
                <select
                  value={selectedRole}
                  onChange={(e) => {
                    const found = CAREER_ROLES.find((r) => r.id === e.target.value);
                    if (found) {
                      setSelectedRole(found.id);
                      setCareerForm((prev) => ({
                        ...prev,
                        department: found.defaultDept,
                      }));
                    }
                  }}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500"
                >
                  {CAREER_ROLES.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.title}
                    </option>
                  ))}
                </select>
              </div>

              {selectedRole === 'OTHER' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Specify Role Title *
                  </label>
                  <input
                    type="text"
                    name="otherRoleTitle"
                    value={careerForm.otherRoleTitle}
                    onChange={handleCareerChange}
                    required
                    placeholder="e.g., Biomedical Engineer, Ward Coordinator, IT Support"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    name="fullName"
                    value={careerForm.fullName}
                    onChange={handleCareerChange}
                    required
                    placeholder="Dr. Ananya Sharma"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    name="email"
                    value={careerForm.email}
                    onChange={handleCareerChange}
                    required
                    placeholder="name@example.com"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    10-Digit Phone Number *
                  </label>
                  <input
                    type="tel"
                    name="phone"
                    value={careerForm.phone}
                    onChange={handleCareerChange}
                    required
                    placeholder="9876543210"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Department / Unit *
                  </label>
                  <input
                    type="text"
                    name="department"
                    value={careerForm.department}
                    onChange={handleCareerChange}
                    required
                    placeholder={activeRoleConfig.defaultDept}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Qualification / Degree *
                  </label>
                  <input
                    type="text"
                    name="qualification"
                    value={careerForm.qualification}
                    onChange={handleCareerChange}
                    required
                    placeholder={activeRoleConfig.defaultQualification}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Years of Experience *
                  </label>
                  <input
                    type="number"
                    name="experienceYears"
                    min="0"
                    max="60"
                    value={careerForm.experienceYears}
                    onChange={handleCareerChange}
                    required
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {activeRoleConfig.needsLicense && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      {activeRoleConfig.licenseLabel}
                    </label>
                    <input
                      type="text"
                      name="licenseNumber"
                      value={careerForm.licenseNumber}
                      onChange={handleCareerChange}
                      placeholder="e.g., MCI-2026-88412"
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                    />
                  </div>
                )}

                <div className={activeRoleConfig.needsLicense ? '' : 'sm:col-span-2'}>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Work Availability
                  </label>
                  <select
                    name="availability"
                    value={careerForm.availability}
                    onChange={handleCareerChange}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                  >
                    <option value="FULL_TIME">Full-Time</option>
                    <option value="SHIFT_BASED">Rotational / ICU Shifts</option>
                    <option value="PART_TIME">Part-Time / Visiting</option>
                    <option value="ON_CALL">On-Call Emergency</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Clinical Experience & Cover Note
                </label>
                <textarea
                  name="coverNote"
                  rows={3}
                  value={careerForm.coverNote}
                  onChange={handleCareerChange}
                  placeholder="Briefly describe your ICU, OPD, emergency, or hospital operations experience..."
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setCareerModalOpen(false)}
                  className="px-5 py-2.5 rounded-full border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-2.5 rounded-full bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs shadow-lg shadow-sky-600/20 flex items-center gap-2 transition-all disabled:opacity-60"
                >
                  <Send className="w-3.5 h-3.5" />
                  {submitting
                    ? 'Submitting Application...'
                    : `Submit ${activeRoleConfig.title.split(' / ')[0]} Application`}
                </button>
              </div>
            </form>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default Home;
