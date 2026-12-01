import mongoose from "mongoose";

const appointmentSchema = new mongoose.Schema(
  {
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      ref: "Patient",
      index: true,
    },
    doctorId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      ref: "Doctor",
      index: true,
    },
    scheduledAt: {
      type: Date,
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: ["SCHEDULED", "COMPLETED", "CANCELLED", "NO_SHOW", "EXPIRED"],
      default: "SCHEDULED",
      index: true,
    },
    reminder1DaySent: {
      type: Boolean,
      default: false,
      index: true,
    },
    reminderSameDaySent: {
      type: Boolean,
      default: false,
      index: true,
    },
    patientEmail: {
      type: String,
      trim: true,
    },
    patientPhone: {
      type: String,
      trim: true,
    },
    doctorName: {
      type: String,
      trim: true,
    },
    doctorSpecialization: {
      type: String,
      trim: true,
    },
    doctorDepartment: {
      type: String,
      trim: true,
    },
    appointmentCharges: {
      type: Number,
      min: 5,
      max: 30,
      default: 15,
    },
    patientName: {
      type: String,
      trim: true,
    },
    reason: {
      type: String,
      trim: true,
      default: "",
    },
    notes: {
      type: String,
      trim: true,
      default: "",
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

appointmentSchema.index({ doctorId: 1, scheduledAt: 1 }, { unique: false });
appointmentSchema.index({ patientId: 1, scheduledAt: 1 }, { unique: false });

const Appointment = mongoose.model("Appointment", appointmentSchema);

export default Appointment;
