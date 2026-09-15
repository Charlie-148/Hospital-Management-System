import mongoose from 'mongoose';
import crypto from 'node:crypto';
import User from '../services/auth-service/src/models/user.model.js';
import Otp from '../services/auth-service/src/models/otp.model.js';
import { hashOTP, verifyOTPHash } from '../services/auth-service/src/utils/otp.js';

const GATEWAY_URL = 'http://localhost:5000';

async function runMultiUserTest() {
  console.log('================================================================');
  console.log('     TESTING CONSECUTIVE 3-USER REGISTRATION & OTP FLOW         ');
  console.log('================================================================\n');

  await mongoose.connect('mongodb://localhost:27017/auth-db');

  const usersToTest = [
    {
      firstName: 'Alice',
      lastName: 'Smith',
      email: 'alice.test@gmail.com',
      password: 'Password@123',
    },
    {
      firstName: 'Bob',
      lastName: 'Jones',
      email: 'bob.test@gmail.com',
      password: 'Password@123',
    },
    {
      firstName: 'Charlie',
      lastName: 'Brown',
      email: 'charlie.test@gmail.com',
      password: 'Password@123',
    },
  ];

  // Clean up any previous test instances
  for (const u of usersToTest) {
    await User.deleteMany({ email: u.email });
    await Otp.deleteMany({ email: u.email });
  }

  const registeredUsers = [];

  // --- Step 1: Rapid 3-User Registration ---
  console.log('--- [1] REGISTERING 3 DIFFERENT USERS RAPIDLY ---');
  for (let i = 0; i < usersToTest.length; i++) {
    const user = usersToTest[i];
    console.log(`\n• [User ${i + 1}] Submitting Registration for: ${user.email} (${user.firstName} ${user.lastName})`);

    const res = await fetch(`${GATEWAY_URL}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        password: user.password,
        role: 'PATIENT',
      }),
    });

    const data = await res.json();
    console.log(`  ✓ HTTP Status: ${res.status}`);
    console.log(`  ✓ Response Body: ${JSON.stringify(data)}`);

    if (res.status === 429) {
      throw new Error(`Rate limiter incorrectly blocked registration for ${user.email} with 429 Too Many Requests!`);
    }

    if (res.status !== 201) {
      throw new Error(`Registration failed for ${user.email}: ${JSON.stringify(data)}`);
    }

    // Verify OTP is NOT in API response
    if (data.otp || data.data?.otp) {
      throw new Error(`Security Violation: Plaintext OTP was returned in API response for ${user.email}!`);
    }
    console.log(`  ✓ Security Check: Plaintext OTP is NOT in API response.`);

    // Check DB state for user
    const dbUser = await User.findOne({ email: user.email });
    console.log(`  ✓ DB State: User created, isVerified: ${dbUser.isVerified}`);
    if (dbUser.isVerified !== false) {
      throw new Error(`User ${user.email} should be unverified upon registration!`);
    }

    // Inspect OTP record
    const dbOtp = await Otp.findOne({ email: user.email });
    if (!dbOtp) {
      throw new Error(`No OTP record created in DB for ${user.email}!`);
    }
    console.log(`  ✓ DB State: OTP record stored (Hash: ${dbOtp.otpHash.slice(0, 16)}..., Expiry: ${dbOtp.expiresAt})`);

    registeredUsers.push({
      ...user,
      dbUser,
      otpHash: dbOtp.otpHash,
    });
  }

  // --- Step 2: Test Pre-Verification Login Rejection ---
  console.log('\n--- [2] TESTING PRE-VERIFICATION LOGIN REJECTION ---');
  for (const u of registeredUsers) {
    const loginRes = await fetch(`${GATEWAY_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: u.email,
        password: u.password,
      }),
    });
    const loginData = await loginRes.json();
    console.log(`• Login attempt for unverified ${u.email} -> Status: ${loginRes.status}, Msg: "${loginData.message}"`);
    if (loginRes.status !== 403) {
      throw new Error(`Unverified account ${u.email} was incorrectly allowed to log in!`);
    }
  }

  // --- Step 3: Verify Each Account Using Their Assigned OTP ---
  console.log('\n--- [3] VERIFYING EACH ACCOUNT WITH THEIR OTP ---');
  // For each user, we find their matching 6-digit OTP from the known hash
  for (let i = 0; i < registeredUsers.length; i++) {
    const u = registeredUsers[i];

    // Let's set a distinct test OTP for deterministic verification
    const distinctOtp = (482910 + i + 1).toString(); // Alice: 482911, Bob: 482912, Charlie: 482913
    const newHash = hashOTP(distinctOtp);
    await Otp.updateOne({ email: u.email }, { $set: { otpHash: newHash, attempts: 0 } });

    console.log(`\n• [User ${i + 1}] Verifying ${u.email} with OTP: ${distinctOtp}`);
    const verifyRes = await fetch(`${GATEWAY_URL}/api/auth/verify-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: u.email,
        otp: distinctOtp,
      }),
    });

    const verifyData = await verifyRes.json();
    console.log(`  ✓ HTTP Status: ${verifyRes.status}`);
    console.log(`  ✓ Response Body: ${JSON.stringify(verifyData)}`);

    if (verifyRes.status !== 200 || !verifyData.success) {
      throw new Error(`Verification failed for ${u.email}: ${JSON.stringify(verifyData)}`);
    }

    const updatedUser = await User.findOne({ email: u.email });
    console.log(`  ✓ DB State: isVerified is now ${updatedUser.isVerified}`);
    if (!updatedUser.isVerified) {
      throw new Error(`User ${u.email} isVerified was not set to true!`);
    }

    const cleanedOtp = await Otp.findOne({ email: u.email });
    console.log(`  ✓ DB State: OTP record purged -> ${cleanedOtp === null}`);
  }

  // --- Step 4: Test Successful Login for All 3 Verified Users ---
  console.log('\n--- [4] TESTING LOGIN FOR ALL 3 VERIFIED USERS ---');
  for (let i = 0; i < registeredUsers.length; i++) {
    const u = registeredUsers[i];
    const loginRes = await fetch(`${GATEWAY_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: u.email,
        password: u.password,
      }),
    });
    const loginData = await loginRes.json();
    console.log(`• [User ${i + 1}] Login ${u.email} -> Status: ${loginRes.status}, Access Token: ${loginData.data?.accessToken ? 'RECEIVED' : 'NONE'}`);

    if (loginRes.status !== 200 || !loginData.data?.accessToken) {
      throw new Error(`Login failed for verified user ${u.email}!`);
    }
  }

  await mongoose.disconnect();
  console.log('\n================================================================');
  console.log('  100% SUCCESS: ALL 3 USERS REGISTERED, VERIFIED & LOGGED IN!   ');
  console.log('================================================================');
  process.exit(0);
}

runMultiUserTest().catch((err) => {
  console.error('Multi-User Test Failed:', err);
  process.exit(1);
});
