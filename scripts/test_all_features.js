/**
 * Automated Full-Stack End-to-End Test Suite for TrackIt
 * Tests Database, Groq AI, Workout Logging, PRs, Ghost Tracking, and AI Coach
 */
const http = require('http');

const BASE_HOST = 'localhost';
const BASE_PORT = 5000;

function request(method, path, body = null) {
  return new Promise((resolve, reject) => {
    const payload = body ? JSON.stringify(body) : null;
    const req = http.request(
      {
        hostname: BASE_HOST,
        port: BASE_PORT,
        path,
        method,
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': 'automated-test-user',
          ...(payload ? { 'Content-Length': Buffer.byteLength(payload) } : {}),
        },
      },
      (res) => {
        let raw = '';
        res.on('data', (c) => (raw += c));
        res.on('end', () => {
          try {
            const data = JSON.parse(raw);
            resolve({ status: res.statusCode, data });
          } catch (e) {
            resolve({ status: res.statusCode, raw });
          }
        });
      }
    );
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

const results = [];
function record(testName, passed, details = '') {
  results.push({ testName, passed, details });
  const icon = passed ? '✅' : '❌';
  console.log(`${icon} [${passed ? 'PASS' : 'FAIL'}] ${testName} ${details ? `(${details})` : ''}`);
}

async function runTestSuite() {
  console.log('====================================================');
  console.log('🧪 Starting TrackIt Automated Full-Stack Test Suite');
  console.log('====================================================\n');

  let testWorkoutId = null;

  // 1. Health & Database Check
  try {
    const res = await request('GET', '/api/health');
    const isOk = res.status === 200 && res.data.mongoConnected === true;
    record(
      'Server Health & MongoDB Connectivity',
      isOk,
      `Status: ${res.data.status}, DB: ${res.data.mongoConnected ? 'Connected' : 'Disconnected'}, AI: ${res.data.aiProvider}`
    );
  } catch (e) {
    record('Server Health & MongoDB Connectivity', false, e.message);
  }

  // 2. Groq AI Workout Parser Test
  try {
    const prompt = 'incline db 3x8, flat bb bench 4x10, lateral raises 4 sets, tricep rope 3x12';
    const res = await request('POST', '/api/ai/parse-workout', { rawInput: prompt });
    const exercises = res.data?.data?.exercises || [];
    
    // Check equipment preservation
    const hasInclineDB = exercises.some((e) => e.name.toLowerCase().includes('dumbbell') && e.name.toLowerCase().includes('incline'));
    const hasFlatBB = exercises.some((e) => e.name.toLowerCase().includes('barbell') && e.name.toLowerCase().includes('bench'));
    const isCompoundFirst = exercises[0]?.isCompound === true;
    const isSuccess = res.status === 200 && exercises.length === 4 && hasInclineDB && hasFlatBB && isCompoundFirst;

    record(
      'Groq AI Natural Language Workout Parser',
      isSuccess,
      `Model: ${res.data?.source}, Exercises: ${exercises.length}, Compound First: ${isCompoundFirst}`
    );
  } catch (e) {
    record('Groq AI Natural Language Workout Parser', false, e.message);
  }

  // 3. Log a Real Workout Session
  try {
    const workoutPayload = {
      splitName: 'Push Day',
      durationSeconds: 3120, // 52 mins
      date: new Date().toISOString(),
      exercises: [
        {
          exerciseId: 'test-barbell-bench-press',
          name: 'Barbell Bench Press',
          muscleGroup: 'Chest',
          isCompound: true,
          sets: [
            { setNumber: 1, type: 'warmup', weight: 60, reps: 10, isCompleted: true },
            { setNumber: 2, type: 'regular', weight: 85, reps: 8, isCompleted: true },
            { setNumber: 3, type: 'regular', weight: 90, reps: 6, isCompleted: true }, // PR!
          ],
        },
        {
          exerciseId: 'test-incline-dumbbell-press',
          name: 'Incline Dumbbell Press',
          muscleGroup: 'Chest',
          isCompound: true,
          sets: [
            { setNumber: 1, type: 'regular', weight: 32, reps: 10, isCompleted: true },
            { setNumber: 2, type: 'regular', weight: 34, reps: 8, isCompleted: true },
          ],
        },
        {
          exerciseId: 'test-tricep-pushdown',
          name: 'Tricep Rope Pushdown',
          muscleGroup: 'Arms',
          isCompound: false,
          sets: [
            { setNumber: 1, type: 'regular', weight: 25, reps: 12, isCompleted: true },
            { setNumber: 2, type: 'failure', weight: 27.5, reps: 9, isCompleted: true },
          ],
        },
      ],
    };

    const res = await request('POST', '/api/workouts/complete', workoutPayload);
    const saved = res.data?.workout;
    testWorkoutId = saved?._id || saved?.id;
    const isSuccess = (res.status === 201 || res.status === 200) && Boolean(testWorkoutId) && saved.exercises.length === 3;

    record(
      'Workout Session Persistence & Set Logging',
      isSuccess,
      `Workout ID: ${testWorkoutId}, Exercises: ${saved?.exercises?.length}`
    );
  } catch (e) {
    record('Workout Session Persistence & Set Logging', false, e.message);
  }

  // 4. Ghost Previous Performance Tracking Test
  try {
    const res = await request('GET', '/api/workouts/previous-performance?exerciseId=test-barbell-bench-press');
    const sets = res.data?.sets || [];
    const topSet = sets[sets.length - 1];
    const isSuccess = res.status === 200 && sets.length === 3 && topSet?.weight === 90 && topSet?.reps === 6;

    record(
      'Previous Performance Ghost Target Engine',
      isSuccess,
      `Retrieved ${sets.length} ghost sets. Top set: ${topSet?.weight}kg x ${topSet?.reps} reps`
    );
  } catch (e) {
    record('Previous Performance Ghost Target Engine', false, e.message);
  }

  // 5. Personal Record (PR) Calculation Engine
  try {
    const res = await request('GET', '/api/workouts/prs');
    const prs = res.data?.records || res.data?.prs || [];
    const benchPR = prs.find((p) => p.exerciseId === 'test-barbell-bench-press');
    const isSuccess = res.status === 200 && benchPR && benchPR.maxWeight === 90 && benchPR.repsAtMax === 6;

    record(
      'Personal Record (PR) Detection & Ranking',
      isSuccess,
      `Found PR: ${benchPR?.exerciseName} at ${benchPR?.maxWeight}kg x ${benchPR?.repsAtMax} reps`
    );
  } catch (e) {
    record('Personal Record (PR) Detection & Ranking', false, e.message);
  }

  // 6. AI Strength Coach Insights & Volume Balancer
  try {
    const res = await request('GET', '/api/ai/coach-insights?activeSplit=Push%20Day');
    const data = res.data?.data;
    const hasVolume = data?.volumeBalance && typeof data.volumeBalance.pushSets === 'number';
    const hasHeadline = typeof data?.headline === 'string' && data.headline.length > 0;
    const hasTodayTarget = Boolean(data?.todayTarget?.keyExercise);
    const isSuccess = res.status === 200 && hasVolume && hasHeadline && hasTodayTarget;

    record(
      'AI Strength Coach & Volume Ratio Balancer',
      isSuccess,
      `Status: ${data?.status}, Push Sets: ${data?.volumeBalance?.pushSets}, Headline: "${data?.headline}"`
    );
  } catch (e) {
    record('AI Strength Coach & Volume Ratio Balancer', false, e.message);
  }

  // 7. Workout History Fetching
  try {
    const res = await request('GET', '/api/workouts/history');
    const workouts = res.data?.workouts || [];
    const foundTestWorkout = workouts.some((w) => (w._id || w.id) === testWorkoutId);
    const isSuccess = res.status === 200 && workouts.length > 0 && foundTestWorkout;

    record(
      'Workout History Feed Retrieval',
      isSuccess,
      `Total Sessions: ${workouts.length}`
    );
  } catch (e) {
    record('Workout History Feed Retrieval', false, e.message);
  }

  // 8. Workout Session Clean Deletion
  if (testWorkoutId) {
    try {
      const res = await request('DELETE', `/api/workouts/${testWorkoutId}`);
      const isSuccess = res.status === 200 && res.data?.success === true;
      record('Workout Session Deletion Integrity', isSuccess, `Deleted session ID: ${testWorkoutId}`);
    } catch (e) {
      record('Workout Session Deletion Integrity', false, e.message);
    }
  }

  console.log('\n====================================================');
  const allPassed = results.every((r) => r.passed);
  const passedCount = results.filter((r) => r.passed).length;
  console.log(`📊 Test Summary: ${passedCount}/${results.length} Tests Passed (${allPassed ? '100% HEALTHY' : 'SOME FAILED'})`);
  console.log('====================================================');
}

runTestSuite();
