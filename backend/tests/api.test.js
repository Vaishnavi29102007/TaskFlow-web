const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');

process.env.JWT_SECRET = 'test_jwt_secret_key_for_taskflow_suite';
process.env.NODE_ENV = 'test';

const app = require('../app');

let mongoServer;
let adminToken;
let adminId;
let memberToken;
let memberId;
let member2Token;
let member2Id;
let task1Id;
let task2Id;

before(async () => {
  mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();
  await mongoose.connect(uri);
});

after(async () => {
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
  }
});

describe('TaskFlow Full-Stack REST API Integration Tests', () => {
  it('1. Registers first user as admin and second user as standard user', async () => {
    const res1 = await request(app).post('/api/auth/register').send({
      name: 'Admin User',
      email: 'admin@test.io',
      password: 'Password123!',
    });
    assert.equal(res1.statusCode, 201);
    assert.equal(res1.body.success, true);
    assert.equal(res1.body.user.role, 'admin');
    assert.ok(res1.body.token);
    adminToken = res1.body.token;
    adminId = res1.body.user._id;

    const res2 = await request(app).post('/api/auth/register').send({
      name: 'Member One',
      email: 'member1@test.io',
      password: 'Password123!',
    });
    assert.equal(res2.statusCode, 201);
    assert.equal(res2.body.user.role, 'user');
    memberToken = res2.body.token;
    memberId = res2.body.user._id;

    const res3 = await request(app).post('/api/auth/register').send({
      name: 'Member Two',
      email: 'member2@test.io',
      password: 'Password123!',
    });
    assert.equal(res3.statusCode, 201);
    member2Token = res3.body.token;
    member2Id = res3.body.user._id;
  });

  it('2. Rejects duplicate email and invalid login credentials', async () => {
    const dup = await request(app).post('/api/auth/register').send({
      name: 'Duplicate',
      email: 'admin@test.io',
      password: 'Password123!',
    });
    assert.equal(dup.statusCode, 409);

    const badLogin = await request(app).post('/api/auth/login').send({
      email: 'admin@test.io',
      password: 'WrongPassword!',
    });
    assert.equal(badLogin.statusCode, 401);

    const validLogin = await request(app).post('/api/auth/login').send({
      email: 'admin@test.io',
      password: 'Password123!',
      rememberMe: true,
    });
    assert.equal(validLogin.statusCode, 200);
    assert.ok(validLogin.body.token);

    const me = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(me.statusCode, 200);
    assert.equal(me.body.user.email, 'admin@test.io');
  });

  it('3. Admin creates and assigns tasks; enforces RBAC for members', async () => {
    const tomorrow = new Date(Date.now() + 86400000).toISOString();
    const yesterday = new Date(Date.now() - 2 * 86400000).toISOString();

    const t1 = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: 'Build Kanban Board',
        description: 'Implement drag and drop',
        priority: 'High',
        status: 'To Do',
        assignedTo: memberId,
        dueDate: tomorrow,
      });
    assert.equal(t1.statusCode, 201);
    assert.equal(t1.body.task.assignedTo._id, memberId);
    task1Id = t1.body.task._id;

    const t2 = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: 'Security Audit Overdue',
        description: 'Check token expiry',
        priority: 'Medium',
        status: 'In Progress',
        assignedTo: member2Id,
        dueDate: yesterday,
      });
    assert.equal(t2.statusCode, 201);
    task2Id = t2.body.task._id;

    // Member 1 cannot assign a new task to Member 2
    const forbiddenCreate = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${memberToken}`)
      .send({
        title: 'Unauthorized Assignment',
        assignedTo: member2Id,
      });
    assert.equal(forbiddenCreate.statusCode, 403);

    // Member 1 sees only their assigned task
    const memberTasks = await request(app)
      .get('/api/tasks')
      .set('Authorization', `Bearer ${memberToken}`);
    assert.equal(memberTasks.statusCode, 200);
    assert.equal(memberTasks.body.count, 1);
    assert.equal(memberTasks.body.tasks[0]._id, task1Id);

    // Member 1 cannot view Member 2's task
    const forbiddenGet = await request(app)
      .get(`/api/tasks/${task2Id}`)
      .set('Authorization', `Bearer ${memberToken}`);
    assert.equal(forbiddenGet.statusCode, 403);
  });

  it('4. Kanban status update persists and RBAC blocks member reassign/delete', async () => {
    const patchRes = await request(app)
      .patch(`/api/tasks/${task1Id}/status`)
      .set('Authorization', `Bearer ${memberToken}`)
      .send({ status: 'In Progress' });
    assert.equal(patchRes.statusCode, 200);
    assert.equal(patchRes.body.task.status, 'In Progress');

    // Verify persistence on re-fetch
    const fetched = await request(app)
      .get(`/api/tasks/${task1Id}`)
      .set('Authorization', `Bearer ${memberToken}`);
    assert.equal(fetched.body.task.status, 'In Progress');

    // Member cannot reassign task
    const reassignForbidden = await request(app)
      .put(`/api/tasks/${task1Id}`)
      .set('Authorization', `Bearer ${memberToken}`)
      .send({ assignedTo: member2Id });
    assert.equal(reassignForbidden.statusCode, 403);

    // Member cannot delete task
    const deleteForbidden = await request(app)
      .delete(`/api/tasks/${task1Id}`)
      .set('Authorization', `Bearer ${memberToken}`);
    assert.equal(deleteForbidden.statusCode, 403);
  });

  it('5. Search, filter, sort, and dashboard analytics work dynamically', async () => {
    const searchRes = await request(app)
      .get('/api/tasks?search=Kanban&priority=High')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(searchRes.statusCode, 200);
    assert.equal(searchRes.body.count, 1);

    const overdueRes = await request(app)
      .get('/api/tasks?deadline=overdue')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(overdueRes.statusCode, 200);
    assert.equal(overdueRes.body.count, 1);
    assert.equal(overdueRes.body.tasks[0]._id, task2Id);

    const statsRes = await request(app)
      .get('/api/dashboard/stats')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(statsRes.statusCode, 200);
    assert.equal(statsRes.body.stats.totalTasks, 2);
    assert.equal(statsRes.body.stats.inProgressTasks, 2);
    assert.equal(statsRes.body.stats.overdueTasks, 1);
    assert.equal(statsRes.body.stats.weeklyProductivity.length, 7);

    const activitiesRes = await request(app)
      .get('/api/dashboard/activities')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(activitiesRes.statusCode, 200);
    assert.ok(activitiesRes.body.activities.length >= 3);
  });

  it('6. Team management, profile update, forgot/reset password, and admin delete', async () => {
    // Non-admin cannot change role
    const roleForbidden = await request(app)
      .put(`/api/users/${memberId}`)
      .set('Authorization', `Bearer ${memberToken}`)
      .send({ role: 'admin' });
    assert.equal(roleForbidden.statusCode, 403);

    // Self name update works
    const nameUpdate = await request(app)
      .put(`/api/users/${memberId}`)
      .set('Authorization', `Bearer ${memberToken}`)
      .send({ name: 'Member One Updated' });
    assert.equal(nameUpdate.statusCode, 200);
    assert.equal(nameUpdate.body.user.name, 'Member One Updated');

    // Users list includes aggregated counts
    const usersList = await request(app)
      .get('/api/users')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(usersList.statusCode, 200);
    const m1 = usersList.body.users.find((u) => u._id === memberId);
    assert.equal(m1.assignedTaskCount, 1);

    // Forgot & reset password flow
    const forgotRes = await request(app)
      .post('/api/auth/forgot-password')
      .send({ email: 'member1@test.io' });
    assert.equal(forgotRes.statusCode, 200);
    assert.ok(forgotRes.body.devResetToken);

    const resetRes = await request(app)
      .post('/api/auth/reset-password')
      .send({ token: forgotRes.body.devResetToken, password: 'NewPassword123!' });
    assert.equal(resetRes.statusCode, 200);

    const relogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'member1@test.io', password: 'NewPassword123!' });
    assert.equal(relogin.statusCode, 200);

    // Admin deletes task
    const delRes = await request(app)
      .delete(`/api/tasks/${task1Id}`)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(delRes.statusCode, 200);
  });
});
