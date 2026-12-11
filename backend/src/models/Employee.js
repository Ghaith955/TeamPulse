const mongoose = require('mongoose');

const schema = new mongoose.Schema(
  {
    firstName: { type: String, required: [true, 'First name is required'], trim: true, maxlength: 60 },
    lastName: { type: String, required: [true, 'Last name is required'], trim: true, maxlength: 60 },
    // Only http(s) links, so a "javascript:" URL can never end up in an <img src>.
    photo: { type: String, trim: true, maxlength: 500, match: [/^https?:\/\/\S+$/i, 'Photo must be a link starting with http:// or https://'] },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 120,
      match: [/^\S+@\S+\.\S+$/, 'Enter a valid email address'],
    },
    phone: { type: String, trim: true, maxlength: 30 },
    address: { type: String, trim: true, maxlength: 200 },
    birthDate: Date,
    gender: { type: String, enum: ['male', 'female', 'other'] },
    jobTitle: { type: String, trim: true, maxlength: 80 },
    department: { type: mongoose.Schema.Types.ObjectId, ref: 'Department' },
    hireDate: { type: Date, default: Date.now },
    salary: { type: Number, min: [0, 'Salary cannot be negative'], max: 10000000 },
    contractType: { type: String, enum: ['full-time', 'part-time', 'intern'], default: 'full-time' },
    status: { type: String, enum: ['active', 'on-leave', 'left'], default: 'active' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Employee', schema);
