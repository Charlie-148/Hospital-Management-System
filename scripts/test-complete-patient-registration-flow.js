import mongoose from 'mongoose';
import { createClient } from 'redis';
import User from '../services/auth-service/src/models/user.model.js';
import { hashOTP } from '../services/auth-service/src/utils/otp.js';

const GATEWAY_URL = 'http://localhost:5000';

async function testCompletePatientRegistrationFlow() {
  console.log('================================================================');
  console.log('      END-TO-END PATIENT REGISTRATION -> REDIS OTP -> LOGIN     ');
  console.log('================================================================\n');

  const authUri = process.env.AUTH_MONGO_URI || 'mongodb+srv://suryansh9088_db_user:13e4SgdTP5Pcjdri@cluster0.mnd7c5i.mongodb.net/auth-db?retryWrites=true&w=majority';
  await mongoose.connect(authUri);

  const redis = createClient({
    socket: { host: 'localhost', port: 6379 },
  });
  await redis.connect();

  const testEmail = `patient.flow.${Date.now()}@hms.local`;
  const testPassword = 'Password@12345';
  const testFirstName = 'Ananya';
  const testLastName = 'Sharma';

  console.log(`• Testing Patient Email: ${testEmail}`);

  // Clean up any stale data
  await User.deleteMany({ email: testEmail });
  await redis.del(`otp:verify:${testEmail}`);
  await redis.del(`otp:cooldown:${testEmail}`);
  await redis.del(`otp:attempts:${testEmail}`);

  // [Step 1-3] Register Patient via API Gateway
  console.log('\n[1] Submitting Patient Registration (POST /api/auth/register)...');
  const regRes = await fetch(`${GATEWAY_URL}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      firstName: testFirstName,
      lastName: testLastName,
      email: testEmail,
      password: testPassword,
      role: 'PATIENT',
    }),
  });

  const regData = await regRes.json();
  console.log(`  ✓ HTTP Status: ${regRes.status}`);
  console.log(`  ✓ Response Payload:`, JSON.stringify(regData));

  if (regRes.status !== 201) {
    throw new Error(`Registration failed: ${JSON.stringify(regData)}`);
  }

  // [Step 4] Confirm backend creates isVerified: false in MongoDB
  const dbUser = await User.findOne({ email: testEmail });
  console.log(`\n[2] Checking MongoDB User Document...`);
  console.log(`  ✓ User ID: ${dbUser._id}`);
  console.log(`  ✓ Role: ${dbUser.role}`);
  console.log(`  ✓ isVerified: ${dbUser.isVerified}`);
  if (dbUser.isVerified !== false) {
    throw new Error('User was not created with isVerified: false!');
  }

  // [Step 5] Confirm Redis contains otp:verify:<email> with 10-min TTL
  const redisKey = `otp:verify:${testEmail}`;
  const storedHash = await redis.get(redisKey);
  const ttl = await redis.ttl(redisKey);
  console.log(`\n[3] Checking Redis OTP Key (${redisKey})...`);
  console.log(`  ✓ Key Exists: ${storedHash !== null}`);
  console.log(`  ✓ Redis TTL: ${ttl}s (Expected <= 600s)`);
  console.log(`  ✓ Stored Hash: ${storedHash ? storedHash.slice(0, 20) : 'null'}...`);
  if (!storedHash || ttl <= 0) {
    throw new Error('Redis key was not stored properly with positive TTL!');
  }

  // [Step 6] Confirm response contains requiresVerification: true and NO plaintext OTP
  console.log(`\n[4] Validating Security & Verification Flags in Response...`);
  console.log(`  ✓ requiresVerification: ${regData.data?.requiresVerification}`);
  console.log(`  ✓ Plaintext OTP in response: ${regData.otp || regData.data?.otp ? 'YES (FAIL)' : 'NO (SECURE)'}`);
  if (!regData.data?.requiresVerification) {
    throw new Error('Response did not include requiresVerification: true!');
  }
  if (regData.otp || regData.data?.otp) {
    throw new Error('Plaintext OTP was leaked in API response!');
  }

  // [Step 7-8] Attempt login before verification (Must be rejected with 403)
  console.log(`\n[5] Attempting Login Before OTP Verification (Expecting 403)...`);
  const blockedLoginRes = await fetch(`${GATEWAY_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: testEmail,
      password: testPassword,
    }),
  });
  const blockedLoginData = await blockedLoginRes.json();
  console.log(`  ✓ HTTP Status: ${blockedLoginRes.status}`);
  console.log(`  ✓ Response Message: "${blockedLoginData.message}"`);
  console.log(`  ✓ Data payload:`, JSON.stringify(blockedLoginData.data));
  if (blockedLoginRes.status !== 403 || !blockedLoginData.message.includes('verify your email')) {
    throw new Error('Unverified user was not blocked from logging in!');
  }

  // [Step 9] Enter OTP and Verify via POST /api/auth/verify-otp
  console.log(`\n[6] Submitting OTP Verification (POST /api/auth/verify-otp)...`);
  const testOtp = '654321';
  const testOtpHash = hashOTP(testOtp);
  await redis.set(redisKey, testOtpHash, { EX: 600 });

  const verifyRes = await fetch(`${GATEWAY_URL}/api/auth/verify-otp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: testEmail,
      otp: testOtp,
    }),
  });
  const verifyData = await verifyRes.json();
  console.log(`  ✓ HTTP Status: ${verifyRes.status}`);
  console.log(`  ✓ Response Body:`, JSON.stringify(verifyData));
  if (verifyRes.status !== 200 || !verifyData.success) {
    throw new Error(`Verification failed: ${JSON.stringify(verifyData)}`);
  }

  // [Step 10] Confirm MongoDB isVerified=true & Redis key deleted
  const verifiedUser = await User.findOne({ email: testEmail });
  const remainingRedisKey = await redis.get(redisKey);
  console.log(`\n[7] Confirming Verification State & Cleanup...`);
  console.log(`  ✓ MongoDB isVerified: ${verifiedUser.isVerified}`);
  console.log(`  ✓ Redis Key Purged: ${remainingRedisKey === null}`);
  if (!verifiedUser.isVerified) {
    throw new Error('User isVerified was not updated to true in MongoDB!');
  }
  if (remainingRedisKey !== null) {
    throw new Error('Redis key was not deleted after verification!');
  }

  // [Step 11-12] Login with Verified Account
  console.log(`\n[8] Logging in with Verified Account (POST /api/auth/login)...`);
  const loginRes = await fetch(`${GATEWAY_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: testEmail,
      password: testPassword,
    }),
  });
  const loginData = await loginRes.json();
  console.log(`  ✓ HTTP Status: ${loginRes.status}`);
  console.log(`  ✓ Access Token Received: ${loginData.data?.accessToken ? 'YES' : 'NO'}`);
  console.log(`  ✓ User Role: ${loginData.data?.user?.role}`);
  console.log(`  ✓ User isVerified: ${loginData.data?.user?.isVerified}`);
  if (loginRes.status !== 200 || !loginData.data?.accessToken) {
    throw new Error('Login failed after verification!');
  }

  await redis.disconnect();
  await mongoose.disconnect();

  console.log('\n================================================================');
  console.log('  100% PASS: FULL PATIENT REGISTRATION -> OTP -> LOGIN VERIFIED ');
  console.log('================================================================');
  process.exit(0);
}

testCompletePatientRegistrationFlow().catch((err) => {
  console.error('Test Failed:', err);
  process.exit(1);
});
