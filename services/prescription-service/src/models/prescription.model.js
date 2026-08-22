import mongoose from "mongoose";

const medicineSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    dosage: { type: String, required: true, trim: true },
    frequency: { type: String, required: true, trim: true },
    duration: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const prescriptionSchema = new mongoose.Schema(
  {
    patientId: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
    doctorId: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
    appointmentId: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
    medicines: { type: [medicineSchema], required: true, validate: (value) => value.length > 0 },
    instructions: { type: String, trim: true, default: "" },
    status: {
      type: String,
      enum: ["PRESCRIBED", "COMPLETED", "CANCELLED"],
      default: "PRESCRIBED",
      index: true,
    },
    prescribedAt: { type: Date, default: Date.now },
    createdBy: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
  },
  { timestamps: true }
);

const Prescription = mongoose.model("Prescription", prescriptionSchema);

export default Prescription;