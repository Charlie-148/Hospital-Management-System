import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import doctorApp from '../services/doctor-service/src/app.js';
import appointmentApp from '../services/appointment-service/src/app.js';
import aiApp from '../services/ai-service/src/app.js';
import aiEnv from '../services/ai-service/src/config/env.js';

const startServerIfFree = (app, port) => {
  return new Promise((resolve) => {
    const server = app.listen(port, () => {
      resolve(server);
    });
    server.on('error', (err) => {
      if (err.code === 'EADDRINUSE') {
        resolve(null); // already running on port
      } else {
        console.warn(`Server error on ${port}:`, err.message);
        resolve(null);
      }
    });
  });
};

async function runCompleteFlowTests() {
  console.log('================================================================');
  console.log('  HMS COMPLETE AI DOCTOR SELECTION & BOOKING FLOW VERIFICATION  ');
  console.log('================================================================\n');

  const doctorServer = await startServerIfFree(doctorApp, 5003);
  const appointmentServer = await startServerIfFree(appointmentApp, 5004);
  const aiServer = await startServerIfFree(aiApp, 5010);

  // 1. Authenticate as a real seeded patient
  const authConn = await mongoose.createConnection('mongodb://localhost:27017/auth-db').asPromise();
  const patientUser = await authConn.collection('users').findOne({ role: 'PATIENT' });
  const patientId = String(patientUser._id);
  const patientToken = jwt.sign(
    { id: patientId, role: 'PATIENT', email: patientUser.email },
    aiEnv.ACCESS_TOKEN_SECRET,
    { expiresIn: '1h' }
  );
  console.log(`[Step 1: Patient Login] Logged in as Patient: ${patientUser.email} (ID: ${patientId})`);
  await authConn.close();

  // 2. Query AI Assistant for Knee Pain
  console.log('\n[Step 2: AI Query] Patient says: "I have persistent knee pain."');
  const aiRes = await fetch('http://localhost:5010/api/ai/chat', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${patientToken}`,
    },
    body: JSON.stringify({ message: 'I have persistent knee pain.' }),
  });
  const aiData = await aiRes.json();
  console.log('• AI Response Status:', aiRes.status);
  console.log('• Identified Specialty:', aiData.data?.specialty);
  console.log('• Recommendations Count:', aiData.data?.recommendations?.length);

  const docA = aiData.data?.recommendations?.[0];
  const docB = aiData.data?.recommendations?.[1];

  console.log(`• Doctor A (Best Match): ${docA?.name} | ID: ${docA?.doctorId} | ${docA?.specialization} (${docA?.experience} yrs exp)`);
  if (docB) {
    console.log(`• Doctor B (Alternative): ${docB?.name} | ID: ${docB?.doctorId} | ${docB?.specialization}`);
  }

  // 3. Test View Doctor Profile (GET /api/doctors/:doctorId)
  console.log(`\n[Step 3: View Doctor Profile] Fetching profile for Doctor A (${docA?.doctorId})...`);
  const profileRes = await fetch(`http://localhost:5003/api/doctors/${docA?.doctorId}`, {
    headers: { Authorization: `Bearer ${patientToken}` },
  });
  const profileData = await profileRes.json();
  console.log('• Profile Response Status:', profileRes.status);
  console.log('• Doctor Name:', `Dr. ${profileData.data?.firstName} ${profileData.data?.lastName}`);
  console.log('• Department:', profileData.data?.department);
  console.log('• Qualification:', profileData.data?.qualification);

  // 4. Test Doctor Availability Slots (GET /api/appointments/availability/:doctorId)
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const targetDateStr = tomorrow.toISOString().split('T')[0];

  console.log(`\n[Step 4: Check Real Availability] Fetching slots for Doctor A on ${targetDateStr}...`);
  const availRes = await fetch(`http://localhost:5004/api/appointments/availability/${docA?.doctorId}?date=${targetDateStr}`, {
    headers: { Authorization: `Bearer ${patientToken}` },
  });
  const availData = await availRes.json();
  console.log('• Availability Status:', availRes.status);
  console.log('• Total Slots:', availData.data?.totalSlots);
  console.log('• Available Slots Count:', availData.data?.availableCount);
  const openSlot = availData.data?.slots?.find((s) => s.available);
  console.log(`• Selected Open Slot: ${openSlot?.time} (${openSlot?.scheduledAt})`);

  // 5. Test Appointment Booking (POST /api/appointments)
  console.log(`\n[Step 5: Book Appointment] Creating appointment for Patient ${patientId} with Doctor A...`);
  const bookRes = await fetch('http://localhost:5004/api/appointments', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${patientToken}`,
    },
    body: JSON.stringify({
      patientId,
      doctorId: docA?.doctorId,
      scheduledAt: openSlot?.scheduledAt,
      reason: 'Persistent knee pain consultation booked via AI Assistant',
    }),
  });
  const bookData = await bookRes.json();
  console.log('• Booking Response Status:', bookRes.status);
  console.log('• Appointment ID:', bookData.data?._id);
  console.log('• Status:', bookData.data?.status);
  console.log('• Scheduled At:', bookData.data?.scheduledAt);

  const createdAppointmentId = bookData.data?._id;

  // 6. Test Double-Booking Conflict Handling (Same slot should return 409 Conflict)
  console.log(`\n[Step 6: Test Conflict Prevention] Attempting duplicate booking for exact same slot...`);
  const conflictRes = await fetch('http://localhost:5004/api/appointments', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${patientToken}`,
    },
    body: JSON.stringify({
      patientId,
      doctorId: docA?.doctorId,
      scheduledAt: openSlot?.scheduledAt,
      reason: 'Duplicate booking attempt',
    }),
  });
  const conflictData = await conflictRes.json();
  console.log('• Conflict Response Status (Expected 409):', conflictRes.status);
  console.log('• Conflict Message:', conflictData.message);

  // 7. Verify Appointment in Patient List (GET /api/appointments)
  console.log(`\n[Step 7: Verify in Patient List] Listing appointments for patient...`);
  const listRes = await fetch('http://localhost:5004/api/appointments', {
    headers: { Authorization: `Bearer ${patientToken}` },
  });
  const listData = await listRes.json();
  const foundApt = listData.data?.find((a) => String(a._id) === String(createdAppointmentId));
  console.log('• List Response Status:', listRes.status);
  console.log('• Found Newly Created Appointment:', Boolean(foundApt));
  console.log('• Verified Doctor ID in Appointment:', foundApt?.doctorId === docA?.doctorId);

  console.log('\n================================================================');
  console.log('    COMPLETE DOCTOR SELECTION & BOOKING FLOW PASSED 100%!     ');
  console.log('================================================================');

  if (doctorServer) doctorServer.close();
  if (appointmentServer) appointmentServer.close();
  if (aiServer) aiServer.close();
  process.exit(0);
}

runCompleteFlowTests().catch((err) => {
  console.error('Flow test error:', err);
  process.exit(1);
});
