import React, { useState, useEffect } from 'react';
import { aiApi } from '../../api/ai.api';
import Card from '../../components/ui/Card';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import {
  Sparkles,
  FileText,
  Activity,
  Pill,
  AlertCircle,
  CheckCircle2,
  ShieldAlert,
  PlusCircle,
  MinusCircle,
} from 'lucide-react';

export const AiAssistant = () => {
  const [activeTab, setActiveTab] = useState('summary'); // 'summary' | 'symptoms' | 'prescription'
  const [healthStatus, setHealthStatus] = useState({ status: 'checking', message: '' });

  // Tab 1: Record Summary State
  const [summaryForm, setSummaryForm] = useState({
    diagnosis: 'Type 2 Diabetes Mellitus with Mild Neuropathy',
    symptoms: 'Polyuria, polydipsia, mild tingling in bilateral lower extremities',
    treatment: 'Metformin 500mg BID, dietary counseling, moderate aerobic exercise',
    notes: 'HbA1c was 7.8% at baseline. Patient advised for follow-up in 3 months.',
  });
  const [summaryResult, setSummaryResult] = useState('');
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [summaryError, setSummaryError] = useState('');

  // Tab 2: Symptoms Analysis State
  const [symptomsForm, setSymptomsForm] = useState({
    symptoms: 'Severe throbbing headache on right side with nausea and sensitivity to light for 2 days',
    age: 32,
    gender: 'Female',
  });
  const [symptomsResult, setSymptomsResult] = useState('');
  const [symptomsLoading, setSymptomsLoading] = useState(false);
  const [symptomsError, setSymptomsError] = useState('');

  // Tab 3: Prescription Explanation State
  const [medicines, setMedicines] = useState([
    { name: 'Amoxicillin', dose: '500mg', frequency: 'Three times daily after meals' },
    { name: 'Paracetamol', dose: '650mg', frequency: 'Every 6 hours as needed for fever' },
  ]);
  const [prescriptionResult, setPrescriptionResult] = useState('');
  const [prescriptionLoading, setPrescriptionLoading] = useState(false);
  const [prescriptionError, setPrescriptionError] = useState('');

  useEffect(() => {
    const checkAiHealth = async () => {
      try {
        const res = await aiApi.getHealth();
        setHealthStatus({
          status: 'online',
          message: res.message || 'AI service operational',
        });
      } catch {
        setHealthStatus({
          status: 'offline',
          message: 'AI Service currently unavailable',
        });
      }
    };
    checkAiHealth();
  }, []);

  const handleSummarizeRecord = async (e) => {
    e.preventDefault();
    setSummaryLoading(true);
    setSummaryError('');
    setSummaryResult('');

    try {
      const response = await aiApi.summarizeRecord({
        diagnosis: summaryForm.diagnosis.trim(),
        symptoms: summaryForm.symptoms.trim(),
        treatment: summaryForm.treatment.trim() || undefined,
        notes: summaryForm.notes.trim() || undefined,
      });
      setSummaryResult(response.data?.summary || response.summary || 'Summary generated.');
    } catch (err) {
      setSummaryError(err.userMessage || 'Failed to summarize medical record');
    } finally {
      setSummaryLoading(false);
    }
  };

  const handleAnalyzeSymptoms = async (e) => {
    e.preventDefault();
    setSymptomsLoading(true);
    setSymptomsError('');
    setSymptomsResult('');

    try {
      const response = await aiApi.analyzeSymptoms({
        symptoms: symptomsForm.symptoms.trim(),
        age: Number(symptomsForm.age) || 30,
        gender: symptomsForm.gender.trim(),
      });
      setSymptomsResult(response.data?.summary || response.summary || 'Analysis complete.');
    } catch (err) {
      setSymptomsError(err.userMessage || 'Failed to analyze symptoms');
    } finally {
      setSymptomsLoading(false);
    }
  };

  const handleAddMedicine = () => {
    setMedicines((prev) => [...prev, { name: '', dose: '', frequency: '' }]);
  };

  const handleRemoveMedicine = (index) => {
    if (medicines.length === 1) return;
    setMedicines((prev) => prev.filter((_, i) => i !== index));
  };

  const handleMedicineChange = (index, field, value) => {
    const updated = [...medicines];
    updated[index][field] = value;
    setMedicines(updated);
  };

  const handleSummarizePrescription = async (e) => {
    e.preventDefault();
    setPrescriptionLoading(true);
    setPrescriptionError('');
    setPrescriptionResult('');

    try {
      const payload = {
        medicines: medicines.map((m) => ({
          name: m.name.trim(),
          dose: m.dose.trim(),
          frequency: m.frequency.trim(),
        })),
      };

      const response = await aiApi.prescriptionSummary(payload);
      setPrescriptionResult(response.data?.summary || response.summary || 'Explanation generated.');
    } catch (err) {
      setPrescriptionError(err.userMessage || 'Failed to explain prescription');
    } finally {
      setPrescriptionLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-indigo-700 via-purple-700 to-sky-700 rounded-xl p-6 text-white shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <Sparkles className="w-6 h-6 text-amber-300" />
            <h1 className="text-2xl font-bold">AI Clinical Assistant</h1>
          </div>
          <p className="text-purple-100 text-sm mt-1">
            Intelligent medical record summarization, symptom triage insights & prescription guidance
          </p>
        </div>

        {/* AI Health Badge */}
        <div className="flex items-center space-x-2 bg-black/20 px-3 py-1.5 rounded-lg text-xs backdrop-blur-sm">
          <div
            className={`w-2.5 h-2.5 rounded-full ${
              healthStatus.status === 'online'
                ? 'bg-emerald-400 animate-pulse'
                : healthStatus.status === 'checking'
                ? 'bg-amber-400'
                : 'bg-rose-400'
            }`}
          />
          <span className="font-medium">
            AI Engine: {healthStatus.status === 'online' ? 'Active & Ready' : healthStatus.message}
          </span>
        </div>
      </div>

      {/* Medical Disclaimer Alert */}
      <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl flex items-start space-x-3 text-amber-900 text-xs shadow-sm">
        <ShieldAlert className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
        <div>
          <span className="font-bold block text-sm mb-0.5">Important Medical Notice</span>
          <p className="leading-relaxed">
            All AI-generated responses, summaries, and symptom analyses are intended solely for general
            informational and administrative assistance. They do not replace formal clinical diagnosis, professional
            medical evaluation, or emergency health intervention by licensed physicians.
          </p>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="flex border-b border-slate-200 space-x-2 text-xs font-semibold">
        <button
          type="button"
          onClick={() => setActiveTab('summary')}
          className={`pb-3 px-4 flex items-center space-x-2 border-b-2 transition-colors ${
            activeTab === 'summary'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>Record Summarization</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('symptoms')}
          className={`pb-3 px-4 flex items-center space-x-2 border-b-2 transition-colors ${
            activeTab === 'symptoms'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          <Activity className="w-4 h-4" />
          <span>Symptom Analysis</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('prescription')}
          className={`pb-3 px-4 flex items-center space-x-2 border-b-2 transition-colors ${
            activeTab === 'prescription'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          <Pill className="w-4 h-4" />
          <span>Prescription Guide</span>
        </button>
      </div>

      {/* Tab 1: Medical Record Summary */}
      {activeTab === 'summary' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card title="Medical Record Input" subtitle="Enter patient diagnosis, findings & notes">
            {summaryError && (
              <div className="mb-4 p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg text-xs flex items-center">
                <AlertCircle className="w-4 h-4 mr-2 flex-shrink-0" />
                <span>{summaryError}</span>
              </div>
            )}

            <form onSubmit={handleSummarizeRecord} className="space-y-4 text-xs">
              <Input
                label="Diagnosis"
                required
                value={summaryForm.diagnosis}
                onChange={(e) => setSummaryForm({ ...summaryForm, diagnosis: e.target.value })}
              />

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Symptoms <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows="3"
                  required
                  value={summaryForm.symptoms}
                  onChange={(e) => setSummaryForm({ ...summaryForm, symptoms: e.target.value })}
                  className="w-full rounded-md border border-slate-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Treatment Regimen</label>
                <textarea
                  rows="2"
                  value={summaryForm.treatment}
                  onChange={(e) => setSummaryForm({ ...summaryForm, treatment: e.target.value })}
                  className="w-full rounded-md border border-slate-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Clinical Notes</label>
                <textarea
                  rows="2"
                  value={summaryForm.notes}
                  onChange={(e) => setSummaryForm({ ...summaryForm, notes: e.target.value })}
                  className="w-full rounded-md border border-slate-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <Button type="submit" variant="primary" loading={summaryLoading} icon={Sparkles} className="w-full">
                Generate Concise Summary
              </Button>
            </form>
          </Card>

          <Card title="Generated AI Summary" subtitle="Concise overview formatted for healthcare professionals">
            {summaryLoading ? (
              <LoadingSpinner message="Analyzing and synthesizing record..." size="lg" className="min-h-[250px]" />
            ) : summaryResult ? (
              <div className="p-4 bg-indigo-50/50 border border-indigo-200 rounded-xl space-y-3">
                <div className="flex items-center space-x-2 text-indigo-800 font-semibold text-xs">
                  <Sparkles className="w-4 h-4 text-indigo-600" />
                  <span>Clinical Brief</span>
                </div>
                <p className="text-slate-800 text-xs leading-relaxed whitespace-pre-wrap">{summaryResult}</p>
              </div>
            ) : (
              <p className="text-slate-400 text-xs text-center py-12">
                Fill the record inputs on the left and click "Generate Concise Summary" to see the output here.
              </p>
            )}
          </Card>
        </div>
      )}

      {/* Tab 2: Symptom Analysis */}
      {activeTab === 'symptoms' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card title="Symptom Details" subtitle="Input patient reported symptoms and age demographics">
            {symptomsError && (
              <div className="mb-4 p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg text-xs flex items-center">
                <AlertCircle className="w-4 h-4 mr-2 flex-shrink-0" />
                <span>{symptomsError}</span>
              </div>
            )}

            <form onSubmit={handleAnalyzeSymptoms} className="space-y-4 text-xs">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Observed / Reported Symptoms <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows="4"
                  required
                  placeholder="Describe all symptoms, severity, duration, and onset..."
                  value={symptomsForm.symptoms}
                  onChange={(e) => setSymptomsForm({ ...symptomsForm, symptoms: e.target.value })}
                  className="w-full rounded-md border border-slate-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <Input
                  label="Patient Age"
                  type="number"
                  min="0"
                  max="120"
                  required
                  value={symptomsForm.age}
                  onChange={(e) => setSymptomsForm({ ...symptomsForm, age: e.target.value })}
                />
                <Input
                  label="Gender"
                  required
                  value={symptomsForm.gender}
                  onChange={(e) => setSymptomsForm({ ...symptomsForm, gender: e.target.value })}
                />
              </div>

              <Button type="submit" variant="primary" loading={symptomsLoading} icon={Sparkles} className="w-full">
                Analyze Symptoms
              </Button>
            </form>
          </Card>

          <Card title="AI Analysis & Insights" subtitle="Potential causes, warning signs, and recommendations">
            {symptomsLoading ? (
              <LoadingSpinner message="Consulting clinical intelligence..." size="lg" className="min-h-[250px]" />
            ) : symptomsResult ? (
              <div className="p-4 bg-sky-50/50 border border-sky-200 rounded-xl space-y-3">
                <div className="flex items-center space-x-2 text-sky-800 font-semibold text-xs">
                  <Activity className="w-4 h-4 text-sky-600" />
                  <span>Clinical Perspective</span>
                </div>
                <div className="text-slate-800 text-xs leading-relaxed whitespace-pre-wrap">
                  {symptomsResult}
                </div>
              </div>
            ) : (
              <p className="text-slate-400 text-xs text-center py-12">
                Submit symptoms on the left to receive AI triage insights and possible health indications.
              </p>
            )}
          </Card>
        </div>
      )}

      {/* Tab 3: Prescription Summary */}
      {activeTab === 'prescription' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card title="Medications List" subtitle="Enter prescribed medications, doses, and schedules">
            {prescriptionError && (
              <div className="mb-4 p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg text-xs flex items-center">
                <AlertCircle className="w-4 h-4 mr-2 flex-shrink-0" />
                <span>{prescriptionError}</span>
              </div>
            )}

            <form onSubmit={handleSummarizePrescription} className="space-y-4 text-xs">
              <div className="flex justify-between items-center">
                <span className="font-semibold text-slate-700">Medicines</span>
                <button
                  type="button"
                  onClick={handleAddMedicine}
                  className="text-sky-600 hover:text-sky-800 font-medium flex items-center"
                >
                  <PlusCircle className="w-3.5 h-3.5 mr-1" /> Add Medication
                </button>
              </div>

              <div className="space-y-3">
                {medicines.map((m, idx) => (
                  <div key={idx} className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-2 relative">
                    <div className="flex justify-between items-center">
                      <span className="font-medium text-slate-700">Medication #{idx + 1}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveMedicine(idx)}
                        disabled={medicines.length === 1}
                        className="text-slate-400 hover:text-rose-600 disabled:opacity-30"
                      >
                        <MinusCircle className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <Input
                        label="Medicine Name"
                        required
                        placeholder="e.g. Amoxicillin"
                        value={m.name}
                        onChange={(e) => handleMedicineChange(idx, 'name', e.target.value)}
                      />
                      <Input
                        label="Dose"
                        required
                        placeholder="e.g. 500mg"
                        value={m.dose}
                        onChange={(e) => handleMedicineChange(idx, 'dose', e.target.value)}
                      />
                    </div>

                    <Input
                      label="Frequency / Timing"
                      required
                      placeholder="e.g. Twice daily after meals"
                      value={m.frequency}
                      onChange={(e) => handleMedicineChange(idx, 'frequency', e.target.value)}
                    />
                  </div>
                ))}
              </div>

              <Button type="submit" variant="primary" loading={prescriptionLoading} icon={Sparkles} className="w-full">
                Explain Prescription in Simple Terms
              </Button>
            </form>
          </Card>

          <Card title="Patient-Friendly Explanation" subtitle="Plain language medication guide">
            {prescriptionLoading ? (
              <LoadingSpinner message="Translating medical prescription..." size="lg" className="min-h-[250px]" />
            ) : prescriptionResult ? (
              <div className="p-4 bg-emerald-50/50 border border-emerald-200 rounded-xl space-y-3">
                <div className="flex items-center space-x-2 text-emerald-800 font-semibold text-xs">
                  <Pill className="w-4 h-4 text-emerald-600" />
                  <span>Patient Guide</span>
                </div>
                <div className="text-slate-800 text-xs leading-relaxed whitespace-pre-wrap">
                  {prescriptionResult}
                </div>
              </div>
            ) : (
              <p className="text-slate-400 text-xs text-center py-12">
                Provide medicines on the left to generate clear, plain-language patient instructions.
              </p>
            )}
          </Card>
        </div>
      )}
    </div>
  );
};

export default AiAssistant;
