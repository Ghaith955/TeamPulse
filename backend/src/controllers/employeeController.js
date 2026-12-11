const Employee = require('../models/Employee');
const Department = require('../models/Department');
const Leave = require('../models/Leave');
const Attendance = require('../models/Attendance');
const { isId, oneOf, text, pick, escapeRegex, httpError } = require('../utils/validate');

// The only fields the API accepts for an employee; anything else in the body is ignored.
const FIELDS = ['firstName', 'lastName', 'photo', 'email', 'phone', 'address', 'birthDate', 'gender',
  'jobTitle', 'department', 'hireDate', 'salary', 'contractType', 'status'];
const STATUSES = ['active', 'on-leave', 'left'];
const CONTRACTS = ['full-time', 'part-time', 'intern'];
// "Sort" chip values mapped to MongoDB sort strings (the raw query value never reaches MongoDB).
const SORTS = { newest: '-hireDate -createdAt', oldest: 'hireDate createdAt', name: 'firstName lastName' };

async function assertDepartment(id) {
  if (id && !(await Department.exists({ _id: id }))) throw httpError(400, 'That department does not exist');
}

// GET /api/employees?search=&department=&status=&contractType=&sort=newest&page=1&limit=10
exports.list = async (req, res) => {
  const filter = {};
  if (isId(req.query.department)) filter.department = req.query.department;
  const status = oneOf(req.query.status, STATUSES);
  if (status) filter.status = status;
  const contractType = oneOf(req.query.contractType, CONTRACTS);
  if (contractType) filter.contractType = contractType;

  // Every word must match a name, email or job title, so "sam tester" finds Sam Tester.
  const words = (text(req.query.search, 80) || '').split(/\s+/).filter(Boolean);
  if (words.length) {
    filter.$and = words.map((w) => {
      const rx = new RegExp(escapeRegex(w), 'i');
      return { $or: [{ firstName: rx }, { lastName: rx }, { email: rx }, { jobTitle: rx }] };
    });
  }

  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 10));
  const sort = Object.hasOwn(SORTS, req.query.sort) ? SORTS[req.query.sort] : SORTS.newest;

  const [data, total] = await Promise.all([
    Employee.find(filter).populate('department', 'name').sort(sort).skip((page - 1) * limit).limit(limit),
    Employee.countDocuments(filter),
  ]);
  res.json({ data, total, page, pages: Math.max(1, Math.ceil(total / limit)) });
};

// GET /api/employees/:id  -> the employee plus recent leaves and attendance
exports.getOne = async (req, res) => {
  const employee = await Employee.findById(req.params.id).populate('department', 'name');
  if (!employee) throw httpError(404, 'Employee not found');
  const [leaves, attendance] = await Promise.all([
    Leave.find({ employee: employee._id }).sort('-startDate').limit(20),
    Attendance.find({ employee: employee._id }).sort('-date').limit(30),
  ]);
  res.json({ employee, leaves, attendance });
};

exports.create = async (req, res) => {
  const body = pick(req.body, FIELDS);
  await assertDepartment(body.department);
  res.status(201).json(await Employee.create(body));
};

exports.update = async (req, res) => {
  const body = pick(req.body, FIELDS);
  await assertDepartment(body.department);
  const employee = await Employee.findByIdAndUpdate(req.params.id, body, { new: true, runValidators: true });
  if (!employee) throw httpError(404, 'Employee not found');
  res.json(employee);
};

// Deleting an employee also deletes their leave and attendance history.
exports.remove = async (req, res) => {
  const employee = await Employee.findByIdAndDelete(req.params.id);
  if (!employee) throw httpError(404, 'Employee not found');
  await Promise.all([
    Leave.deleteMany({ employee: employee._id }),
    Attendance.deleteMany({ employee: employee._id }),
    Department.updateMany({ manager: employee._id }, { $unset: { manager: 1 } }),
  ]);
  res.json({ message: 'Deleted' });
};
