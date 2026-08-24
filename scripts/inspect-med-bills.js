import mongoose from 'mongoose';

async function verifyDatabases() {
  const medConn = await mongoose.createConnection('mongodb://127.0.0.1:27017/medical-record-db').asPromise();
  const billConn = await mongoose.createConnection('mongodb://127.0.0.1:27017/billing-db').asPromise();
  const apptConn = await mongoose.createConnection('mongodb://127.0.0.1:27017/appointment-db').asPromise();

  const medRecords = await medConn.collection('medicalrecords').find({}).toArray();
  const bills = await billConn.collection('bills').find({}).toArray();
  const appts = await apptConn.collection('appointments').find({}).toArray();

  console.log('================================================================');
  console.log('         DATABASE CONTENTS FOR MEDICAL & BILLING SECTION        ');
  console.log('================================================================\n');

  console.log(`• Medical Records in medical-record-db: ${medRecords.length}`);
  medRecords.forEach((r, i) => {
    console.log(`  [${i + 1}] Diagnosis: ${r.diagnosis} (Status: ${r.status})`);
    console.log(`      Symptoms: ${r.symptoms}`);
    console.log(`      Treatment: ${r.treatment}`);
    console.log(`      Medications: ${r.medications?.map(m => `${m.name} (${m.dosage}, ${m.frequency})`).join(', ') || 'None'}`);
    console.log(`      Patient ID: ${r.patientId} | Doctor ID: ${r.doctorId} | Appt ID: ${r.appointmentId}`);
  });

  console.log(`\n• Billing Invoices in billing-db: ${bills.length}`);
  bills.forEach((b, i) => {
    console.log(`  [${i + 1}] Invoice ID: ${b._id} | Total: ₹${b.totalAmount} (${b.paymentStatus} via ${b.paymentMethod})`);
    console.log(`      Subtotal: ₹${b.subtotal} | Tax: ₹${b.tax} | Discount: ₹${b.discount}`);
    console.log(`      Line Items: ${b.items?.map(item => `${item.description} (Qty: ${item.quantity}, Price: ₹${item.price}, Total: ₹${item.total})`).join('; ')}`);
    console.log(`      Patient ID: ${b.patientId} | Doctor ID: ${b.doctorId} | Appt ID: ${b.appointmentId}`);
  });

  await medConn.close();
  await billConn.close();
  await apptConn.close();
}

verifyDatabases();
