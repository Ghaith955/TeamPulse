const Leave = require('../models/Leave');
const Employee = require('../models/Employee');
const { isId, oneOf, text, pick, httpError } = require('../utils/validate');

const STATUSES = ['pending', 'approved', 'rejected'];

// Leave dates are calendar days ("2026-12-24"). Each one is stored as noon UTC on that day,
// so it lands on the same date in every timezone from UTC-11 to UTC+11.
function calendarDay(value) {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T12:00:00Z`) : new Date(NaN);
}

// GET /api/leaves?status=&employee=
exports.list = async (req, res) => {
  const filter = {};
  if (isId(req.query.employee)) filter.employee = req.query.employee;
  const status = oneOf(req.query.status, STATUSES);
  if (status) filter.status = status;
  res.json(await Leave.find(filter).populate('employee', 'firstName lastName photo jobTitle').sort('-createdAt'));
};

// POST /api/leaves  { employee, type, startDate, endDate, reason }  -> always starts as "pending"
exports.create = async (req, res) => {
  const body = pick(req.body, ['employee', 'type']);
  body.reason = text(req.body.reason, 300);
  if (!isId(body.employee)) throw httpError(400, 'Choose an employee');
  if (!(await Employee.exists({ _id: body.employee }))) throw httpError(400, 'That employee does not exist');

  const startDate = calendarDay(req.body.startDate);
  const endDate = calendarDay(req.body.endDate);
  if (isNaN(startDate) || isNaN(endDate)) throw httpError(400, 'Choose a start and an end date');
  if (endDate < startDate) throw httpError(400, 'The end date must be on or after the start date');

  res.status(201).json(await Leave.create({ ...body, startDate, endDate, status: 'pending' }));
};

// PATCH /api/leaves/:id/status  { status: 'approved' | 'rejected' }
exports.setStatus = async (req, res) => {
  const status = oneOf(req.body.status, ['approved', 'rejected']);
  if (!status) throw httpError(400, 'Status must be approved or rejected');
  const leave = await Leave.findByIdAndUpdate(req.params.id, { status, reviewedBy: req.user._id }, { new: true });
  if (!leave) throw httpError(404, 'Leave request not found');
  res.json(leave);
};

exports.remove = async (req, res) => {
  const leave = await Leave.findByIdAndDelete(req.params.id);
  if (!leave) throw httpError(404, 'Leave request not found');
  res.json({ message: 'Deleted' });
};
