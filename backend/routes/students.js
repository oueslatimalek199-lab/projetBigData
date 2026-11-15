const router = require('express').Router();
const { auth, allow } = require('../middleware/auth');
const Student = require('../models/Student');

// Toujours filtrer par req.user.schoolId
router.get('/', auth, allow('admin', 'directeur', 'enseignant'), async (req, res) => {
  res.json(await Student.find({ schoolId: req.user.schoolId }));
});

router.post('/', auth, allow('admin'), async (req, res) => {
  const student = await Student.create({ ...req.body, schoolId: req.user.schoolId });
  res.status(201).json(student);
});

module.exports = router;