import { createClient } from 'redis';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

dotenv.config({ path: join(__dirname, '../services/auth-service/.env') });

const AUTH_SERVICE_URL = process.env.AUTH_SERVICE_URL || 'http://localhost:5001';
const GATEWAY_URL = process.env.GATEWAY_URL || 'http://localhost:5000';

async function runTest() {
  console.log('================================================================');
  console.log('   TESTING RESEND EMAIL OTP DELIVERY FLOW & ERROR HANDLING      ');
  console.log('================================================================\n');

  // Connect to Redis for state verification
  const redis = createClient({
    socket: {
      host: process.env.REDIS_HOST || 'localhost',
      port: Number(process.env.REDIS_PORT) || 6379,
    },
  });
  await redis.connect();
  console.log('✓ Connected to Redis at localhost:6379\n');

  const targetUrls = [
    { name: 'Auth Service (Direct)', url: AUTH_SERVICE_URL },
    { name: 'API Gateway (Forwarded)', url: GATEWAY_URL },
  ];

  for (const { name, url } of targetUrls) {
    console.log(`----------------------------------------------------------------`);
    console.log(`TEST TARGET: ${name} (${url})`);
    console.log(`----------------------------------------------------------------\n`);

    // -------------------------------------------------------------
    // TEST 1: FAILURE CASE - Unregistered recipient in Resend Testing Mode
    // -------------------------------------------------------------
    const rejectEmail = `unauthorized.${Date.now()}@example.com`;
    console.log(`[TEST 1] Testing Rejected Recipient Flow: ${rejectEmail}`);

    await redis.del(`otp:email:${rejectEmail}`);
    await redis.del(`otp:email:cooldown:${rejectEmail}`);

    const failRes = await fetch(`${url}/api/auth/send-email-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: rejectEmail }),
    });

    const failData = await failRes.json();
    console.log(`  ✓ HTTP Status: ${failRes.status} (Expected: 502)`);
    console.log(`  ✓ Response Body:`, JSON.stringify(failData));

    if (failRes.status !== 502) {
      throw new Error(`Expected HTTP 502 on rejected email delivery, got ${failRes.status}`);
    }

    if (failData.success !== false || failData.message !== 'Unable to send verification email') {
      throw new Error(`Expected success: false and "Unable to send verification email", got: ${JSON.stringify(failData)}`);
    }

    // Verify Redis state: OTP and Cooldown MUST NOT exist
    const failOtpKey = await redis.get(`otp:email:${rejectEmail}`);
    const failCooldownKey = await redis.get(`otp:email:cooldown:${rejectEmail}`);
    console.log(`  ✓ Redis Check: otp:email:${rejectEmail} -> ${failOtpKey} (Expected: null)`);
    console.log(`  ✓ Redis Check: otp:email:cooldown:${rejectEmail} -> ${failCooldownKey} (Expected: null)`);

    if (failOtpKey !== null || failCooldownKey !== null) {
      throw new Error(`State Violation: OTP or cooldown was written to Redis despite email dispatch failure!`);
    }
    console.log(`  ✓ [TEST 1 PASSED]: Rejection returned 502 and did not taint Redis.\n`);

    // -------------------------------------------------------------
    // TEST 2: SUCCESS CASE - Authorized Resend Testing Recipient
    // -------------------------------------------------------------
    const allowedEmail = 'suryansh9088@gmail.com';
    console.log(`[TEST 2] Testing Authorized Recipient Flow: ${allowedEmail}`);

    await redis.del(`otp:email:${allowedEmail}`);
    await redis.del(`otp:email:cooldown:${allowedEmail}`);
    await redis.del(`verified:email:${allowedEmail}`);

    const successRes = await fetch(`${url}/api/auth/send-email-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: allowedEmail }),
    });

    const successData = await successRes.json();
    console.log(`  ✓ HTTP Status: ${successRes.status} (Expected: 200)`);
    console.log(`  ✓ Response Body:`, JSON.stringify(successData));

    if (successRes.status !== 200) {
      throw new Error(`Expected HTTP 200 on authorized email send, got ${successRes.status}: ${JSON.stringify(successData)}`);
    }

    if (!successData.success || !successData.message.includes('OTP sent successfully')) {
      throw new Error(`Expected success: true with OTP sent message, got: ${JSON.stringify(successData)}`);
    }

    // Verify Redis state: OTP and Cooldown MUST exist
    const successOtpHash = await redis.get(`otp:email:${allowedEmail}`);
    const successCooldown = await redis.get(`otp:email:cooldown:${allowedEmail}`);
    const otpTtl = await redis.ttl(`otp:email:${allowedEmail}`);

    console.log(`  ✓ Redis Check: otp:email:${allowedEmail} -> Hash exists: ${Boolean(successOtpHash)} (TTL: ${otpTtl}s)`);
    console.log(`  ✓ Redis Check: otp:email:cooldown:${allowedEmail} -> ${successCooldown}`);

    if (!successOtpHash || otpTtl <= 0) {
      throw new Error(`Redis OTP hash was not set or expired prematurely!`);
    }
    console.log(`  ✓ [TEST 2 PASSED]: Email OTP sent successfully and saved to Redis.\n`);

    // -------------------------------------------------------------
    // TEST 3: WRONG OTP VERIFICATION
    // -------------------------------------------------------------
    console.log(`[TEST 3] Testing Wrong OTP Verification`);
    const wrongOtpRes = await fetch(`${url}/api/auth/verify-email-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: allowedEmail, otp: '000000' }),
    });
    const wrongOtpData = await wrongOtpRes.json();
    console.log(`  ✓ HTTP Status: ${wrongOtpRes.status} (Expected: 400)`);
    console.log(`  ✓ Response: ${JSON.stringify(wrongOtpData)}`);
    if (wrongOtpRes.status !== 400) {
      throw new Error(`Expected HTTP 400 on wrong OTP, got ${wrongOtpRes.status}`);
    }
    console.log(`  ✓ [TEST 3 PASSED]: Wrong OTP rejected with 400.\n`);

    // Clean up between targets
    await redis.del(`otp:email:${allowedEmail}`);
    await redis.del(`otp:email:cooldown:${allowedEmail}`);
  }

  await redis.disconnect();
  console.log('================================================================');
  console.log('   100% PASS: RESEND EMAIL OTP FLOW & ERROR HANDLING VERIFIED!  ');
  console.log('================================================================');
}

runTest().catch((err) => {
  console.error('\n❌ Test Execution Failed:', err);
  process.exit(1);
});
