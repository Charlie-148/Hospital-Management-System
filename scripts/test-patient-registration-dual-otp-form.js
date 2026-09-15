import mongoose from 'mongoose';
import { createClient } from 'redis';
import User from '../services/auth-service/src/models/user.model.js';
import { hashOTP } from '../services/auth-service/src/utils/otp.js';

const GATEWAY_URL = 'http://localhost:5000';

async function testPatientRegistrationDualOtpForm() {
  console.log('================================================================');
  console.log('    PATIENT REGISTRATION FORM - DUAL OTP PRE-VERIFICATION TEST   ');
  console.log('================================================================\n');

  await mongoose.connect('mongodb://localhost:27017/auth-db');

  const redis = createClient({
    socket: { host: 'localhost', port: 6379 },
  });
  await redis.connect();

  const testCases = [
    {
      firstName: 'Suryansh',
      lastName: 'Singh',
      email: 'suryansh9088@gmail.com',
      mobile: '9876543210',
      password: 'Password@123',
    },
  ];

  for (let i = 0; i < testCases.length; i++) {
    const user = testCases[i];
    console.log(`\n----------------------------------------------------------------`);
    console.log(`[TEST CASE ${i + 1}] Patient: ${user.firstName} ${user.lastName}`);
    console.log(`Email: ${user.email} | Mobile: +91 ${user.mobile}`);
    console.log(`----------------------------------------------------------------`);

    // Clean up any stale keys
    await User.deleteMany({ $or: [{ email: user.email }, { phone: user.mobile }] });
    await redis.del(`otp:email:${user.email}`);
    await redis.del(`otp:mobile:${user.mobile}`);
    await redis.del(`verified:email:${user.email}`);
    await redis.del(`verified:mobile:${user.mobile}`);
    await redis.del(`otp:email:cooldown:${user.email}`);
    await redis.del(`otp:mobile:cooldown:${user.mobile}`);

    // 1. Send Email OTP
    console.log('\n[1] Sending Email OTP (POST /api/auth/send-email-otp)...');
    const sendEmailRes = await fetch(`${GATEWAY_URL}/api/auth/send-email-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: user.email }),
    });
    const sendEmailData = await sendEmailRes.json();
    console.log(`  ✓ HTTP Status: ${sendEmailRes.status}`);
    console.log(`  ✓ Message: "${sendEmailData.message}"`);
    if (sendEmailRes.status !== 200) {
      throw new Error(`Failed to send Email OTP: ${JSON.stringify(sendEmailData)}`);
    }

    // Check Redis Email OTP Key & Security (No plaintext OTP in response)
    const emailKey = `otp:email:${user.email}`;
    const storedEmailHash = await redis.get(emailKey);
    const emailTtl = await redis.ttl(emailKey);
    console.log(`  ✓ Redis "${emailKey}" stored with TTL: ${emailTtl}s (Hash: ${storedEmailHash?.slice(0, 16)}...)`);
    if (!storedEmailHash || emailTtl <= 0) {
      throw new Error(`Email OTP hash was not stored in Redis at ${emailKey}!`);
    }
    if (sendEmailData.otp || sendEmailData.data?.otp) {
      throw new Error('Plaintext OTP leaked in sendEmail response!');
    }

    // 2. Send Mobile OTP
    console.log('\n[2] Sending Mobile OTP (POST /api/auth/send-mobile-otp)...');
    const sendMobileRes = await fetch(`${GATEWAY_URL}/api/auth/send-mobile-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mobile: user.mobile }),
    });
    const sendMobileData = await sendMobileRes.json();
    console.log(`  ✓ HTTP Status: ${sendMobileRes.status}`);
    console.log(`  ✓ Message: "${sendMobileData.message}"`);
    if (sendMobileRes.status !== 200) {
      throw new Error(`Failed to send Mobile OTP: ${JSON.stringify(sendMobileData)}`);
    }

    // Check Redis Mobile OTP Key & Security
    const mobileKey = `otp:mobile:${user.mobile}`;
    const storedMobileHash = await redis.get(mobileKey);
    const mobileTtl = await redis.ttl(mobileKey);
    console.log(`  ✓ Redis "${mobileKey}" stored with TTL: ${mobileTtl}s (Hash: ${storedMobileHash?.slice(0, 16)}...)`);
    if (!storedMobileHash || mobileTtl <= 0) {
      throw new Error(`Mobile OTP hash was not stored in Redis at ${mobileKey}!`);
    }

    // 3. Attempt Create Account BEFORE Verification (Must Fail)
    console.log('\n[3] Attempting Create Account BEFORE Verifying OTPs (Expecting 400)...');
    const prematureRes = await fetch(`${GATEWAY_URL}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        phone: user.mobile,
        password: user.password,
      }),
    });
    const prematureData = await prematureRes.json();
    console.log(`  ✓ HTTP Status: ${prematureRes.status}`);
    console.log(`  ✓ Rejection Message: "${prematureData.message}"`);
    if (prematureRes.status !== 400 || !prematureData.message.includes('verify')) {
      throw new Error('Registration should be blocked before OTP verification!');
    }

    // 4. Verify Email OTP
    console.log('\n[4] Verifying Email OTP (POST /api/auth/verify-email-otp)...');
    const testEmailOtp = '482917';
    await redis.set(emailKey, hashOTP(testEmailOtp), { EX: 600 });

    // Test Wrong Email OTP
    const wrongEmailRes = await fetch(`${GATEWAY_URL}/api/auth/verify-email-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: user.email, otp: '000000' }),
    });
    console.log(`  ✓ Wrong OTP Status: ${wrongEmailRes.status} (Expected 400)`);
    if (wrongEmailRes.status !== 400) throw new Error('Wrong Email OTP was not rejected!');

    // Test Correct Email OTP
    const verifyEmailRes = await fetch(`${GATEWAY_URL}/api/auth/verify-email-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: user.email, otp: testEmailOtp }),
    });
    const verifyEmailData = await verifyEmailRes.json();
    console.log(`  ✓ Correct OTP Status: ${verifyEmailRes.status}`);
    console.log(`  ✓ Verification Response:`, JSON.stringify(verifyEmailData));
    if (verifyEmailRes.status !== 200 || !verifyEmailData.data?.verified) {
      throw new Error('Email verification failed!');
    }

    // Confirm Redis verified:email:<email> is true
    const emailVerifiedVal = await redis.get(`verified:email:${user.email}`);
    console.log(`  ✓ Redis verified:email:${user.email} -> ${emailVerifiedVal}`);

    // 5. Attempt Create Account with ONLY Email Verified (Must Fail - Mobile pending)
    console.log('\n[5] Attempting Create Account with ONLY Email Verified (Expecting 400)...');
    const partialRes = await fetch(`${GATEWAY_URL}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        phone: user.mobile,
        password: user.password,
      }),
    });
    const partialData = await partialRes.json();
    console.log(`  ✓ HTTP Status: ${partialRes.status}`);
    console.log(`  ✓ Rejection Message: "${partialData.message}"`);
    if (partialRes.status !== 400 || !partialData.message.includes('mobile')) {
      throw new Error('Registration should be blocked when mobile is unverified!');
    }

    // 6. Verify Mobile OTP
    console.log('\n[6] Verifying Mobile OTP (POST /api/auth/verify-mobile-otp)...');
    const testMobileOtp = '731204';
    await redis.set(mobileKey, hashOTP(testMobileOtp), { EX: 600 });

    // Test Wrong Mobile OTP
    const wrongMobileRes = await fetch(`${GATEWAY_URL}/api/auth/verify-mobile-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mobile: user.mobile, otp: '000000' }),
    });
    console.log(`  ✓ Wrong OTP Status: ${wrongMobileRes.status} (Expected 400)`);
    if (wrongMobileRes.status !== 400) throw new Error('Wrong Mobile OTP was not rejected!');

    // Test Correct Mobile OTP
    const verifyMobileRes = await fetch(`${GATEWAY_URL}/api/auth/verify-mobile-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mobile: user.mobile, otp: testMobileOtp }),
    });
    const verifyMobileData = await verifyMobileRes.json();
    console.log(`  ✓ Correct OTP Status: ${verifyMobileRes.status}`);
    console.log(`  ✓ Verification Response:`, JSON.stringify(verifyMobileData));
    if (verifyMobileRes.status !== 200 || !verifyMobileData.data?.verified) {
      throw new Error('Mobile verification failed!');
    }

    // Confirm Redis verified:mobile:<mobile> is true
    const mobileVerifiedVal = await redis.get(`verified:mobile:${user.mobile}`);
    console.log(`  ✓ Redis verified:mobile:${user.mobile} -> ${mobileVerifiedVal}`);

    // 7. Create Account after BOTH are Verified
    console.log('\n[7] Submitting Create Account (POST /api/auth/register)...');
    const registerRes = await fetch(`${GATEWAY_URL}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        phone: user.mobile,
        password: user.password,
        role: 'PATIENT',
      }),
    });
    const registerData = await registerRes.json();
    console.log(`  ✓ Registration Status: ${registerRes.status}`);
    console.log(`  ✓ Response Body:`, JSON.stringify(registerData));
    if (registerRes.status !== 201 || !registerData.success) {
      throw new Error(`Registration failed: ${JSON.stringify(registerData)}`);
    }

    // Confirm MongoDB User Document
    const createdUser = await User.findOne({ email: user.email });
    console.log(`  ✓ MongoDB Document: ID=${createdUser._id}, Phone=${createdUser.phone}, isVerified=${createdUser.isVerified}`);
    if (!createdUser || createdUser.isVerified !== true || createdUser.phone !== user.mobile) {
      throw new Error('User document verification failed in MongoDB!');
    }

    // Confirm Redis verification markers are purged
    const remainingEmailVerified = await redis.get(`verified:email:${user.email}`);
    const remainingMobileVerified = await redis.get(`verified:mobile:${user.mobile}`);
    console.log(`  ✓ Redis Cleanup: verified:email purged -> ${remainingEmailVerified === null}, verified:mobile purged -> ${remainingMobileVerified === null}`);

    // 8. Sign In with Verified Account
    console.log('\n[8] Logging in with Created Account (POST /api/auth/login)...');
    const loginRes = await fetch(`${GATEWAY_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: user.email,
        password: user.password,
      }),
    });
    const loginData = await loginRes.json();
    console.log(`  ✓ Login Status: ${loginRes.status}`);
    console.log(`  ✓ Access Token: ${loginData.data?.accessToken ? 'RECEIVED' : 'NONE'}`);
    console.log(`  ✓ Authenticated Role: ${loginData.data?.user?.role}`);
    if (loginRes.status !== 200 || !loginData.data?.accessToken) {
      throw new Error('Login failed for created patient account!');
    }
  }

  await redis.disconnect();
  await mongoose.disconnect();

  console.log('\n================================================================');
  console.log(' 100% PASS: DUAL OTP PRE-VERIFICATION REGISTRATION TEST PASSED ');
  console.log('================================================================');
  process.exit(0);
}

testPatientRegistrationDualOtpForm().catch((err) => {
  console.error('Test Failed:', err);
  process.exit(1);
});
