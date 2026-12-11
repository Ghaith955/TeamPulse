/**
 * The app has exactly one login: the HR account described in .env.
 * On every startup this creates that account if it's missing, and re-hashes
 * the password when HR_PASSWORD changed, so .env is the single source of truth.
 */
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const { hr } = require('./env');

const BCRYPT_ROUNDS = 12;

module.exports = async function ensureHrAccount() {
  const user = await User.findOne({ email: hr.email }).select('+password');

  if (!user) {
    await User.create({ email: hr.email, name: hr.name, password: await bcrypt.hash(hr.password, BCRYPT_ROUNDS) });
    console.log(`HR account created: ${hr.email}`);
    return;
  }

  const passwordMatches = await bcrypt.compare(hr.password, user.password);
  if (!passwordMatches || user.name !== hr.name) {
    if (!passwordMatches) user.password = await bcrypt.hash(hr.password, BCRYPT_ROUNDS);
    user.name = hr.name;
    await user.save();
    console.log(`HR account updated from .env: ${hr.email}`);
  }
};
