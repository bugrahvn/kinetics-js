const path = require('path');
const Kinetics = require('./lib/index.js'); // Local index file of SDK

// Load environmental variables from the adjacent API Gateway project's .env file
const gatewayEnvPath = path.join(__dirname, '../armes-api-gateway/.env');
require('dotenv').config({ path: gatewayEnvPath });

// Extract configuration from environment
const PORT = process.env.PORT || 3000;
const API_SECRET = process.env.GATEWAY_SECRET_KEY || '9a7c36e4f3a2b1c0d9e8f7a6b5c4d3e2f1a0b9c8d7e6f5a4b3c2d1e0f9a8b7c6';

// The API Gateway test suite uses a mocked/standardized API key for testing
const API_KEY = 'test_api_key_12345';
const LOCAL_BASE_URL = `http://localhost:${PORT}`;

console.log('================================================================');
console.log('🧪 Kinetics SDK (Node.js) Local Integration Test Simulation');
console.log('================================================================');
console.log(`📡 Target API Gateway: ${LOCAL_BASE_URL}`);
console.log(`🔑 Test API Key:       ${API_KEY}`);
console.log(`🔒 HMAC Secret Key:     ${API_SECRET.slice(0, 8)}... (from gateway .env)`);
console.log('================================================================\n');

// 1. Initialize the SDK
const kinetics = new Kinetics({
  apiKey: API_KEY,
  apiSecret: API_SECRET,
  baseUrl: LOCAL_BASE_URL // Points to local gateway instance for development
});

async function runTests() {
  let successCount = 0;
  let failCount = 0;

  // --- TEST 1: Search Food (Hummus / Humus) ---
  try {
    console.log('🚀 [TEST 1] Testing searchFood("Humus")...');
    const foods = await kinetics.searchFood('Humus');
    console.log('✅ [TEST 1] SUCCESS!');
    console.log(`📦 Returned ${foods.length} foods. Example:`, foods[0] || 'No food found');
    console.log('----------------------------------------------------------------\n');
    successCount++;
  } catch (error) {
    console.error('❌ [TEST 1] FAILED:', error.message);
    if (error.response) console.error('Response data:', error.response);
    console.log('----------------------------------------------------------------\n');
    failCount++;
  }

  // --- TEST 2: Search Exercise (Squat) ---
  try {
    console.log('🚀 [TEST 2] Testing searchExercise("Squat")...');
    const exercises = await kinetics.searchExercise('Squat');
    console.log('✅ [TEST 2] SUCCESS!');
    console.log(`📦 Returned ${exercises.length} exercises. Example:`, exercises[0] || 'No exercises found');
    console.log('----------------------------------------------------------------\n');
    successCount++;
  } catch (error) {
    console.error('❌ [TEST 2] FAILED:', error.message);
    if (error.response) console.error('Response data:', error.response);
    console.log('----------------------------------------------------------------\n');
    failCount++;
  }

  // --- TEST 3: Validation Error Handling (Empty string query) ---
  try {
    console.log('🚀 [TEST 3] Testing validation of empty query (should fail client-side)...');
    await kinetics.searchFood('');
    console.error('❌ [TEST 3] FAILED (Allowed empty query)');
    console.log('----------------------------------------------------------------\n');
    failCount++;
  } catch (error) {
    console.log('✅ [TEST 3] SUCCESS! Blocked invalid query as expected.');
    console.log(`📝 Error message: "${error.message}"`);
    console.log('----------------------------------------------------------------\n');
    successCount++;
  }

  // --- TEST 4: Invalid Credentials (Wrong Secret Sign verification) ---
  try {
    console.log('🚀 [TEST 4] Testing invalid credentials response from Server...');
    const invalidKinetics = new Kinetics({
      apiKey: API_KEY,
      apiSecret: 'incorrect_secret_key_value_123',
      baseUrl: LOCAL_BASE_URL
    });
    await invalidKinetics.searchFood('Humus');
    console.error('❌ [TEST 4] FAILED (Server allowed request with invalid signature)');
    console.log('----------------------------------------------------------------\n');
    failCount++;
  } catch (error) {
    console.log('✅ [TEST 4] SUCCESS! Server correctly blocked request.');
    console.log(`📝 Error status: ${error.status || 'N/A'}`);
    console.log(`📝 Error message: "${error.message}"`);
    console.log('----------------------------------------------------------------\n');
    successCount++;
  }

  // --- SUMMARY ---
  console.log('================================================================');
  console.log('📊 Test Suite Results Summary');
  console.log('================================================================');
  console.log(`Passed:  ${successCount} / 4`);
  console.log(`Failed:  ${failCount} / 4`);
  if (failCount === 0) {
    console.log('🎉 All SDK tests passed successfully!');
  } else {
    console.warn('⚠️ Some tests failed. Ensure that the API Gateway is running locally (npm start) on port 3000.');
  }
  console.log('================================================================');
}

// Run the integration test suite
runTests();
