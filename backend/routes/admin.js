const router = require('express').Router();
const bcrypt = require('bcryptjs');
const { auth, allow } = require('../middleware/auth');
const User = require('../models/User');
const Class = require('../models/Class');
const Student = require('../models/Student');
const School = require('../models/School');
const genCode = () => Math.random().toString(36).slice(2, 8).toUpperCase();

router.use(auth, allow('admin'));

const ROLES = ['directeur', 'enseignant', 'comptable', 'parent', 'eleve'];

router.get('/data', async (req, res) => {
  const { schoolId } = req.user;
  const [users, classes, students, school] = await Promise.all([
    User.find({ schoolId }).select('-password').lean(),
    Class.find({ schoolId }).lean(),
    Student.find({ schoolId }).lean(),
    School.findById(schoolId).lean()
  ]);
  // Donne un matricule aux élèves créés avant l'ajout de cette fonction
  for (const s of students.filter((x) => !x.matricule)) {
    s.matricule = genCode();
    await Student.updateOne({ _id: s._id }, { matricule: s.matricule });
  }
  res.json({ users, classes, students, school });
});

router.post('/classes', async (req, res) => {
  const { name, level, capacity } = req.body;
  if (!name) return res.status(400).json({ message: 'Nom de classe obligatoire' });
  const c = await Class.create({ schoolId: req.user.schoolId, name, level, capacity: Number(capacity) || 30 });
  res.status(201).json(c);
});

router.post('/students', async (req, res) => {
  const { firstName, lastName, classId, tuitionFee } = req.body;
  const { schoolId } = req.user;
  if (!firstName || !lastName || !classId)
    return res.status(400).json({ message: 'Prénom, nom et classe obligatoires' });
  if (!(await Class.exists({ _id: classId, schoolId })))
    return res.status(404).json({ message: 'Classe introuvable' });
  const s = await Student.create({
    schoolId, classId, firstName, lastName,
    enrollmentYear: new Date().getFullYear(),
    tuitionFee: Number(tuitionFee) || 1200,
    matricule: genCode()
  });
  res.status(201).json(s);
});

router.post('/users', async (req, res) => {
  const { name, email, password, role, studentId } = req.body;
  const { schoolId } = req.user;
  if (!ROLES.includes(role)) return res.status(400).json({ message: 'Rôle invalide' });
  if (!name || !email || !password || password.length < 8)
    return res.status(400).json({ message: 'Champs invalides (mot de passe : 8 caractères minimum)' });
  if (await User.exists({ email: email.toLowerCase() }))
    return res.status(409).json({ message: 'Email déjà utilisé' });

  const user = await User.create({
    name, email: email.toLowerCase(),
    password: await bcrypt.hash(password, 10), role, schoolId
  });
  if (studentId && (role === 'parent' || role === 'eleve')) {
    await Student.updateOne(
      { _id: studentId, schoolId },
      role === 'parent' ? { parentId: user._id } : { userId: user._id }
    );
  }
  res.status(201).json({ id: user._id });
});

router.delete('/users/:id', async (req, res) => {
  if (req.params.id === req.user.id)
    return res.status(400).json({ message: 'Vous ne pouvez pas supprimer votre propre compte' });
  await User.deleteOne({ _id: req.params.id, schoolId: req.user.schoolId });
  res.json({ ok: true });
});

module.exports = router ;