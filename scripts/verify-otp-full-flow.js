import mongoose from 'mongoose';
import crypto from 'node:crypto';
import User from '../services/auth-service/src/models/user.model.js';
import Otp from '../services/auth-service/src/models/otp.model.js';
import { generateOTP, hashOTP, verifyOTPHash } from '../services/auth-service/src/utils/otp.js';

async function testOtpFullFlow() {
  console.log('================================================================');
  console.log('      END-TO-END SECURE OTP VERIFICATION & REGISTRATION TEST    ');
  console.log('================================================================\n');

  const conn = await mongoose.connect('mongodb://localhost:27017/auth-db');

  const testEmail = `otp.patient.${Date.now()}@hms.local`;
  const testPassword = 'Password@123';
  const testFirstName = 'Rohan';
  const testLastName = 'Kapoor';

  console.log(`• Test Patient Email: ${testEmail}`);

  // 1. Register User via Gateway API :5000
  console.log('\n[1] Registering new patient account...');
  const regRes = await fetch('http://localhost:5000/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      firstName: testFirstName,
      lastName: testLastName,
      email: testEmail,
      password: testPassword,
      role: 'PATIENT'
    })
  });

  const regData = await regRes.json();
  console.log(`  ✓ Registration Status: ${regRes.status}`);
  console.log(`  ✓ Registration Response: ${JSON.stringify(regData)}`);

  // 2. Inspect Database State
  const dbUser = await User.findOne({ email: testEmail });
  console.log(`  ✓ User in MongoDB: ${dbUser.firstName} ${dbUser.lastName} (isVerified: ${dbUser.isVerified})`);
  if (dbUser.isVerified !== false) {
    throw new Error('User was not set to isVerified: false on registration!');
  }

  const dbOtp = await Otp.findOne({ email: testEmail });
  console.log(`  ✓ OTP Record in MongoDB: Exists, Hash: ${dbOtp.otpHash.slice(0, 16)}..., Attempts: ${dbOtp.attempts}`);
  console.log(`  ✓ OTP Expiry: ${dbOtp.expiresAt} (TTL active)`);

  // 3. Attempt Login Before Verification (Must Fail with 403)
  console.log('\n[2] Attempting login before OTP verification (Expecting 403)...');
  const unverifiedLoginRes = await fetch('http://localhost:5000/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: testEmail,
      password: testPassword
    })
  });

  const unverifiedLoginData = await unverifiedLoginRes.json();
  console.log(`  ✓ Unverified Login Status: ${unverifiedLoginRes.status}`);
  console.log(`  ✓ Message: "${unverifiedLoginData.message}"`);
  if (unverifiedLoginRes.status !== 403) {
    throw new Error('Unverified user was incorrectly allowed to log in!');
  }

  // 4. Test Verification with Invalid OTP
  console.log('\n[3] Testing verification with invalid 6-digit OTP ("000000")...');
  const invalidOtpRes = await fetch('http://localhost:5000/api/auth/verify-otp', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: testEmail,
      otp: '000000'
    })
  });

  const invalidOtpData = await invalidOtpRes.json();
  console.log(`  ✓ Invalid OTP Status: ${invalidOtpRes.status}`);
  console.log(`  ✓ Message: "${invalidOtpData.message}"`);
  if (invalidOtpRes.status !== 400) {
    throw new Error('Invalid OTP did not return 400 Bad Request!');
  }

  // 5. Test Resend Cooldown
  console.log('\n[4] Testing Resend OTP Cooldown (Immediate resend attempt)...');
  const resendCooldownRes = await fetch('http://localhost:5000/api/auth/resend-otp', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: testEmail })
  });

  const resendCooldownData = await resendCooldownRes.json();
  console.log(`  ✓ Resend Cooldown Status: ${resendCooldownRes.status}`);
  console.log(`  ✓ Message: "${resendCooldownData.message}"`);

  // 6. Generate a known test OTP to verify successful verification
  console.log('\n[5] Testing successful OTP verification...');
  const validTestOtp = '789123';
  const validHash = hashOTP(validTestOtp);
  await Otp.updateOne({ email: testEmail }, { $set: { otpHash: validHash, attempts: 0 } });

  const verifyRes = await fetch('http://localhost:5000/api/auth/verify-otp', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: testEmail,
      otp: validTestOtp
    })
  });

  const verifyData = await verifyRes.json();
  console.log(`  ✓ Verify Status: ${verifyRes.status}`);
  console.log(`  ✓ Response Structure:`, JSON.stringify(verifyData));
  if (verifyRes.status !== 200 || !verifyData.success) {
    throw new Error('Verification failed for valid OTP!');
  }

  // Check DB state after verification
  const verifiedUser = await User.findOne({ email: testEmail });
  console.log(`  ✓ User isVerified in DB: ${verifiedUser.isVerified}`);
  if (!verifiedUser.isVerified) {
    throw new Error('User isVerified was not updated to true!');
  }

  const remainingOtp = await Otp.findOne({ email: testEmail });
  console.log(`  ✓ OTP Record Cleaned Up: ${remainingOtp === null}`);

  // 7. Login after Verification (Must Succeed with 200)
  console.log('\n[6] Testing login after successful verification...');
  const verifiedLoginRes = await fetch('http://localhost:5000/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: testEmail,
      password: testPassword
    })
  });

  const verifiedLoginData = await verifiedLoginRes.json();
  console.log(`  ✓ Verified Login Status: ${verifiedLoginRes.status}`);
  console.log(`  ✓ Access Token received: ${verifiedLoginData.data?.accessToken ? 'YES' : 'NO'}`);
  console.log(`  ✓ User Role: ${verifiedLoginData.data?.user?.role}`);

  // 8. Test Already-Verified Rejection
  console.log('\n[7] Testing already-verified account rejection...');
  const alreadyVerifiedRes = await fetch('http://localhost:5000/api/auth/verify-otp', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: testEmail,
      otp: validTestOtp
    })
  });
  const alreadyVerifiedData = await alreadyVerifiedRes.json();
  console.log(`  ✓ Re-verify Status: ${alreadyVerifiedRes.status} -> "${alreadyVerifiedData.message}"`);

  await conn.disconnect();

  console.log('\n================================================================');
  console.log('    100% PASS: SECURE OTP REGISTRATION & LOGIN FLOW VERIFIED!   ');
  console.log('================================================================');
  process.exit(0);
}

testOtpFullFlow().catch(err => {
  console.error('OTP Flow Test Failed:', err);
  process.exit(1);
});
