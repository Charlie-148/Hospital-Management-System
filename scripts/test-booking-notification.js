import { sendAppointmentBookingConfirmation } from "../services/appointment-service/src/utils/appointmentNotifier.js";

async function runTest() {
  console.log("Testing appointment booking confirmation email dispatch...");

  const mockAppointment = {
    _id: "672b1234567890abcdef1234",
    patientId: "672b1234567890abcdef5678",
    doctorId: "672b1234567890abcdef9999",
    scheduledAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // tomorrow
    reason: "Severe back pain and general checkup",
    patientEmail: "suryansh1807@gmail.com",
    patientPhone: "9876543210",
    patientName: "Suryansh Singh",
    doctorName: "Dr. Rajesh Sharma",
    doctorSpecialization: "Orthopedic Surgery",
    doctorDepartment: "Orthopedics & Spine",
    save: async () => {},
  };

  const mockActor = {
    id: "672b1234567890abcdef5678",
    email: "suryansh1807@gmail.com",
    role: "PATIENT",
    firstName: "Suryansh",
    lastName: "Singh",
  };

  try {
    await sendAppointmentBookingConfirmation(mockAppointment, mockActor);
    console.log("Confirmation test completed!");
  } catch (err) {
    console.error("Test failed:", err);
  }
}

runTest();

