import mongoose from "mongoose";

const medicationSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    dosage: { type: String, trim: true, default: "" },
    frequency: { type: String, trim: true, default: "" },
  },
  { _id: false }
);

const medicalRecordSchema = new mongoose.Schema(
  {
    patientId: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
    doctorId: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
    appointmentId: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
    diagnosis: { type: String, required: true, trim: true },
    symptoms: { type: String, trim: true, default: "" },
    treatment: { type: String, trim: true, default: "" },
    medications: { type: [medicationSchema], default: [] },
    notes: { type: String, trim: true, default: "" },
    status: { type: String, enum: ["ACTIVE", "RESOLVED", "ARCHIVED"], default: "ACTIVE", index: true },
    createdBy: { type: String, required: true, trim: true },
  },
  { timestamps: true }
);

const MedicalRecord = mongoose.model("MedicalRecord", medicalRecordSchema);

export default MedicalRecord;