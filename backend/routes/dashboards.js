const router = require('express').Router();
const mongoose = require('mongoose');
const { auth, allow } = require('../middleware/auth');
const Absence = require('../models/Absence');
const Grade = require('../models/Grade');
const Student = require('../models/Student');
const Payment = require('../models/Payment');
const Class = require('../models/Class');
const Subject = require('../models/Subject');

const sid = (req) => new mongoose.Types.ObjectId(req.user.schoolId);

function forecast(values) {
  const n = values.length;
  if (n < 2) return values[0] ?? 0;
  const xs = values.map((_, i) => i);
  const mx = xs.reduce((a, b) => a + b) / n;
  const my = values.reduce((a, b) => a + b) / n;
  const slope = xs.reduce((s, x, i) => s + (x - mx) * (values[i] - my), 0) /
                xs.reduce((s, x) => s + (x - mx) ** 2, 0);
  return Math.round(my + slope * (n - mx));
}

// ---------- Dashboard 5 : Absences ----------
router.get('/absences/monthly', auth, allow('admin', 'directeur'), async (req, res) => {
  res.json(await Absence.aggregate([
    { $match: { schoolId: sid(req) } },
    { $group: { _id: { month: { $month: '$date' }, justified: '$justified' }, count: { $sum: 1 } } },
    { $sort: { '_id.month': 1 } }
  ]));
});

router.get('/absences/vs-grades', auth, allow('admin', 'directeur'), async (req, res) => {
  const abs = await Absence.aggregate([
    { $match: { schoolId: sid(req) } },
    { $group: { _id: '$studentId', absences: { $sum: 1 } } }
  ]);
  const avg = await Grade.aggregate([
    { $match: { schoolId: sid(req) } },
    { $group: { _id: '$studentId', average: { $avg: '$value' } } }
  ]);
  const avgMap = Object.fromEntries(avg.map(a => [a._id, a.average]));
  res.json(abs.map(a => ({ studentId: a._id, absences: a.absences, average: avgMap[a._id] ?? null })));
});

// ---------- Dashboard 6 : Stratégique ----------
router.get('/strategic/enrollment', auth, allow('admin', 'directeur'), async (req, res) => {
  const data = await Student.aggregate([
    { $match: { schoolId: sid(req) } },
    { $group: { _id: '$enrollmentYear', total: { $sum: 1 } } },
    { $sort: { _id: 1 } }
  ]);
  const history = data.map(d => ({ year: d._id, total: d.total }));
  res.json({ history, forecast: { year: history.at(-1)?.year + 1, total: forecast(history.map(h => h.total)) } });
});

router.get('/strategic/revenue', auth, allow('admin', 'directeur'), async (req, res) => {
  const data = await Payment.aggregate([
    { $match: { schoolId: sid(req) } },
    { $group: { _id: { $year: '$date' }, total: { $sum: '$amount' } } },
    { $sort: { _id: 1 } }
  ]);
  const history = data.map(d => ({ year: d._id, total: d.total }));
  res.json({ history, forecast: { year: history.at(-1)?.year + 1, total: forecast(history.map(h => h.total)) } });
});
const r1 = (n) => Math.round(n * 10) / 10;
const yearRange = () => {
  const y = new Date().getFullYear();
  return { year: y, start: new Date(y, 0, 1), end: new Date(y + 1, 0, 1) };
};

// ---------- General ----------
router.get('/general', auth, allow('admin', 'directeur'), async (req, res) => {
  const schoolId = sid(req);
  const [classes, perClass, byYear] = await Promise.all([
    Class.find({ schoolId }).lean(),
    Student.aggregate([{ $match: { schoolId } }, { $group: { _id: '$classId', count: { $sum: 1 } } }]),
    Student.aggregate([{ $match: { schoolId } }, { $group: { _id: '$enrollmentYear', count: { $sum: 1 } } }, { $sort: { _id: 1 } }])
  ]);
  const countMap = Object.fromEntries(perClass.map((c) => [String(c._id), c.count]));
  const rows = classes.map((c) => {
    const count = countMap[String(c._id)] || 0;
        const rate = Math.round((count / c.capacity) * 100);
    return { name: c.name, count, capacity: c.capacity, rate,
      status: rate > 100 ? 'surchargée' : rate < 60 ? 'sous-remplie' : 'normale' };
  });
  res.json({
    totalStudents: rows.reduce((s, r) => s + r.count, 0),
    totalClasses: classes.length,
    classes: rows,
    byYear: byYear.map((y) => ({ year: y._id, total: y.count }))
  });
});

// ---------- Finances ----------
router.get('/finances', auth, allow('admin', 'directeur', 'comptable'), async (req, res) => {
  const schoolId = sid(req);
  const { year, start, end } = yearRange();
  const match = { schoolId, date: { $gte: start, $lt: end } };
  const [students, paid, monthly] = await Promise.all([
    Student.find({ schoolId }).select('firstName lastName tuitionFee').lean(),
    Payment.aggregate([{ $match: match }, { $group: { _id: '$studentId', paid: { $sum: '$amount' } } }]),
    Payment.aggregate([{ $match: match }, { $group: { _id: { $month: '$date' }, total: { $sum: '$amount' } } }, { $sort: { _id: 1 } }])
  ]);
  const paidMap = Object.fromEntries(paid.map((p) => [String(p._id), p.paid]));
  const expected = students.reduce((s, st) => s + st.tuitionFee, 0);
  const collected = paid.reduce((s, p) => s + p.paid, 0);
  const late = students
    .map((st) => ({ name: `${st.firstName} ${st.lastName}`, due: Math.round(st.tuitionFee - (paidMap[String(st._id)] || 0)) }))
    .filter((x) => x.due > 0)
    .sort((a, b) => b.due - a.due);
  res.json({
    year, expected, collected,
    remaining: expected - collected,
    rate: Math.round((collected / expected) * 100),
    lateCount: late.length,
    topLate: late.slice(0, 10),
    monthly: monthly.map((m) => ({ month: m._id, total: m.total }))
  });
});

