const chaiHttp = require('chai-http');
const chai = require('chai');
const assert = chai.assert;
const server = require('../server');

chai.use(chaiHttp);

const BOARD = 'testboard';
let testThreadId;
let testReplyId;

suite('Functional Tests', function () {

  // ========================
  // THREAD TESTS
  // ========================

  test('Creating a new thread', function (done) {
    chai.request(server)
      .post(`/api/threads/${BOARD}`)
      .send({ text: 'Test thread', delete_password: 'password123' })
      .end(function (err, res) {
        assert.equal(res.status, 200);
        done();
      });
  });

  test('Viewing the 10 most recent threads with 3 replies each', function (done) {
    chai.request(server)
      .get(`/api/threads/${BOARD}`)
      .end(function (err, res) {
        assert.equal(res.status, 200);
        assert.isArray(res.body);
        assert.isAtMost(res.body.length, 10);

        const thread = res.body[0];
        assert.property(thread, '_id');
        assert.property(thread, 'text');
        assert.property(thread, 'created_on');
        assert.property(thread, 'bumped_on');
        assert.property(thread, 'replies');
        assert.notProperty(thread, 'reported');
        assert.notProperty(thread, 'delete_password');
        assert.isAtMost(thread.replies.length, 3);

        // Save thread id for later tests
        testThreadId = thread._id;

        done();
      });
  });

  test('Deleting a thread with incorrect password', function (done) {
    chai.request(server)
      .delete(`/api/threads/${BOARD}`)
      .send({ thread_id: testThreadId, delete_password: 'wrongpassword' })
      .end(function (err, res) {
        assert.equal(res.status, 200);
        assert.equal(res.text, 'incorrect password');
        done();
      });
  });

  test('Reporting a thread', function (done) {
    chai.request(server)
      .put(`/api/threads/${BOARD}`)
      .send({ thread_id: testThreadId })
      .end(function (err, res) {
        assert.equal(res.status, 200);
        assert.equal(res.text, 'reported');
        done();
      });
  });

  // ========================
  // REPLY TESTS
  // ========================

  test('Creating a new reply', function (done) {
    chai.request(server)
      .post(`/api/replies/${BOARD}`)
      .send({
        thread_id:       testThreadId,
        text:            'Test reply',
        delete_password: 'replypass123',
      })
      .end(function (err, res) {
        assert.equal(res.status, 200);
        done();
      });
  });

  test('Viewing a single thread with all replies', function (done) {
    chai.request(server)
      .get(`/api/replies/${BOARD}`)
      .query({ thread_id: testThreadId })
      .end(function (err, res) {
        assert.equal(res.status, 200);
        assert.property(res.body, '_id');
        assert.property(res.body, 'text');
        assert.property(res.body, 'replies');
        assert.isArray(res.body.replies);
        assert.notProperty(res.body, 'reported');
        assert.notProperty(res.body, 'delete_password');

        const reply = res.body.replies[0];
        assert.property(reply, '_id');
        assert.property(reply, 'text');
        assert.notProperty(reply, 'reported');
        assert.notProperty(reply, 'delete_password');

        // Save reply id for later tests
        testReplyId = reply._id;

        done();
      });
  });

  test('Deleting a reply with incorrect password', function (done) {
    chai.request(server)
      .delete(`/api/replies/${BOARD}`)
      .send({
        thread_id:       testThreadId,
        reply_id:        testReplyId,
        delete_password: 'wrongpassword',
      })
      .end(function (err, res) {
        assert.equal(res.status, 200);
        assert.equal(res.text, 'incorrect password');
        done();
      });
  });

  test('Deleting a reply with correct password', function (done) {
    chai.request(server)
      .delete(`/api/replies/${BOARD}`)
      .send({
        thread_id:       testThreadId,
        reply_id:        testReplyId,
        delete_password: 'replypass123',
      })
      .end(function (err, res) {
        assert.equal(res.status, 200);
        assert.equal(res.text, 'success');
        done();
      });
  });

  test('Reporting a reply', function (done) {
    chai.request(server)
      .put(`/api/replies/${BOARD}`)
      .send({ thread_id: testThreadId, reply_id: testReplyId })
      .end(function (err, res) {
        assert.equal(res.status, 200);
        assert.equal(res.text, 'reported');
        done();
      });
  });

  test('Deleting a thread with correct password', function (done) {
    chai.request(server)
      .delete(`/api/threads/${BOARD}`)
      .send({ thread_id: testThreadId, delete_password: 'password123' })
      .end(function (err, res) {
        assert.equal(res.status, 200);
        assert.equal(res.text, 'success');
        done();
      });
  });

});