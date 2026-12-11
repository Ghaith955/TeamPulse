/**
 * Demo data for trying the app: 4 departments, 9 employees, a few leave
 * requests and today's check-ins. Every demo email ends in @teampulse.test,
 * so the data is easy to spot and to remove.
 *
 *   npm run seed:demo               add (or refresh) the demo data
 *   npm run seed:demo -- --clear    remove every @teampulse.test employee and their records
 */
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const mongoose = require('mongoose');
const { mongoUri } = require('../src/config/env');
const Department = require('../src/models/Department');
const Employee = require('../src/models/Employee');
const Leave = require('../src/models/Leave');
const Attendance = require('../src/models/Attendance');
const today = require('../src/utils/today');

const DEMO_EMAIL = /@teampulse\.test$/i;
const DEPARTMENTS = ['Engineering', 'Design', 'Sales', 'People Ops'];

// Dates relative to today, so the demo always has a recent hire and current leave.
const daysFromNow = (n) => {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + n);
  return d;
};

const PEOPLE = [
  ['Amira', 'Ben Salem', 'Product Designer', 'Design', '2021-03-15', 'active', 'full-time'],
  ['Youssef', 'Trabelsi', 'Backend Developer', 'Engineering', '2020-10-17', 'active', 'full-time'],
  ['Lina', 'Haddad', 'UX Researcher', 'Design', '2022-05-02', 'on-leave', 'full-time'],
  ['Karim', 'Mansour', 'Sales Lead', 'Sales', '2019-01-05', 'active', 'full-time'],
  ['Nour', 'Jebali', 'Account Executive', 'Sales', '2023-02-20', 'active', 'part-time'],
  ['Omar', 'Gharbi', 'DevOps Engineer', 'Engineering', '2021-06-01', 'left', 'full-time'],
  ['Sarra', 'Bouazizi', 'HR Generalist', 'People Ops', '2022-09-12', 'active', 'full-time'],
  ['Mehdi', 'Chaabane', 'Frontend Developer', 'Engineering', '2024-04-08', 'active', 'full-time'],
  ['Ines', 'Karray', 'Recruiting Intern', 'People Ops', daysFromNow(-16), 'active', 'intern'],
];

const emailOf = (first, last) => `${first}.${last}`.toLowerCase().replace(/\s+/g, '') + '@teampulse.test';

async function clear() {
  const demo = await Employee.find({ email: DEMO_EMAIL }, '_id');
  const ids = demo.map((e) => e._id);
  await Leave.deleteMany({ employee: { $in: ids } });
  await Attendance.deleteMany({ employee: { $in: ids } });
  await Employee.deleteMany({ _id: { $in: ids } });
  // Remove demo departments that are now empty.
  for (const name of DEPARTMENTS) {
    const dep = await Department.findOne({ name });
    if (dep && !(await Employee.exists({ department: dep._id }))) await dep.deleteOne();
  }
  console.log(`Removed ${ids.length} demo employees and their leave and attendance records.`);
}

async function seed() {
  const deps = {};
  for (const name of DEPARTMENTS) {
    deps[name] = await Department.findOneAndUpdate({ name }, { name }, { upsert: true, new: true });
  }

  const people = {};
  for (const [i, [firstName, lastName, jobTitle, dep, hireDate, status, contractType]] of PEOPLE.entries()) {
    const email = emailOf(firstName, lastName);
    people[firstName] = await Employee.findOneAndUpdate(
      { email },
      {
        firstName, lastName, email, jobTitle, status, contractType,
        department: deps[dep]._id,
        hireDate: new Date(hireDate),
        phone: `(555) 010-${String(101 + i).padStart(4, '0')}`,
      },
      { upsert: true, new: true, runValidators: true }
    );
  }

  // Department managers.
  await Department.updateOne({ _id: deps.Design._id }, { manager: people.Amira._id });
  await Department.updateOne({ _id: deps.Sales._id }, { manager: people.Karim._id });
  await Department.updateOne({ _id: deps.Engineering._id }, { manager: people.Youssef._id });

  // Leave requests: one approved (Lina is away now) and two waiting for HR.
  const leaves = [
    [people.Lina, 'annual', daysFromNow(-2), daysFromNow(5), 'Family trip', 'approved'],
    [people.Amira, 'annual', daysFromNow(7), daysFromNow(9), 'Long weekend', 'pending'],
    [people.Nour, 'sick', daysFromNow(1), daysFromNow(1), 'Doctor appointment', 'pending'],
  ];
  for (const [emp, type, startDate, endDate, reason, status] of leaves) {
    await Leave.findOneAndUpdate({ employee: emp._id, reason }, { employee: emp._id, type, startDate, endDate, reason, status }, { upsert: true });
  }

  // Today's check-ins.
  const at = (h, m) => { const d = new Date(); d.setHours(h, m, 0, 0); return d; };
  for (const [emp, inAt] of [[people.Youssef, at(8, 52)], [people.Karim, at(9, 10)], [people.Mehdi, at(9, 24)]]) {
    await Attendance.updateOne({ employee: emp._id, date: today() }, { $setOnInsert: { checkIn: inAt } }, { upsert: true });
  }

  console.log(`Demo data ready: ${DEPARTMENTS.length} departments, ${PEOPLE.length} employees, ${leaves.length} leave requests, 3 check-ins today.`);
}

mongoose
  .connect(mongoUri)
  .then(() => (process.argv.includes('--clear') ? clear() : seed()))
  .then(() => mongoose.disconnect())
  .catch((e) => {
    console.error(e.message);
    process.exit(1);
  });
