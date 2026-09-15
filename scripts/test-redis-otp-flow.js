import mongoose from 'mongoose';
import { createClient } from 'redis';
import User from '../services/auth-service/src/models/user.model.js';
import { hashOTP } from '../services/auth-service/src/utils/otp.js';

const GATEWAY_URL = 'http://localhost:5000';

async function testRedisOtpFlow() {
  console.log('================================================================');
  console.log('       END-TO-END REDIS-BASED OTP VERIFICATION TEST             ');
  console.log('================================================================\n');

  await mongoose.connect('mongodb://localhost:27017/auth-db');

  const redis = createClient({
    socket: { host: 'localhost', port: 6379 },
  });
  await redis.connect();

  const testUsers = [
    {
      firstName: 'Rahul',
      lastName: 'Verma',
      email: 'rahul.test@gmail.com',
      password: 'Password@123',
    },
    {
      firstName: 'Priya',
      lastName: 'Nair',
      email: 'priya.test@gmail.com',
      password: 'Password@123',
    },
    {
      firstName: 'Vikram',
      lastName: 'Singh',
      email: 'vikram.test@gmail.com',
      password: 'Password@123',
    },
  ];

  // Clean up existing state
  for (const u of testUsers) {
    await User.deleteMany({ email: u.email });
    await redis.del(`otp:verify:${u.email}`);
    await redis.del(`otp:cooldown:${u.email}`);
    await redis.del(`otp:attempts:${u.email}`);
  }

  // --- 1. Register 3 Users & Check Redis Storage ---
  console.log('--- [1] REGISTERING 3 DIFFERENT USERS & CHECKING REDIS ---');
  for (let i = 0; i < testUsers.length; i++) {
    const u = testUsers[i];
    console.log(`\n• [User ${i + 1}] Registering: ${u.email} (${u.firstName} ${u.lastName})`);

    const res = await fetch(`${GATEWAY_URL}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        firstName: u.firstName,
        lastName: u.lastName,
        email: u.email,
        password: u.password,
        role: 'PATIENT',
      }),
    });

    const data = await res.json();
    console.log(`  ✓ Registration Status: ${res.status}`);
    console.log(`  ✓ Response: ${JSON.stringify(data)}`);

    if (res.status !== 201) {
      throw new Error(`Registration failed for ${u.email}: ${JSON.stringify(data)}`);
    }

    // Verify OTP is NOT in API response
    if (data.otp || data.data?.otp) {
      throw new Error(`Security Violation: Plaintext OTP was returned in API response for ${u.email}!`);
    }

    // Verify user in MongoDB has isVerified: false
    const dbUser = await User.findOne({ email: u.email });
    console.log(`  ✓ MongoDB: User created with isVerified=${dbUser.isVerified}`);
    if (dbUser.isVerified !== false) {
      throw new Error(`User ${u.email} should be unverified!`);
    }

    // Verify OTP is stored in Redis under key otp:verify:<email>
    const redisKey = `otp:verify:${u.email}`;
    const storedHash = await redis.get(redisKey);
    const ttl = await redis.ttl(redisKey);
    console.log(`  ✓ Redis: Key "${redisKey}" exists (TTL: ${ttl}s, Hash: ${storedHash ? storedHash.slice(0, 16) : 'null'}...)`);

    if (!storedHash || ttl <= 0) {
      throw new Error(`Redis key ${redisKey} was not set with positive TTL!`);
    }
  }

  // --- 2. Test Login Protection for Unverified Users ---
  console.log('\n--- [2] TESTING LOGIN SHIELD (UNVERIFIED ACCOUNT REJECTION) ---');
  for (const u of testUsers) {
    const loginRes = await fetch(`${GATEWAY_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: u.email,
        password: u.password,
      }),
    });
    const loginData = await loginRes.json();
    console.log(`• Login for unverified ${u.email} -> Status: ${loginRes.status}, Message: "${loginData.message}"`);
    if (loginRes.status !== 403 || (!loginData.message.includes('not verified') && !loginData.message.includes('verify your email'))) {
      throw new Error(`Login protection failed for unverified user ${u.email}!`);
    }
  }

  // --- 3. Test Wrong OTP Rejection ---
  console.log('\n--- [3] TESTING WRONG OTP REJECTION ---');
  const wrongOtpRes = await fetch(`${GATEWAY_URL}/api/auth/verify-otp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: testUsers[0].email,
      otp: '000000',
    }),
  });
  const wrongOtpData = await wrongOtpRes.json();
  console.log(`• Submitting Wrong OTP ("000000") -> Status: ${wrongOtpRes.status}, Message: "${wrongOtpData.message}"`);
  if (wrongOtpRes.status !== 400 || wrongOtpData.message !== 'Invalid OTP') {
    throw new Error('Wrong OTP did not return 400 "Invalid OTP"!');
  }

  // --- 4. Test Expired OTP Response ---
  console.log('\n--- [4] TESTING EXPIRED / MISSING OTP IN REDIS ---');
  // Temporarily delete Redis key for User 2
  await redis.del(`otp:verify:${testUsers[1].email}`);
  const expiredRes = await fetch(`${GATEWAY_URL}/api/auth/verify-otp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: testUsers[1].email,
      otp: '123456',
    }),
  });
  const expiredData = await expiredRes.json();
  console.log(`• Expired/Missing OTP Check -> Status: ${expiredRes.status}, Message: "${expiredData.message}"`);
  if (expiredRes.status !== 400 || expiredData.message !== 'OTP expired. Please request a new OTP.') {
    throw new Error('Expired OTP did not return expected message!');
  }

  // --- 5. Test Resend OTP and Cooldown ---
  console.log('\n--- [5] TESTING RESEND OTP & COOLDOWN ---');
  // Resend OTP for User 2
  const resendRes = await fetch(`${GATEWAY_URL}/api/auth/resend-otp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: testUsers[1].email }),
  });
  const resendData = await resendRes.json();
  console.log(`• Resend OTP for ${testUsers[1].email} -> Status: ${resendRes.status}, Message: "${resendData.message}"`);

  // Immediate second resend attempt should hit 60s cooldown
  const immediateResendRes = await fetch(`${GATEWAY_URL}/api/auth/resend-otp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: testUsers[1].email }),
  });
  const immediateResendData = await immediateResendRes.json();
  console.log(`• Immediate 2nd Resend (Cooldown) -> Status: ${immediateResendRes.status}, Message: "${immediateResendData.message}"`);
  if (immediateResendRes.status !== 429) {
    throw new Error('Resend cooldown was not enforced!');
  }

  // --- 6. Verify All 3 Users with Matching OTPs from Redis ---
  console.log('\n--- [6] VERIFYING ALL 3 USERS VIA REDIS ---');
  for (let i = 0; i < testUsers.length; i++) {
    const u = testUsers[i];
    const userOtp = (582910 + i + 1).toString(); // e.g. 582911, 582912, 582913
    const userHash = hashOTP(userOtp);

    // Set known hash in Redis
    await redis.set(`otp:verify:${u.email}`, userHash, { EX: 600 });
    await redis.del(`otp:attempts:${u.email}`);

    console.log(`\n• [User ${i + 1}] Verifying ${u.email} with OTP: ${userOtp}`);
    const verifyRes = await fetch(`${GATEWAY_URL}/api/auth/verify-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: u.email,
        otp: userOtp,
      }),
    });

    const verifyData = await verifyRes.json();
    console.log(`  ✓ HTTP Status: ${verifyRes.status}`);
    console.log(`  ✓ Response: ${JSON.stringify(verifyData)}`);

    if (verifyRes.status !== 200 || !verifyData.success) {
      throw new Error(`Verification failed for ${u.email}: ${JSON.stringify(verifyData)}`);
    }

    // Check user in MongoDB is now isVerified: true
    const updatedUser = await User.findOne({ email: u.email });
    console.log(`  ✓ MongoDB: isVerified=${updatedUser.isVerified}`);
    if (!updatedUser.isVerified) {
      throw new Error(`User ${u.email} was not updated to isVerified: true!`);
    }

    // Confirm Redis key is deleted
    const remainingKey = await redis.get(`otp:verify:${u.email}`);
    console.log(`  ✓ Redis: otp:verify:${u.email} deleted -> ${remainingKey === null}`);
    if (remainingKey !== null) {
      throw new Error(`Redis OTP key was not deleted after successful verification for ${u.email}!`);
    }

    // Test OTP reuse
    const reuseRes = await fetch(`${GATEWAY_URL}/api/auth/verify-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: u.email,
        otp: userOtp,
      }),
    });
    const reuseData = await reuseRes.json();
    console.log(`  ✓ OTP Reuse Attempt -> Status: ${reuseRes.status}, Message: "${reuseData.message}"`);
  }

  // --- 7. Test Login for All 3 Verified Accounts ---
  console.log('\n--- [7] TESTING LOGIN FOR ALL 3 VERIFIED ACCOUNTS ---');
  for (let i = 0; i < testUsers.length; i++) {
    const u = testUsers[i];
    const loginRes = await fetch(`${GATEWAY_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: u.email,
        password: u.password,
      }),
    });
    const loginData = await loginRes.json();
    console.log(`• [User ${i + 1}] Login ${u.email} -> Status: ${loginRes.status}, Token: ${loginData.data?.accessToken ? 'RECEIVED' : 'NONE'}`);

    if (loginRes.status !== 200 || !loginData.data?.accessToken) {
      throw new Error(`Login failed for verified user ${u.email}!`);
    }
  }

  await redis.disconnect();
  await mongoose.disconnect();

  console.log('\n================================================================');
  console.log('   100% PASS: REDIS-BASED OTP VERIFICATION FULLY OPERATIONAL!   ');
  console.log('================================================================');
  process.exit(0);
}

testRedisOtpFlow().catch((err) => {
  console.error('Redis OTP Test Failed:', err);
  process.exit(1);
});
