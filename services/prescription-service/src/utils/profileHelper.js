import jwt from "jsonwebtoken";
import env from "../config/env.js";

const doctorProfileCache = new Map();
const patientProfileCache = new Map();

export const getDoctorProfileId = async (userId) => {
  if (!userId) return null;
  const key = String(userId);
  if (doctorProfileCache.has(key)) return doctorProfileCache.get(key);

  try {
    const token = jwt.sign({ id: key, role: "ADMIN" }, env.ACCESS_TOKEN_SECRET, { expiresIn: "5m" });
    const doctorServiceUrl = process.env.DOCTOR_SERVICE_URL || "http://localhost:5003";
    const response = await fetch(`${doctorServiceUrl}/api/doctors/user/${key}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (response.ok) {
      const json = await response.json();
      const profile = json.data || json;
      if (profile?._id) {
        doctorProfileCache.set(key, String(profile._id));
        return String(profile._id);
      }
    }
  } catch (e) {
    console.warn(`[ProfileHelper] Could not fetch doctor profile for userId ${userId}:`, e.message);
  }
  return null;
};

export const getPatientProfileId = async (userId) => {
  if (!userId) return null;
  const key = String(userId);
  if (patientProfileCache.has(key)) return patientProfileCache.get(key);

  try {
    const token = jwt.sign({ id: key, role: "ADMIN" }, env.ACCESS_TOKEN_SECRET, { expiresIn: "5m" });
    const patientServiceUrl = process.env.PATIENT_SERVICE_URL || "http://localhost:5002";
    const response = await fetch(`${patientServiceUrl}/api/patients/user/${key}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (response.ok) {
      const json = await response.json();
      const profile = json.data || json;
      if (profile?._id) {
        patientProfileCache.set(key, String(profile._id));
        return String(profile._id);
      }
    }
  } catch (e) {
    console.warn(`[ProfileHelper] Could not fetch patient profile for userId ${userId}:`, e.message);
  }
  return null;
};

