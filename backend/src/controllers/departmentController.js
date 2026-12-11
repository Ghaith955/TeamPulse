const Department = require('../models/Department');
const Employee = require('../models/Employee');
const { pick, httpError } = require('../utils/validate');

const FIELDS = ['name', 'manager'];

async function assertManager(id) {
  if (id && !(await Employee.exists({ _id: id }))) throw httpError(400, 'That manager does not exist');
}

// GET /api/departments  -> each department with its manager and current headcount
exports.list = async (_req, res) => {
  const [departments, counts] = await Promise.all([
    Department.find().populate('manager', 'firstName lastName photo jobTitle').sort('name').lean(),
    Employee.aggregate([
      { $match: { status: { $ne: 'left' }, department: { $ne: null } } },
      { $group: { _id: '$department', count: { $sum: 1 } } },
    ]),
  ]);
  const headcount = new Map(counts.map((c) => [String(c._id), c.count]));
  res.json(departments.map((d) => ({ ...d, headcount: headcount.get(String(d._id)) || 0 })));
};

exports.create = async (req, res) => {
  const body = pick(req.body, FIELDS);
  await assertManager(body.manager);
  res.status(201).json(await Department.create(body));
};

exports.update = async (req, res) => {
  const body = pick(req.body, FIELDS);
  await assertManager(body.manager);
  const dep = await Department.findByIdAndUpdate(req.params.id, body, { new: true, runValidators: true });
  if (!dep) throw httpError(404, 'Department not found');
  res.json(dep);
};

// DELETE /api/departments/:id
// Refused while someone who still works here is in it: the same people the headcount counts.
// Former employees don't block it; their records stay and only lose the link to this department.
exports.remove = async (req, res) => {
  if (await Employee.exists({ department: req.params.id, status: { $ne: 'left' } })) {
    throw httpError(400, 'Move this department\'s employees elsewhere before deleting it');
  }
  const dep = await Department.findByIdAndDelete(req.params.id);
  if (!dep) throw httpError(404, 'Department not found');
  await Employee.updateMany({ department: dep._id }, { $unset: { department: 1 } });
  res.json({ message: 'Deleted' });
};
