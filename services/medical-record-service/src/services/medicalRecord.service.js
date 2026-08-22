import MedicalRecord from "../models/medicalRecord.model.js";

export const createMedicalRecord = (data) => MedicalRecord.create(data);

export const getMedicalRecords = async ({ page, limit, ...filters }) => {
  const skip = (page - 1) * limit;
  const [records, total] = await Promise.all([
    MedicalRecord.find(filters).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    MedicalRecord.countDocuments(filters),
  ]);

  return { records, pagination: { page, limit, total, pages: Math.ceil(total / limit) } };
};

export const getMedicalRecordById = (id) => MedicalRecord.findById(id).lean();

export const getMedicalRecordsByField = (field, value) =>
  MedicalRecord.find({ [field]: value }).sort({ createdAt: -1 }).lean();

export const updateMedicalRecord = (id, data) =>
  MedicalRecord.findByIdAndUpdate(id, data, { new: true, runValidators: true }).lean();

export const deleteMedicalRecord = (id) => MedicalRecord.findByIdAndDelete(id).lean();