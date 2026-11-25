const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const School = require('../models/School');
const Student = require('../models/Student');
const genCode = () => Math.random().toString(36).slice(2, 8).toUpperCase();

router.post('/login', async (req, res) => {
const user = await User.findOne({ email: (req.body.email || '').toLowerCase() });
  if (!user || !(await bcrypt.compare(req.body.password, user.password)))
    return res.status(401).json({ message: 'Identifiants incorrects' });

  const token = jwt.sign(
    { id: user._id, role: user.role, schoolId: user.schoolId },
    process.env.JWT_SECRET,
    { expiresIn: '1d' }
  );
  res.json({ token, role: user.role, name: user.name });
});
router.post('/register-school', async (req, res) => {
  const { schoolName, city, name, email, password } = req.body;
  if (!schoolName || !name || !email || !password)
    return res.status(400).json({ message: 'Tous les champs sont obligatoires' });
  if (password.length < 8)
    return res.status(400).json({ message: 'Mot de passe : 8 caractères minimum' });
  if (await User.exists({ email: email.toLowerCase() }))
    return res.status(409).json({ message: 'Cet email est déjà utilisé' });

    const school = await School.create({ name: schoolName, city, code: genCode() });
  const user = await User.create({
    name, email: email.toLowerCase(),
    password: await bcrypt.hash(password, 10),
    role: 'admin', schoolId: school._id
  });
  const token = jwt.sign(
    { id: user._id, role: user.role, schoolId: school._id },
    process.env.JWT_SECRET,
    { expiresIn: '1d' }
  );
  res.status(201).json({ token, role: user.role, name: user.name });
});
router.post('/join', async (req, res) => {
  const { schoolCode, matricule, role, name, email, password } = req.body;
  if (!['parent', 'eleve'].includes(role) || !schoolCode || !matricule || !name || !email || !password)
    return res.status(400).json({ message: 'Tous les champs sont obligatoires' });
  if (password.length < 8)
    return res.status(400).json({ message: 'Mot de passe : 8 caractères minimum' });

  const school = await School.findOne({ code: schoolCode.trim().toUpperCase() });
  const student = school && await Student.findOne({
    schoolId: school._id, matricule: matricule.trim().toUpperCase()
  });
  if (!student) return res.status(404).json({ message: 'Code établissement ou matricule invalide' });

  const field = role === 'parent' ? 'parentId' : 'userId';
  if (student[field]) return res.status(409).json({ message: 'Un compte est déjà lié à cet élève' });
  if (await User.exists({ email: email.toLowerCase() }))
    return res.status(409).json({ message: 'Cet email est déjà utilisé' });

  const user = await User.create({
    name, email: email.toLowerCase(),
    password: await bcrypt.hash(password, 10), role, schoolId: school._id
  });
  student[field] = user._id;
  await student.save();

  const token = jwt.sign(
    { id: user._id, role: user.role, schoolId: school._id },
    process.env.JWT_SECRET,
    { expiresIn: '1d' }
  );
  res.status(201).json({ token, role: user.role, name: user.name });
});

module.exports = router;