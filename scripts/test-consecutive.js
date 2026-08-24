import jwt from 'jsonwebtoken';
import aiEnv from '../services/ai-service/src/config/env.js';

async function testConsecutiveMessages() {
  const token = jwt.sign({ id: '60c72b2f9b1d8b2bad000001', role: 'PATIENT' }, aiEnv.ACCESS_TOKEN_SECRET, { expiresIn: '1h' });

  console.log('Sending message 1: "I have knee pain."');
  const res1 = await fetch('http://localhost:5010/api/ai/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ message: 'I have knee pain.' })
  });
  const data1 = await res1.json();
  console.log('Res 1 Status:', res1.status);
  console.log('Res 1 Data response length:', data1.data?.response?.length);

  const history = [
    { sender: 'user', text: 'I have knee pain.' },
    { sender: 'assistant', text: data1.data?.response }
  ];

  console.log('\nSending message 2: "Which doctor is available?" with history length:', history.length);
  const res2 = await fetch('http://localhost:5010/api/ai/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ message: 'Which doctor is available?', conversation: history })
  });
  console.log('Res 2 Status:', res2.status);
  const data2 = await res2.json();
  console.log('Res 2 Body:', JSON.stringify(data2, null, 2));

  console.log('\nSending message 3: "I have a headache."');
  history.push({ sender: 'user', text: 'Which doctor is available?' });
  history.push({ sender: 'assistant', text: data2.data?.response });

  const res3 = await fetch('http://localhost:5010/api/ai/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ message: 'I have a headache.', conversation: history })
  });
  console.log('Res 3 Status:', res3.status);
  const data3 = await res3.json();
  console.log('Res 3 Body specialty:', data3.data?.specialty);

  console.log('\nSending message 4: "Which neurologist is available?"');
  history.push({ sender: 'user', text: 'I have a headache.' });
  history.push({ sender: 'assistant', text: data3.data?.response });

  const res4 = await fetch('http://localhost:5010/api/ai/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ message: 'Which neurologist is available?', conversation: history })
  });
  console.log('Res 4 Status:', res4.status);
  const data4 = await res4.json();
  console.log('Res 4 Body specialty:', data4.data?.specialty);
  console.log('Res 4 Recommendations count:', data4.data?.recommendations?.length);

  console.log('\nSending message 5: "Thank you for the recommendations."');
  history.push({ sender: 'user', text: 'Which neurologist is available?' });
  history.push({ sender: 'assistant', text: data4.data?.response });

  const res5 = await fetch('http://localhost:5010/api/ai/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ message: 'Thank you for the recommendations.', conversation: history })
  });
  console.log('Res 5 Status:', res5.status);
  const data5 = await res5.json();
  console.log('Res 5 Body response length:', data5.data?.response?.length);

  process.exit(0);
}

testConsecutiveMessages().catch(e => { console.error(e); process.exit(1); });
