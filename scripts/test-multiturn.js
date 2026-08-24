import jwt from 'jsonwebtoken';
import aiEnv from '../services/ai-service/src/config/env.js';

async function runMultiTurnTestSuite() {
  console.log('================================================================');
  console.log('  TESTING HMS AI ASSISTANT MULTI-TURN CONVERSATIONS (5+ MSGS)   ');
  console.log('================================================================\n');

  const token = jwt.sign(
    { id: '6a7e0993a5d89f8bc48663c6', role: 'PATIENT', email: 'patient.test@hms.com' },
    aiEnv.ACCESS_TOKEN_SECRET,
    { expiresIn: '1h' }
  );

  const sendMessageTurn = async (conversationState, userText) => {
    const history = conversationState
      .filter((m) => !m.isError)
      .slice(-6)
      .map((m) => ({ sender: m.sender, text: (m.text || '').slice(0, 1000) }));

    const res = await fetch('http://localhost:5010/api/ai/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        message: userText,
        conversation: history,
      }),
    });

    const body = await res.json();
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}: ${JSON.stringify(body)}`);
    }

    conversationState.push({ sender: 'user', text: userText });
    conversationState.push({
      sender: 'assistant',
      text: body.data?.response,
      specialty: body.data?.specialty,
      recommendations: body.data?.recommendations,
    });

    return body.data;
  };

  // --- Suite 1: Knee Pain -> Available Doctors ---
  console.log('--- Suite 1: Knee pain follow-up ---');
  const conv1 = [];
  console.log('User [1]: "I have knee pain."');
  const res1_1 = await sendMessageTurn(conv1, 'I have knee pain.');
  console.log(`AI [1]: Status OK | Specialty: ${res1_1.specialty} | Docs: ${res1_1.recommendations?.length}`);

  console.log('User [2]: "Which doctor is available?"');
  const res1_2 = await sendMessageTurn(conv1, 'Which doctor is available?');
  console.log(`AI [2]: Status OK | Specialty: ${res1_2.specialty} | Docs: ${res1_2.recommendations?.length}\n`);

  // --- Suite 2: 5 Consecutive Messages ---
  console.log('--- Suite 2: 5 Consecutive Messages ---');
  const conv2 = [];

  console.log('User [1]: "Hello"');
  const res2_1 = await sendMessageTurn(conv2, 'Hello');
  console.log(`AI [1]: Status OK | Reply length: ${res2_1.response?.length}`);

  console.log('User [2]: "I have a headache."');
  const res2_2 = await sendMessageTurn(conv2, 'I have a headache.');
  console.log(`AI [2]: Status OK | Specialty: ${res2_2.specialty} | Docs: ${res2_2.recommendations?.length}`);

  console.log('User [3]: "Which neurologist is available?"');
  const res2_3 = await sendMessageTurn(conv2, 'Which neurologist is available?');
  console.log(`AI [3]: Status OK | Specialty: ${res2_3.specialty} | Docs: ${res2_3.recommendations?.length}`);

  console.log('User [4]: "What appointment slots are available?"');
  const res2_4 = await sendMessageTurn(conv2, 'What appointment slots are available?');
  console.log(`AI [4]: Status OK | Reply length: ${res2_4.response?.length}`);

  console.log('User [5]: "Thank you for the recommendations."');
  const res2_5 = await sendMessageTurn(conv2, 'Thank you for the recommendations.');
  console.log(`AI [5]: Status OK | Total conversation turns in memory: ${conv2.length / 2}\n`);

  // --- Suite 3: Knee Pain -> Doctor Profile -> Appointment Slots ---
  console.log('--- Suite 3: Complete symptom to doctor booking chat ---');
  const conv3 = [];

  console.log('User [1]: "I have persistent knee pain."');
  const res3_1 = await sendMessageTurn(conv3, 'I have persistent knee pain.');
  console.log(`AI [1]: Specialty: ${res3_1.specialty} | Top Doctor: ${res3_1.recommendations?.[0]?.name}`);

  console.log('User [2]: "Which orthopedic doctors are available?"');
  const res3_2 = await sendMessageTurn(conv3, 'Which orthopedic doctors are available?');
  console.log(`AI [2]: Specialty: ${res3_2.specialty} | Available Docs: ${res3_2.recommendations?.length}`);

  console.log('User [3]: "Show me the profile of the first doctor."');
  const res3_3 = await sendMessageTurn(conv3, 'Show me the profile of the first doctor.');
  console.log(`AI [3]: Status OK | Reply length: ${res3_3.response?.length}`);

  console.log('User [4]: "What appointment slots does this doctor have?"');
  const res3_4 = await sendMessageTurn(conv3, 'What appointment slots does this doctor have?');
  console.log(`AI [4]: Status OK | Reply length: ${res3_4.response?.length}`);

  console.log('\n================================================================');
  console.log('  ALL MULTI-TURN AI CONVERSATION TESTS PASSED (100% SUCCESS)    ');
  console.log('================================================================');

  process.exit(0);
}

runMultiTurnTestSuite().catch((err) => {
  console.error('Test failed:', err);
  process.exit(1);
});
