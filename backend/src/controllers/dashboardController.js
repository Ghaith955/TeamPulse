const Employee = require('../models/Employee');
const Leave = require('../models/Leave');
const Attendance = require('../models/Attendance');
const today = require('../utils/today');

exports.stats = async (_req, res) => {
  const now = new Date();
  const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  // Today, from local midnight to the next midnight. A leave counts if it overlaps this range,
  // so a leave that ends today still counts in the afternoon.
  const dayStart = new Date(now);
  dayStart.setHours(0, 0, 0, 0);
  const dayEnd = new Date(dayStart);
  dayEnd.setDate(dayEnd.getDate() + 1);

  const [total, active, newHires, onLeaveToday, pendingLeaves, presentToday, byDepartment] = await Promise.all([
    Employee.countDocuments(),
    Employee.countDocuments({ status: 'active' }),
    Employee.countDocuments({ hireDate: { $gte: monthAgo } }),
    Leave.countDocuments({ status: 'approved', startDate: { $lt: dayEnd }, endDate: { $gte: dayStart } }),
    Leave.countDocuments({ status: 'pending' }),
    Attendance.countDocuments({ date: today() }),
    Employee.aggregate([
      { $match: { status: { $ne: 'left' } } },
      { $group: { _id: '$department', count: { $sum: 1 } } },
      { $lookup: { from: 'departments', localField: '_id', foreignField: '_id', as: 'dep' } },
      {
        $project: {
          _id: 0,
          department: { $ifNull: [{ $arrayElemAt: ['$dep.name', 0] }, 'No department'] },
          count: 1,
        },
      },
      { $sort: { count: -1 } },
    ]),
  ]);

  res.json({ total, active, newHires, onLeaveToday, pendingLeaves, presentToday, byDepartment });
};
