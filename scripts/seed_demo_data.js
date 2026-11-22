/**
 * TrackIt Demo Data Seeder
 * Populates realistic past workouts and PRs so you can immediately see
 * History, PR Showcase, Ghost Placeholders, and AI Coach without manual typing.
 */
const http = require('http');

const BASE_HOST = 'localhost';
const BASE_PORT = 5000;

function post(path, body) {
  return new Promise((resolve, reject) => {
    const payload = JSON.stringify(body);
    const req = http.request(
      {
        hostname: BASE_HOST,
        port: BASE_PORT,
        path,
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(payload),
          'x-user-id': 'default-user',
        },
      },
      (res) => {
        let raw = '';
        res.on('data', (c) => (raw += c));
        res.on('end', () => resolve(JSON.parse(raw)));
      }
    );
    req.on('error', reject);
    req.write(payload);
    req.end();
  });
}

const DEMO_SESSIONS = [
  {
    splitName: 'Push Day',
    durationSeconds: 3120,
    date: new Date(Date.now() - 7 * 86400000).toISOString(), // 7 days ago
    exercises: [
      {
        exerciseId: 'barbell-bench-press',
        name: 'Barbell Bench Press',
        muscleGroup: 'Chest',
        isCompound: true,
        sets: [
          { setNumber: 1, type: 'warmup', weight: 60, reps: 10, isCompleted: true },
          { setNumber: 2, type: 'regular', weight: 80, reps: 8, isCompleted: true },
          { setNumber: 3, type: 'regular', weight: 80, reps: 8, isCompleted: true },
        ],
      },
      {
        exerciseId: 'incline-dumbbell-press',
        name: 'Incline Dumbbell Press',
        muscleGroup: 'Chest',
        isCompound: true,
        sets: [
          { setNumber: 1, type: 'regular', weight: 28, reps: 10, isCompleted: true },
          { setNumber: 2, type: 'regular', weight: 30, reps: 8, isCompleted: true },
        ],
      },
      {
        exerciseId: 'dumbbell-lateral-raise',
        name: 'Dumbbell Lateral Raise',
        muscleGroup: 'Shoulders',
        isCompound: false,
        sets: [
          { setNumber: 1, type: 'regular', weight: 10, reps: 15, isCompleted: true },
          { setNumber: 2, type: 'regular', weight: 12, reps: 12, isCompleted: true },
        ],
      },
    ],
  },
  {
    splitName: 'Pull Day',
    durationSeconds: 3450,
    date: new Date(Date.now() - 5 * 86400000).toISOString(), // 5 days ago
    exercises: [
      {
        exerciseId: 'barbell-deadlift',
        name: 'Barbell Deadlift',
        muscleGroup: 'Back',
        isCompound: true,
        sets: [
          { setNumber: 1, type: 'warmup', weight: 100, reps: 6, isCompleted: true },
          { setNumber: 2, type: 'regular', weight: 140, reps: 5, isCompleted: true },
          { setNumber: 3, type: 'regular', weight: 150, reps: 3, isCompleted: true }, // PR!
        ],
      },
      {
        exerciseId: 'lat-pulldown',
        name: 'Lat Pulldown',
        muscleGroup: 'Back',
        isCompound: false,
        sets: [
          { setNumber: 1, type: 'regular', weight: 60, reps: 10, isCompleted: true },
          { setNumber: 2, type: 'regular', weight: 65, reps: 8, isCompleted: true },
        ],
      },
      {
        exerciseId: 'barbell-bicep-curl',
        name: 'Barbell Bicep Curl',
        muscleGroup: 'Arms',
        isCompound: false,
        sets: [
          { setNumber: 1, type: 'regular', weight: 30, reps: 10, isCompleted: true },
          { setNumber: 2, type: 'regular', weight: 35, reps: 8, isCompleted: true },
        ],
      },
    ],
  },
  {
    splitName: 'Legs Day',
    durationSeconds: 3600,
    date: new Date(Date.now() - 3 * 86400000).toISOString(), // 3 days ago
    exercises: [
      {
        exerciseId: 'barbell-back-squat',
        name: 'Barbell Back Squat',
        muscleGroup: 'Legs',
        isCompound: true,
        sets: [
          { setNumber: 1, type: 'warmup', weight: 80, reps: 8, isCompleted: true },
          { setNumber: 2, type: 'regular', weight: 110, reps: 6, isCompleted: true },
          { setNumber: 3, type: 'regular', weight: 115, reps: 5, isCompleted: true }, // PR!
        ],
      },
      {
        exerciseId: 'romanian-deadlift',
        name: 'Romanian Deadlift',
        muscleGroup: 'Legs',
        isCompound: true,
        sets: [
          { setNumber: 1, type: 'regular', weight: 85, reps: 10, isCompleted: true },
          { setNumber: 2, type: 'regular', weight: 90, reps: 8, isCompleted: true },
        ],
      },
    ],
  },
  {
    splitName: 'Push Day',
    durationSeconds: 2900,
    date: new Date(Date.now() - 1 * 86400000).toISOString(), // Yesterday
    exercises: [
      {
        exerciseId: 'barbell-bench-press',
        name: 'Barbell Bench Press',
        muscleGroup: 'Chest',
        isCompound: true,
        sets: [
          { setNumber: 1, type: 'warmup', weight: 60, reps: 10, isCompleted: true },
          { setNumber: 2, type: 'regular', weight: 80, reps: 8, isCompleted: true },
          { setNumber: 3, type: 'regular', weight: 85, reps: 6, isCompleted: true }, // PR!
        ],
      },
      {
        exerciseId: 'incline-dumbbell-press',
        name: 'Incline Dumbbell Press',
        muscleGroup: 'Chest',
        isCompound: true,
        sets: [
          { setNumber: 1, type: 'regular', weight: 30, reps: 10, isCompleted: true },
          { setNumber: 2, type: 'regular', weight: 32, reps: 8, isCompleted: true },
        ],
      },
      {
        exerciseId: 'tricep-rope-pushdown',
        name: 'Tricep Rope Pushdown',
        muscleGroup: 'Arms',
        isCompound: false,
        sets: [
          { setNumber: 1, type: 'regular', weight: 25, reps: 12, isCompleted: true },
          { setNumber: 2, type: 'failure', weight: 27.5, reps: 9, isCompleted: true },
        ],
      },
    ],
  },
];

async function seed() {
  console.log('🌱 Seeding realistic TrackIt workout data...');
  for (const session of DEMO_SESSIONS) {
    try {
      const res = await post('/api/workouts/complete', session);
      console.log(`✅ Seeded: ${session.splitName} with ${session.exercises.length} exercises (PRs unlocked: ${res.newPRs?.length || 0})`);
    } catch (e) {
      console.error(`❌ Failed to seed ${session.splitName}:`, e.message);
    }
  }
  console.log('\n🎉 Seeding complete! Refresh http://localhost:5000 to see your populated dashboard.');
}

seed();
