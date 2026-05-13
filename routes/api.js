'use strict';

const mongoose = require('mongoose');

mongoose.connect(process.env.DB);

const replySchema = new mongoose.Schema({
  text:            { type: String, required: true },
  created_on:      { type: Date, default: Date.now },
  delete_password: { type: String, required: true },
  reported:        { type: Boolean, default: false },
});

const threadSchema = new mongoose.Schema({
  board:           { type: String, required: true },
  text:            { type: String, required: true },
  created_on:      { type: Date, default: Date.now },
  bumped_on:       { type: Date, default: Date.now },
  reported:        { type: Boolean, default: false },
  delete_password: { type: String, required: true },
  replies:         [replySchema],
});

const Thread = mongoose.model('Thread', threadSchema);

module.exports = function (app) {

  app.route('/api/threads/:board')

    .post(async function (req, res) {
      try {
        const { board } = req.params;
        const { text, delete_password } = req.body;

        const thread = new Thread({
          board,
          text,
          delete_password,
          created_on: new Date(),
          bumped_on:  new Date(),
          reported:   false,
          replies:    [],
        });

        const saved = await thread.save();
        return res.json(saved);
      } catch (err) {
        return res.status(500).json({ error: err.message });
      }
    })

    .get(async function (req, res) {
      try {
        const { board } = req.params;

        const threads = await Thread.find({ board })
          .sort({ bumped_on: -1 })
          .limit(10)
          .lean();

        const result = threads.map(thread => {
          const replies = thread.replies
            .sort((a, b) => b.created_on - a.created_on)
            .slice(0, 3)
            .map(({ _id, text, created_on }) => ({ _id, text, created_on }));

          return {
            _id:        thread._id,
            text:       thread.text,
            created_on: thread.created_on,
            bumped_on:  thread.bumped_on,
            replies,
            replycount: thread.replies.length,
          };
        });

        return res.json(result);
      } catch (err) {
        return res.status(500).json({ error: err.message });
      }
    })

    .delete(async function (req, res) {
      try {
        const { thread_id, delete_password } = req.body;

        const thread = await Thread.findById(thread_id);
        if (!thread) return res.send('incorrect password');

        if (thread.delete_password !== delete_password) {
          return res.send('incorrect password');
        }

        await Thread.findByIdAndDelete(thread_id);
        return res.send('success');
      } catch (err) {
        return res.status(500).json({ error: err.message });
      }
    })

    .put(async function (req, res) {
      try {
        const { thread_id } = req.body;

        await Thread.findByIdAndUpdate(thread_id, { reported: true });
        return res.send('reported');
      } catch (err) {
        return res.status(500).json({ error: err.message });
      }
    });

  app.route('/api/replies/:board')

    .post(async function (req, res) {
      try {
        const { board } = req.params;
        const { thread_id, text, delete_password } = req.body;

        const reply = {
          text,
          delete_password,
          created_on: new Date(),
          reported:   false,
        };

        await Thread.findByIdAndUpdate(thread_id, {
          $push: { replies: reply },
          $set:  { bumped_on: new Date() },
        });

        return res.redirect(`/b/${board}/${thread_id}`);
      } catch (err) {
        return res.status(500).json({ error: err.message });
      }
    })

    .get(async function (req, res) {
      try {
        const { thread_id } = req.query;

        const thread = await Thread.findById(thread_id).lean();
        if (!thread) return res.status(404).json({ error: 'Thread not found' });

        const replies = thread.replies.map(({ _id, text, created_on }) => ({
          _id,
          text,
          created_on,
        }));

        return res.json({
          _id:        thread._id,
          text:       thread.text,
          created_on: thread.created_on,
          bumped_on:  thread.bumped_on,
          replies,
        });
      } catch (err) {
        return res.status(500).json({ error: err.message });
      }
    })

    .delete(async function (req, res) {
      try {
        const { thread_id, reply_id, delete_password } = req.body;

        const thread = await Thread.findById(thread_id);
        if (!thread) return res.send('incorrect password');

        const reply = thread.replies.id(reply_id);
        if (!reply) return res.send('incorrect password');

        if (reply.delete_password !== delete_password) {
          return res.send('incorrect password');
        }

        reply.text = '[deleted]';
        await thread.save();
        return res.send('success');
      } catch (err) {
        return res.status(500).json({ error: err.message });
      }
    })

    .put(async function (req, res) {
      try {
        const { thread_id, reply_id } = req.body;

        await Thread.findOneAndUpdate(
          { _id: thread_id, 'replies._id': reply_id },
          { $set: { 'replies.$.reported': true } }
        );
        return res.send('reported');
      } catch (err) {
        return res.status(500).json({ error: err.message });
      }
    });

};