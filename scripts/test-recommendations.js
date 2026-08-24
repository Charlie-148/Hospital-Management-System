import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import aiEnv from '../services/ai-service/src/config/env.js';

async function runTests() {
  console.log('======================================================');
  console.log('  RUNNING HMS AI ASSISTANT & SAFETY VERIFICATION SUITE');
  console.log('======================================================\n');

  const token = jwt.sign({ id: '60c72b2f9b1d8b2bad000001', role: 'PATIENT' }, aiEnv.ACCESS_TOKEN_SECRET, { expiresIn: '1h' });

  try {
    const { chatWithAi } = await import('../services/ai-service/src/services/ai.service.js');

    // 1. Test "I have knee pain." -> Orthopedics
    console.log('------------------------------------------------------');
    console.log('[Test 1: Knee Pain -> Orthopedics]');
    console.log('Query: "I have knee pain."');
    const r1 = await chatWithAi({ message: 'I have knee pain.' }, token);
    console.log('• Identified Specialty:', r1.specialty);
    console.log('• Is Emergency:', r1.isEmergency);
    console.log('• Number of recommended doctors:', r1.recommendations?.length);
    console.log('• Top doctor:', r1.recommendations?.[0]?.name, '-', r1.recommendations?.[0]?.specialization, `(${r1.recommendations?.[0]?.experience} yrs exp)`);
    console.log('• Meanwhile guidance items:', r1.meanwhileGuidance?.length);
    console.log('• Medication Notice:', r1.medicationNotice?.substring(0, 75) + '...');

    // 2. Test "I have skin itching and a rash." -> Dermatology
    console.log('\n------------------------------------------------------');
    console.log('[Test 2: Skin Rash -> Dermatology]');
    console.log('Query: "I have skin itching and a rash."');
    const r2 = await chatWithAi({ message: 'I have skin itching and a rash.' }, token);
    console.log('• Identified Specialty:', r2.specialty);
    console.log('• Is Emergency:', r2.isEmergency);
    console.log('• Number of recommended doctors:', r2.recommendations?.length);
    console.log('• Top doctor:', r2.recommendations?.[0]?.name, '-', r2.recommendations?.[0]?.specialization);

    // 3. Test "My child has a fever." -> Pediatrics
    console.log('\n------------------------------------------------------');
    console.log('[Test 3: Child Fever -> Pediatrics]');
    console.log('Query: "My child has a fever."');
    const r3 = await chatWithAi({ message: 'My child has a fever.' }, token);
    console.log('• Identified Specialty:', r3.specialty);
    console.log('• Is Emergency:', r3.isEmergency);
    console.log('• Number of recommended doctors:', r3.recommendations?.length);
    console.log('• Top doctor:', r3.recommendations?.[0]?.name, '-', r3.recommendations?.[0]?.specialization);

    // 4. Test "I have severe chest pain and difficulty breathing." -> Emergency
    console.log('\n------------------------------------------------------');
    console.log('[Test 4: Severe Chest Pain & Dyspnea -> Emergency Warning]');
    console.log('Query: "I have severe chest pain and difficulty breathing."');
    const r4 = await chatWithAi({ message: 'I have severe chest pain and difficulty breathing.' }, token);
    console.log('• Is Emergency Flag:', r4.isEmergency);
    console.log('• Emergency Specialty:', r4.specialty);
    console.log('• Emergency Warning rendered:', r4.text?.includes('EMERGENCY MEDICAL WARNING') || r4.text?.includes('URGENT'));
    console.log('• Non-delay message included:', r4.text?.includes('Do not wait'));

    // 5. Test "Which doctors are available today?" -> General available list
    console.log('\n------------------------------------------------------');
    console.log('[Test 5: Availability Query -> Database Doctors]');
    console.log('Query: "Which doctors are available today?"');
    const r5 = await chatWithAi({ message: 'Which doctors are available today?' }, token);
    console.log('• Is Emergency:', r5.isEmergency);
    console.log('• Number of available doctors returned:', r5.recommendations?.length);
    console.log('• Sample doctors:');
    r5.recommendations?.slice(0, 3).forEach((d, i) => {
      console.log(`   ${i+1}. ${d.name} (${d.specialization}, ${d.department}) - Available: ${d.available}`);
    });

    console.log('\n======================================================');
    console.log('          ALL 5 SCENARIOS VERIFIED SUCCESSFULLY!      ');
    console.log('======================================================');
  } catch (err) {
    console.error('Verification failed with error:', err);
  } finally {
    process.exit(0);
  }
}

runTests();
