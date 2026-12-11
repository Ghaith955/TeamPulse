const Attendance = require('../models/Attendance');
const Employee = require('../models/Employee');
const today = require('../utils/today');
const { isId, httpError } = require('../utils/validate');

// HR records attendance on behalf of an employee: the body names who.
async function employeeFrom(req) {
  const id = req.body.employee;
  if (!isId(id)) throw httpError(400, 'Choose an employee');
  if (!(await Employee.exists({ _id: id }))) throw httpError(404, 'Employee not found');
  return id;
}

// POST /api/attendance/check-in  { employee }
exports.checkIn = async (req, res) => {
  const employee = await employeeFrom(req);
  try {
    res.status(201).json(await Attendance.create({ employee, date: today(), checkIn: new Date() }));
  } catch (e) {
    if (e.code === 11000) throw httpError(400, 'Already checked in today');
    throw e;
  }
};

// POST /api/attendance/check-out  { employee }
exports.checkOut = async (req, res) => {
  const employee = await employeeFrom(req);
  const record = await Attendance.findOne({ employee, date: today() });
  if (!record) throw httpError(400, 'No check-in yet today');
  if (record.checkOut) throw httpError(400, 'Already checked out today');
  record.checkOut = new Date();
  await record.save();
  res.json(record);
};

// GET /api/attendance?date=YYYY-MM-DD&employee=ID
exports.list = async (req, res) => {
  const filter = {};
  if (isId(req.query.employee)) filter.employee = req.query.employee;
  if (typeof req.query.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(req.query.date)) filter.date = req.query.date;
  res.json(
    await Attendance.find(filter)
      .populate('employee', 'firstName lastName photo jobTitle')
      .sort('-date -checkIn')
      .limit(500)
  );
};
