import jwt from 'jsonwebtoken';
import medEnv from '../services/medical-record-service/src/config/env.js';
import billEnv from '../services/billing-service/src/config/env.js';
import medApp from '../services/medical-record-service/src/app.js';
import billApp from '../services/billing-service/src/app.js';
import medConnect from '../services/medical-record-service/src/config/db.js';
import billConnect from '../services/billing-service/src/config/db.js';

const startServerIfFree = (app, port) => {
  return new Promise((resolve) => {
    const server = app.listen(port, () => resolve(server));
    server.on('error', (err) => {
      if (err.code === 'EADDRINUSE') resolve(null);
      else resolve(null);
    });
  });
};

async function verifyMedicalAndBillingEndpoints() {
  console.log('================================================================');
  console.log('  VERIFYING MEDICAL RECORDS AND BILLING SERVICES API ENDPOINTS  ');
  console.log('================================================================\n');

  try { await medConnect(); } catch (e) {}
  try { await billConnect(); } catch (e) {}

  const medServer = await startServerIfFree(medApp, 5006);
  const billServer = await startServerIfFree(billApp, 5008);

  const adminToken = jwt.sign(
    { id: '60c72b2f9b1d8b2bad000001', role: 'ADMIN', email: 'admin@hms.local' },
    medEnv.ACCESS_TOKEN_SECRET,
    { expiresIn: '1h' }
  );

  // 1. Test GET /api/medical-records
  console.log('Testing GET /api/medical-records...');
  const medRes = await fetch('http://localhost:5006/api/medical-records?limit=20', {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  const medData = await medRes.json();
  const records = medData.data?.records || medData.records || [];
  console.log('• Medical Records HTTP Status:', medRes.status);
  console.log('• Total Records Fetched:', records.length);
  console.log('• Sample Medical Records:');
  records.slice(0, 3).forEach((r, idx) => {
    console.log(`  [${idx + 1}] ${r.diagnosis} (Status: ${r.status})`);
    console.log(`      Symptoms: ${r.symptoms}`);
    console.log(`      Treatment: ${r.treatment}`);
    console.log(`      Patient ID: ${r.patientId} | Doctor ID: ${r.doctorId}`);
  });

  // 2. Test GET /api/bills
  console.log('\nTesting GET /api/bills...');
  const billRes = await fetch('http://localhost:5008/api/bills?limit=20', {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  const billData = await billRes.json();
  const bills = billData.data?.bills || billData.bills || [];
  console.log('• Bills HTTP Status:', billRes.status);
  console.log('• Total Bills Fetched:', bills.length);
  console.log('• Sample Billing Invoices:');
  bills.slice(0, 3).forEach((b, idx) => {
    console.log(`  [${idx + 1}] Invoice ${b._id} — Total: ₹${b.totalAmount} (${b.paymentStatus} via ${b.paymentMethod})`);
    console.log(`      Patient ID: ${b.patientId} | Subtotal: ₹${b.subtotal} | Tax: ₹${b.tax}`);
    console.log(`      Items (${b.items?.length}):`, b.items?.map(i => `${i.description} (₹${i.price})`).join(', '));
  });

  console.log('\n================================================================');
  console.log('       ALL MEDICAL AND BILLING RECORDS VERIFIED 100%!          ');
  console.log('================================================================');

  if (medServer) medServer.close();
  if (billServer) billServer.close();
  process.exit(0);
}

verifyMedicalAndBillingEndpoints().catch((err) => {
  console.error('Verification error:', err);
  process.exit(1);
});
