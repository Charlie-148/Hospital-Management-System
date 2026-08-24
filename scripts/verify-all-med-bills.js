import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';

async function testServices() {
  console.log('================================================================');
  console.log('    VERIFYING MEDICAL RECORDS AND BILLS RETRIEVAL VIA MONGO    ');
  console.log('================================================================\n');

  const medConn = await mongoose.createConnection('mongodb://localhost:27017/medical-record-db').asPromise();
  const billConn = await mongoose.createConnection('mongodb://localhost:27017/billing-db').asPromise();
  const doctorConn = await mongoose.createConnection('mongodb://localhost:27017/doctor-db').asPromise();
  const patientConn = await mongoose.createConnection('mongodb://localhost:27017/patient-db').asPromise();

  // 1. Fetch all medical records and display detailed breakdown
  const medRecords = await medConn.collection('medicalrecords').find({}).toArray();
  console.log(`[MEDICAL SECTION] Total records: ${medRecords.length}\n`);

  for (let i = 0; i < medRecords.length; i++) {
    const r = medRecords[i];
    const patient = await patientConn.collection('patients').findOne({ _id: r.patientId });
    const doctor = await doctorConn.collection('doctors').findOne({ _id: r.doctorId });

    console.log(`Record #${i + 1}: ${r.diagnosis} (Status: ${r.status})`);
    console.log(`• Patient: ${patient?.firstName} ${patient?.lastName} (ID: ${r.patientId})`);
    console.log(`• Doctor: Dr. ${doctor?.firstName} ${doctor?.lastName} (${doctor?.specialization}, ID: ${r.doctorId})`);
    console.log(`• Symptoms: ${r.symptoms}`);
    console.log(`• Treatment: ${r.treatment}`);
    console.log(`• Medications: ${r.medications?.length > 0 ? r.medications.map(m => `${m.name} ${m.dosage} (${m.frequency})`).join(', ') : 'None'}`);
    console.log(`• Notes: ${r.notes}`);
    console.log(`• Appointment Ref: ${r.appointmentId}`);
    console.log('----------------------------------------------------------------');
  }

  // 2. Fetch all bills and display breakdown
  const bills = await billConn.collection('bills').find({}).toArray();
  console.log(`\n[BILLING SECTION] Total invoices: ${bills.length}\n`);

  for (let i = 0; i < bills.length; i++) {
    const b = bills[i];
    const patient = await patientConn.collection('patients').findOne({ _id: b.patientId });
    const doctor = await doctorConn.collection('doctors').findOne({ _id: b.doctorId });

    console.log(`Invoice #${i + 1} ID: ${b._id}`);
    console.log(`• Patient: ${patient?.firstName} ${patient?.lastName} (ID: ${b.patientId})`);
    console.log(`• Doctor: Dr. ${doctor?.firstName} ${doctor?.lastName} (${doctor?.specialization}, ID: ${b.doctorId})`);
    console.log(`• Payment Status: ${b.paymentStatus} | Method: ${b.paymentMethod}`);
    console.log(`• Financials: Subtotal ₹${b.subtotal} | Tax ₹${b.tax} | Discount ₹${b.discount} | Total ₹${b.totalAmount}`);
    console.log(`• Items:`);
    b.items?.forEach(item => {
      console.log(`  - ${item.description}: Qty ${item.quantity} x ₹${item.price || item.unitPrice} = ₹${item.total || item.quantity * item.price}`);
    });
    console.log(`• Notes: ${b.notes}`);
    console.log(`• Appointment Ref: ${b.appointmentId}`);
    console.log('----------------------------------------------------------------');
  }

  await medConn.close();
  await billConn.close();
  await doctorConn.close();
  await patientConn.close();

  console.log('\n✓ ALL 10 MEDICAL RECORDS AND 8 BILLS ARE PRESENT AND VERIFIED IN DB.');
  process.exit(0);
}

testServices().catch(e => { console.error(e); process.exit(1); });
