const dotenv = require('dotenv');
dotenv.config();

const http = require('http');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const app = require('../app');
const User = require('../models/User');
const Task = require('../models/Task');
const Activity = require('../models/Activity');

const runVerification = async () => {
  console.log('--- TaskFlow MongoDB Atlas Verification ---');

  if (!process.env.JWT_SECRET || process.env.JWT_SECRET === 'YOUR_SECRET_KEY') {
    console.error('ERROR: JWT_SECRET is not configured in backend/.env.');
    process.exit(1);
  }

  const connected = await connectDB();
  if (!connected) {
    console.error('Verification aborted: MongoDB is not connected.');
    process.exit(1);
  }

  assert.equal(mongoose.connection.name, 'TaskFlowDB', 'Connected database must be TaskFlowDB');
  console.log(`1. Verified active database: ${mongoose.connection.name}`);

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}/api`;

  const testEmail = `verify_${Date.now()}@taskflow.test`;
  const testPassword = 'VerifyPass123!';
  let testUserId = null;
  let testTaskId = null;

  try {
    // 2. Register a test user
    const regRes = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Atlas Verification User',
        email: testEmail,
        password: testPassword,
      }),
    });
    const regData = await regRes.json();
    assert.equal(regRes.status, 201, `Registration failed: ${regData.message}`);
    assert.equal(regData.user.password, undefined, 'Password must never be returned by API');
    testUserId = regData.user._id;

    const dbUser = await User.findById(testUserId).select('+password');
    assert.ok(dbUser, 'Registered user document must exist in MongoDB users collection');
    assert.ok(dbUser.password.startsWith('$2'), 'Stored password must be a bcrypt hash');
    console.log(`2. Verified user registration in MongoDB users collection (_id=${testUserId})`);

    // 3. Test login and JWT authentication
    const loginRes = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: testEmail, password: testPassword }),
    });
    const loginData = await loginRes.json();
    assert.equal(loginRes.status, 200, `Login failed: ${loginData.message}`);
    assert.ok(loginData.token, 'JWT token must be returned on login');

    const meRes = await fetch(`${baseUrl}/auth/me`, {
      headers: { Authorization: `Bearer ${loginData.token}` },
    });
    const meData = await meRes.json();
    assert.equal(meRes.status, 200, 'GET /api/auth/me must succeed with valid JWT');
    assert.equal(meData.user.email, testEmail);
    console.log('3. Verified login and JWT authentication (/api/auth/login & /api/auth/me)');

    // 4. Create a test task
    const createRes = await fetch(`${baseUrl}/tasks`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${loginData.token}`,
      },
      body: JSON.stringify({
        title: 'Atlas Verification Task',
        description: 'End-to-end persistence check',
        priority: 'High',
        status: 'To Do',
      }),
    });
    const createData = await createRes.json();
    assert.equal(createRes.status, 201, `Create task failed: ${createData.message}`);
    testTaskId = createData.task._id;

    const dbTask = await Task.findById(testTaskId);
    assert.ok(dbTask, 'Created task document must exist in MongoDB tasks collection');
    console.log(`4. Verified task creation in MongoDB tasks collection (_id=${testTaskId})`);

    // 5. Update task and status
    const updateRes = await fetch(`${baseUrl}/tasks/${testTaskId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${loginData.token}`,
      },
      body: JSON.stringify({
        title: 'Atlas Verification Task (Updated)',
        priority: 'Medium',
      }),
    });
    assert.equal(updateRes.status, 200, 'PUT /api/tasks/:id must succeed');

    const statusRes = await fetch(`${baseUrl}/tasks/${testTaskId}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${loginData.token}`,
      },
      body: JSON.stringify({ status: 'In Progress' }),
    });
    assert.equal(statusRes.status, 200, 'PATCH /api/tasks/:id/status must succeed');

    const updatedDbTask = await Task.findById(testTaskId);
    assert.equal(updatedDbTask.title, 'Atlas Verification Task (Updated)');
    assert.equal(updatedDbTask.status, 'In Progress');
    console.log('5. Verified task update and Kanban status persistence in MongoDB');

    // 6. Delete task (promote temporary test user to admin if workspace already had users)
    if (dbUser.role !== 'admin') {
      dbUser.role = 'admin';
      await dbUser.save();
    }

    const delRes = await fetch(`${baseUrl}/tasks/${testTaskId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${loginData.token}` },
    });
    assert.equal(delRes.status, 200, 'DELETE /api/tasks/:id must succeed for admin');

    const deletedDbTask = await Task.findById(testTaskId);
    assert.equal(deletedDbTask, null, 'Deleted task must be removed from MongoDB');
    testTaskId = null;
    console.log('6. Verified task deletion and removal from MongoDB');

    console.log('ALL MONGODB ATLAS VERIFICATION CHECKS PASSED!');
  } finally {
    // Cleanup temporary verification records
    if (testTaskId) {
      await Task.deleteOne({ _id: testTaskId });
    }
    if (testUserId) {
      await Activity.deleteMany({ user: testUserId });
      await User.deleteOne({ _id: testUserId });
    }
    server.close();
    await mongoose.disconnect();
  }
};

runVerification().catch((err) => {
  console.error('Verification failed:', err.message);
  process.exit(1);
});
