import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config();

const ATLAS_BASE = "mongodb+srv://suryansh9088_db_user:13e4SgdTP5Pcjdri@cluster0.mnd7c5i.mongodb.net";

async function seedMedicalAndBilling() {
  console.log('================================================================');
  console.log('  SEEDING MEDICAL RECORDS AND BILLING INVOICES INTO MONGODB     ');
  console.log('================================================================\n');

  // Database Connections
  const patientConn = await mongoose.createConnection(process.env.PATIENT_MONGO_URI || `${ATLAS_BASE}/patient-db?retryWrites=true&w=majority`).asPromise();
  const doctorConn = await mongoose.createConnection(process.env.DOCTOR_MONGO_URI || `${ATLAS_BASE}/doctor-db?retryWrites=true&w=majority`).asPromise();
  const apptConn = await mongoose.createConnection(process.env.APPOINTMENT_MONGO_URI || `${ATLAS_BASE}/appointment-db?retryWrites=true&w=majority`).asPromise();
  const medConn = await mongoose.createConnection(process.env.MEDICAL_RECORD_MONGO_URI || `${ATLAS_BASE}/medical-record-db?retryWrites=true&w=majority`).asPromise();
  const billConn = await mongoose.createConnection(process.env.BILLING_MONGO_URI || `${ATLAS_BASE}/billing-db?retryWrites=true&w=majority`).asPromise();
  const authConn = await mongoose.createConnection(process.env.AUTH_MONGO_URI || `${ATLAS_BASE}/auth-db?retryWrites=true&w=majority`).asPromise();

  // Find Admin User for createdBy
  const adminUser = await authConn.collection('users').findOne({ role: 'ADMIN' });
  const adminId = adminUser ? adminUser._id : new mongoose.Types.ObjectId();

  // Fetch available patients
  const allPatients = await patientConn.collection('patients').find({}).toArray();
  const targetPatient = allPatients.find((p) => String(p._id) === '6a89a83e18adb797becc9ac8') || allPatients[0];
  const patientPool = [targetPatient, ...allPatients.filter((p) => String(p._id) !== String(targetPatient._id))];

  // Fetch doctors by department/specialty
  const allDoctors = await doctorConn.collection('doctors').find({}).toArray();
  const findDoctor = (deptKeywords) => {
    return allDoctors.find((d) =>
      deptKeywords.some(
        (kw) =>
          d.specialization.toLowerCase().includes(kw.toLowerCase()) ||
          d.department.toLowerCase().includes(kw.toLowerCase())
      )
    ) || allDoctors[0];
  };

  const docCardio = findDoctor(['Cardio']);
  const docEndo = findDoctor(['Endocrin', 'Internal Medicine', 'General Physician']);
  const docNeuro = findDoctor(['Neuro']);
  const docOrtho = findDoctor(['Ortho', 'Joint']);
  const docPulmo = findDoctor(['Pulmon', 'Chest']);
  const docGastro = findDoctor(['Gastro']);
  const docDerma = findDoctor(['Derma', 'Skin']);
  const docUro = findDoctor(['Urolog']);
  const docInternal = findDoctor(['Internal Medicine', 'General Medicine', 'Hematol']);
  const docEnt = findDoctor(['ENT', 'Allerg']);

  const doctorMapping = [
    docCardio,
    docEndo,
    docNeuro,
    docOrtho,
    docPulmo,
    docGastro,
    docDerma,
    docUro,
    docInternal,
    docEnt,
  ];

  // 1. Create or Find Matching Appointments
  const appointmentIds = [];
  for (let i = 0; i < 10; i++) {
    const patient = patientPool[i % patientPool.length];
    const doctor = doctorMapping[i % doctorMapping.length];
    const scheduledDate = new Date(Date.now() - (10 - i) * 86400000);

    const appt = await apptConn.collection('appointments').findOneAndUpdate(
      {
        patientId: patient._id,
        doctorId: doctor._id,
        reason: `Consultation for ${i === 0 ? 'Cardiology' : 'Specialist Visit'}`,
      },
      {
        $setOnInsert: {
          patientId: patient._id,
          doctorId: doctor._id,
          scheduledAt: scheduledDate,
          status: 'COMPLETED',
          reason: `Consultation for ${i === 0 ? 'Cardiology' : 'Specialist Visit'}`,
          notes: 'Completed clinical examination and assessment.',
          createdBy: adminId,
          createdAt: scheduledDate,
          updatedAt: scheduledDate,
        },
      },
      { upsert: true, returnDocument: 'after' }
    );

    appointmentIds.push(appt?._id || appt?.value?._id || new mongoose.Types.ObjectId());
  }

  // 2. Seed Medical Records (10 records)
  const rawMedicalRecords = [
    {
      patientIndex: 0,
      doctor: docCardio,
      diagnosis: 'Hypertension',
      symptoms: ['headache', 'dizziness', 'fatigue'],
      treatment: 'Lifestyle modification and regular blood pressure monitoring',
      medications: [
        {
          name: 'Amlodipine',
          dosage: '5 mg',
          frequency: 'Once daily',
        },
      ],
      notes: 'Blood pressure elevated during examination. Follow-up recommended.',
      status: 'ACTIVE',
    },
    {
      patientIndex: 1,
      doctor: docEndo,
      diagnosis: 'Type 2 Diabetes',
      symptoms: ['increased thirst', 'frequent urination', 'fatigue'],
      treatment: 'Dietary management and blood glucose monitoring',
      medications: [
        {
          name: 'Metformin',
          dosage: '500 mg',
          frequency: 'Twice daily',
        },
      ],
      notes: 'Patient advised to monitor blood glucose regularly.',
      status: 'ACTIVE',
    },
    {
      patientIndex: 2,
      doctor: docNeuro,
      diagnosis: 'Migraine',
      symptoms: ['severe headache', 'nausea', 'sensitivity to light'],
      treatment: 'Rest, hydration and migraine management',
      medications: [],
      notes: 'Patient advised to maintain a headache diary.',
      status: 'ACTIVE',
    },
    {
      patientIndex: 3,
      doctor: docOrtho,
      diagnosis: 'Knee Osteoarthritis',
      symptoms: ['knee pain', 'joint stiffness', 'difficulty walking'],
      treatment: 'Physiotherapy and activity modification',
      medications: [],
      notes: 'Orthopedic follow-up recommended.',
      status: 'ACTIVE',
    },
    {
      patientIndex: 4,
      doctor: docPulmo,
      diagnosis: 'Bronchial Asthma',
      symptoms: ['wheezing', 'shortness of breath', 'cough'],
      treatment: 'Respiratory management and trigger avoidance',
      medications: [],
      notes: 'Patient advised to avoid known respiratory triggers.',
      status: 'ACTIVE',
    },
    {
      patientIndex: 5,
      doctor: docGastro,
      diagnosis: 'Acid Reflux',
      symptoms: ['heartburn', 'acidic taste', 'bloating'],
      treatment: 'Dietary modification and gastroenterology follow-up',
      medications: [],
      notes: 'Advised to avoid large meals close to bedtime.',
      status: 'ACTIVE',
    },
    {
      patientIndex: 6,
      doctor: docDerma,
      diagnosis: 'Dermatitis',
      symptoms: ['skin rash', 'itching', 'redness'],
      treatment: 'Skin care and avoidance of suspected irritants',
      medications: [],
      notes: 'Dermatology follow-up if symptoms persist.',
      status: 'ACTIVE',
    },
    {
      patientIndex: 7,
      doctor: docUro,
      diagnosis: 'Urinary Tract Infection',
      symptoms: ['painful urination', 'frequent urination', 'lower abdominal discomfort'],
      treatment: 'Medical evaluation and hydration',
      medications: [],
      notes: 'Laboratory evaluation recommended.',
      status: 'ACTIVE',
    },
    {
      patientIndex: 8,
      doctor: docInternal,
      diagnosis: 'Iron Deficiency Anemia',
      symptoms: ['fatigue', 'weakness', 'pale skin'],
      treatment: 'Dietary assessment and laboratory monitoring',
      medications: [],
      notes: 'Follow-up blood tests recommended.',
      status: 'ACTIVE',
    },
    {
      patientIndex: 9,
      doctor: docEnt,
      diagnosis: 'Allergic Rhinitis',
      symptoms: ['sneezing', 'runny nose', 'nasal congestion'],
      treatment: 'Allergen avoidance and symptomatic management',
      medications: [],
      notes: 'Patient advised to identify and avoid known triggers.',
      status: 'ACTIVE',
    },
  ];

  console.log('Inserting 10 Medical Records into medical-record-db...');
  const insertedMedRecords = [];
  for (let i = 0; i < rawMedicalRecords.length; i++) {
    const raw = rawMedicalRecords[i];
    const patient = patientPool[raw.patientIndex % patientPool.length];
    const doctor = raw.doctor;
    const appointmentId = appointmentIds[i];

    const symptomsStr = Array.isArray(raw.symptoms) ? raw.symptoms.join(', ') : raw.symptoms;

    const docRecord = {
      patientId: patient._id,
      doctorId: doctor._id,
      appointmentId,
      diagnosis: raw.diagnosis,
      symptoms: symptomsStr,
      treatment: raw.treatment,
      medications: raw.medications || [],
      notes: raw.notes || '',
      status: raw.status || 'ACTIVE',
      createdBy: String(doctor._id || adminId),
      createdAt: new Date(Date.now() - (10 - i) * 86400000),
      updatedAt: new Date(Date.now() - (10 - i) * 86400000),
    };

    const inserted = await medConn.collection('medicalrecords').insertOne(docRecord);
    insertedMedRecords.push({ ...docRecord, _id: inserted.insertedId });
  }
  console.log(`✓ Seeded ${insertedMedRecords.length} medical records successfully.`);

  // 3. Seed Bills (8 records)
  const rawBills = [
    {
      patientIndex: 0,
      doctor: docCardio,
      appointmentIndex: 0,
      items: [
        {
          description: 'Cardiology Consultation',
          quantity: 1,
          price: 800,
          unitPrice: 800,
          total: 800,
        },
      ],
      subtotal: 800,
      tax: 144,
      discount: 0,
      totalAmount: 944,
      paymentStatus: 'PAID',
      paymentMethod: 'CARD',
      notes: 'Full payment received via Credit Card',
    },
    {
      patientIndex: 1,
      doctor: docEndo,
      appointmentIndex: 1,
      items: [
        {
          description: 'Endocrinology Consultation',
          quantity: 1,
          price: 900,
          unitPrice: 900,
          total: 900,
        },
        {
          description: 'Blood Glucose Test',
          quantity: 1,
          price: 250,
          unitPrice: 250,
          total: 250,
        },
      ],
      subtotal: 1150,
      tax: 207,
      discount: 0,
      totalAmount: 1357,
      paymentStatus: 'PAID',
      paymentMethod: 'UPI',
      notes: 'Instant UPI settlement confirmed',
    },
    {
      patientIndex: 2,
      doctor: docNeuro,
      appointmentIndex: 2,
      items: [
        {
          description: 'Neurology Consultation',
          quantity: 1,
          price: 1000,
          unitPrice: 1000,
          total: 1000,
        },
      ],
      subtotal: 1000,
      tax: 180,
      discount: 100,
      totalAmount: 1080,
      paymentStatus: 'PENDING',
      paymentMethod: 'CASH',
      notes: 'Counter payment due on next visit',
    },
    {
      patientIndex: 3,
      doctor: docOrtho,
      appointmentIndex: 3,
      items: [
        {
          description: 'Orthopedic Consultation',
          quantity: 1,
          price: 850,
          unitPrice: 850,
          total: 850,
        },
        {
          description: 'X-Ray',
          quantity: 1,
          price: 500,
          unitPrice: 500,
          total: 500,
        },
      ],
      subtotal: 1350,
      tax: 243,
      discount: 0,
      totalAmount: 1593,
      paymentStatus: 'PAID',
      paymentMethod: 'UPI',
      notes: 'UPI Transaction complete',
    },
    {
      patientIndex: 4,
      doctor: docPulmo,
      appointmentIndex: 4,
      items: [
        {
          description: 'Pulmonology Consultation',
          quantity: 1,
          price: 900,
          unitPrice: 900,
          total: 900,
        },
        {
          description: 'Pulmonary Function Test',
          quantity: 1,
          price: 1200,
          unitPrice: 1200,
          total: 1200,
        },
      ],
      subtotal: 2100,
      tax: 378,
      discount: 200,
      totalAmount: 2278,
      paymentStatus: 'PAID',
      paymentMethod: 'CARD',
      notes: 'Corporate health insurance discount applied',
    },
    {
      patientIndex: 5,
      doctor: docGastro,
      appointmentIndex: 5,
      items: [
        {
          description: 'Gastroenterology Consultation',
          quantity: 1,
          price: 950,
          unitPrice: 950,
          total: 950,
        },
      ],
      subtotal: 950,
      tax: 171,
      discount: 0,
      totalAmount: 1121,
      paymentStatus: 'PENDING',
      paymentMethod: 'CASH',
      notes: 'Cash payment pending at pharmacy counter',
    },
    {
      patientIndex: 6,
      doctor: docDerma,
      appointmentIndex: 6,
      items: [
        {
          description: 'Dermatology Consultation',
          quantity: 1,
          price: 700,
          unitPrice: 700,
          total: 700,
        },
      ],
      subtotal: 700,
      tax: 126,
      discount: 0,
      totalAmount: 826,
      paymentStatus: 'PAID',
      paymentMethod: 'UPI',
      notes: 'Paid via Google Pay UPI',
    },
    {
      patientIndex: 7,
      doctor: docUro,
      appointmentIndex: 7,
      items: [
        {
          description: 'Urology Consultation',
          quantity: 1,
          price: 900,
          unitPrice: 900,
          total: 900,
        },
        {
          description: 'Urine Examination',
          quantity: 1,
          price: 300,
          unitPrice: 300,
          total: 300,
        },
      ],
      subtotal: 1200,
      tax: 216,
      discount: 0,
      totalAmount: 1416,
      paymentStatus: 'PAID',
      paymentMethod: 'CARD',
      notes: 'Mastercard chip transaction verified',
    },
  ];

  console.log('\nInserting 8 Bills into billing-db...');
  const insertedBills = [];
  for (let i = 0; i < rawBills.length; i++) {
    const raw = rawBills[i];
    const patient = patientPool[raw.patientIndex % patientPool.length];
    const doctor = raw.doctor;
    const appointmentId = appointmentIds[raw.appointmentIndex];

    const billDoc = {
      patientId: patient._id,
      doctorId: doctor._id,
      appointmentId,
      items: raw.items,
      subtotal: raw.subtotal,
      discount: raw.discount || 0,
      tax: raw.tax || 0,
      totalAmount: raw.totalAmount,
      paymentStatus: raw.paymentStatus || 'PENDING',
      paymentMethod: raw.paymentMethod || 'CASH',
      notes: raw.notes || '',
      createdBy: adminId,
      createdAt: new Date(Date.now() - (8 - i) * 86400000),
      updatedAt: new Date(Date.now() - (8 - i) * 86400000),
    };

    const inserted = await billConn.collection('bills').insertOne(billDoc);
    insertedBills.push({ ...billDoc, _id: inserted.insertedId });
  }
  console.log(`✓ Seeded ${insertedBills.length} billing invoices successfully.`);

  // Print Summary
  console.log('\n================================================================');
  console.log('                 DATA SEEDING SUMMARY COMPLETED                 ');
  console.log('================================================================');
  console.log(`• Total Medical Records in DB: ${await medConn.collection('medicalrecords').countDocuments()}`);
  console.log(`• Total Bills in DB: ${await billConn.collection('bills').countDocuments()}`);
  console.log(`• Total Appointments in DB: ${await apptConn.collection('appointments').countDocuments()}`);

  await patientConn.close();
  await doctorConn.close();
  await apptConn.close();
  await medConn.close();
  await billConn.close();
  await authConn.close();

  process.exit(0);
}

seedMedicalAndBilling().catch((err) => {
  console.error('Seeding error:', err);
  process.exit(1);
});
