const mongoose = require('mongoose');

// The single HR account. It is created and kept in sync from .env by config/seedHr.js.
const schema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, select: false }, // bcrypt hash, never sent to the client
    name: { type: String, trim: true, default: 'HR Manager' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('User', schema);