// ---------- Pedagogie ----------
router.get('/pedagogie', auth, allow('admin', 'directeur'), async (req, res) => {
  const schoolId = sid(req);
  const [byStudent, bySubject, byTerm, students, classes, subjects] = await Promise.all([
    Grade.aggregate([{ $match: { schoolId } }, { $group: { _id: '$studentId', avg: { $avg: '$value' } } }]),
    Grade.aggregate([{ $match: { schoolId } }, { $group: { _id: '$subjectId', avg: { $avg: '$value' } } }]),
    Grade.aggregate([{ $match: { schoolId } }, { $group: { _id: '$term', avg: { $avg: '$value' } } }, { $sort: { _id: 1 } }]),
    Student.find({ schoolId }).select('firstName lastName classId').lean(),
    Class.find({ schoolId }).lean(),
    Subject.find({ schoolId }).lean()
  ]);
  const stMap = Object.fromEntries(students.map((s) => [String(s._id), s]));
  const clMap = Object.fromEntries(classes.map((c) => [String(c._id), c.name]));
  const sbMap = Object.fromEntries(subjects.map((s) => [String(s._id), s.name]));

  const perClass = {};
  byStudent.forEach((b) => {
    const st = stMap[String(b._id)];
    if (!st) return;
    (perClass[clMap[String(st.classId)] || '?'] ||= []).push(b.avg);
  });
  const classAvg = Object.entries(perClass)
    .map(([name, arr]) => ({
      name,
      avg: r1(arr.reduce((a, b) => a + b) / arr.length),
      success: Math.round((arr.filter((a) => a >= 10).length / arr.length) * 100)
    }))
    .sort((a, b) => a.name.localeCompare(b.name));

  const passed = byStudent.filter((b) => b.avg >= 10).length;
  const struggling = byStudent.filter((b) => b.avg < 10).sort((a, b) => a.avg - b.avg);
  res.json({
    successRate: Math.round((passed / byStudent.length) * 100),
    failRate: Math.round(((byStudent.length - passed) / byStudent.length) * 100),
    strugglingCount: struggling.length,
    classAvg,
    subjects: bySubject.map((s) => ({ name: sbMap[String(s._id)], avg: r1(s.avg) })).sort((a, b) => b.avg - a.avg),
    terms: byTerm.map((t) => ({ term: `T${t._id}`, avg: r1(t.avg) })),
    struggling: struggling.slice(0, 10).map((b) => {
      const st = stMap[String(b._id)];
      return { name: st ? `${st.firstName} ${st.lastName}` : '?', avg: r1(b.avg) };
    })
  });
});

// ---------- Risques (Early Warning System) ----------
router.get('/risques', auth, allow('admin', 'directeur'), async (req, res) => {
  const schoolId = sid(req);
  const { start, end } = yearRange();
  const [students, abs, avg, paid] = await Promise.all([
    Student.find({ schoolId }).select('firstName lastName tuitionFee').lean(),
    Absence.aggregate([{ $match: { schoolId } }, { $group: { _id: '$studentId', n: { $sum: 1 } } }]),
    Grade.aggregate([{ $match: { schoolId } }, { $group: { _id: '$studentId', avg: { $avg: '$value' } } }]),
    Payment.aggregate([{ $match: { schoolId, date: { $gte: start, $lt: end } } }, { $group: { _id: '$studentId', paid: { $sum: '$amount' } } }])
  ]);
  const absMap = Object.fromEntries(abs.map((a) => [String(a._id), a.n]));
  const avgMap = Object.fromEntries(avg.map((a) => [String(a._id), a.avg]));
  const paidMap = Object.fromEntries(paid.map((p) => [String(p._id), p.paid]));

  const rows = students.map((st) => {
    const id = String(st._id);
    const a = absMap[id] || 0;
    const g = avgMap[id];
    const due = Math.max(0, st.tuitionFee - (paidMap[id] || 0));
    let score = 0;
    const reasons = [];
    if (g != null && g < 10) { score += 2; reasons.push('Moyenne < 10'); }
    else if (g != null && g < 12) { score += 1; reasons.push('Moyenne faible'); }
    if (a >= 18) { score += 2; reasons.push(`${a} absences`); }
    else if (a >= 12) { score += 1; reasons.push(`${a} absences`); }
    if (due >= 800) { score += 2; reasons.push('Impayés élevés'); }
    else if (due >= 400) { score += 1; reasons.push('Impayés'); }
    return {
      name: `${st.firstName} ${st.lastName}`, absences: a,
      average: g != null ? r1(g) : null, due: Math.round(due),
      score, reasons: reasons.join(', '),
      level: score >= 4 ? 'élevé' : score >= 2 ? 'moyen' : 'faible'
    };
  });
  const counts = { élevé: 0, moyen: 0, faible: 0 };
  rows.forEach((r) => counts[r.level]++);
  res.json({
    counts,
    topRisk: rows.filter((r) => r.level === 'élevé').sort((a, b) => b.score - a.score).slice(0, 15)
  });
});

module.exports = router;