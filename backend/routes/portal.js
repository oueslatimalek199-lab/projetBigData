const router = require('express').Router();
const { auth, allow } = require('../middleware/auth');
const Student = require('../models/Student');
const Class = require('../models/Class');
const Subject = require('../models/Subject');
const Grade = require('../models/Grade');
const Absence = require('../models/Absence');
const Payment = require('../models/Payment');

const r1 = (n) => Math.round(n * 10) / 10;

// ---------- Enseignant : élèves et matières ----------
router.get('/teacher/students', auth, allow('enseignant'), async (req, res) => {
  const { schoolId } = req.user;
  const [students, classes, subjects] = await Promise.all([
    Student.find({ schoolId }).select('firstName lastName classId').lean(),
    Class.find({ schoolId }).lean(),
    Subject.find({ schoolId }).lean()
  ]);
  const clMap = Object.fromEntries(classes.map((c) => [String(c._id), c.name]));
  res.json({
    classes: classes.map((c) => c.name).sort(),
    subjects: subjects.map((s) => ({ id: s._id, name: s.name })),
    students: students
      .map((s) => ({ id: s._id, name: `${s.firstName} ${s.lastName}`, className: clMap[String(s.classId)] || '?' }))
      .sort((a, b) => a.className.localeCompare(b.className) || a.name.localeCompare(b.name))
  });
});

// ---------- Enseignant : saisir ou modifier une note ----------
router.post('/teacher/grades', auth, allow('enseignant'), async (req, res) => {
  const { studentId, subjectId } = req.body;
  const value = Number(req.body.value);
  const term = Number(req.body.term);
  if (!(value >= 0 && value <= 20) || ![1, 2, 3].includes(term))
    return res.status(400).json({ message: 'Note (0 à 20) ou trimestre (1 à 3) invalide' });

  const { schoolId } = req.user;
  const [student, subject] = await Promise.all([
    Student.exists({ _id: studentId, schoolId }),
    Subject.exists({ _id: subjectId, schoolId })
  ]);
  if (!student || !subject) return res.status(404).json({ message: 'Élève ou matière introuvable' });

  const grade = await Grade.findOneAndUpdate(
    { schoolId, studentId, subjectId, term },
    { value },
    { upsert: true, new: true }
  );
  res.json(grade);
});

// ---------- Parent et élève : suivi ----------
router.get('/me', auth, allow('parent', 'eleve'), async (req, res) => {
  const { id, role, schoolId } = req.user;
  const filter = role === 'parent' ? { schoolId, parentId: id } : { schoolId, userId: id };
  const [students, subjects, classes] = await Promise.all([
    Student.find(filter).lean(),
    Subject.find({ schoolId }).lean(),
    Class.find({ schoolId }).lean()
  ]);
  const sbMap = Object.fromEntries(subjects.map((s) => [String(s._id), s.name]));
  const clMap = Object.fromEntries(classes.map((c) => [String(c._id), c.name]));
  const year = new Date().getFullYear();

  const children = await Promise.all(students.map(async (st) => {
    const [grades, absences, payments] = await Promise.all([
      Grade.find({ schoolId, studentId: st._id }).lean(),
      Absence.find({ schoolId, studentId: st._id }).sort({ date: -1 }).lean(),
      role === 'parent'
        ? Payment.find({ schoolId, studentId: st._id, date: { $gte: new Date(year, 0, 1) } }).lean()
        : []
    ]);

    const bySubject = {};
    grades.forEach((g) => {
      const name = sbMap[String(g.subjectId)];
      (bySubject[name] ||= { name })[`t${g.term}`] = g.value;
    });
    const rows = Object.values(bySubject).map((r) => {
      const vals = [r.t1, r.t2, r.t3].filter((v) => v != null);
      return { ...r, avg: vals.length ? r1(vals.reduce((a, b) => a + b) / vals.length) : null };
    });
    const overall = rows.length ? r1(rows.reduce((s, r) => s + r.avg, 0) / rows.length) : null;
    const paid = payments.reduce((s, p) => s + p.amount, 0);

    return {
      name: `${st.firstName} ${st.lastName}`,
      className: clMap[String(st.classId)] || '?',
      grades: rows,
      overall,
      absences: {
        total: absences.length,
        justified: absences.filter((a) => a.justified).length,
        unjustified: absences.filter((a) => !a.justified).length,
        recent: absences.slice(0, 5).map((a) => ({ date: a.date, justified: a.justified }))
      },
      fees: role === 'parent'
        ? { year, expected: st.tuitionFee, paid: Math.round(paid), due: Math.max(0, Math.round(st.tuitionFee - paid)) }
        : null
    };
  }));

  res.json({ role, children });
});

module.exports = router;