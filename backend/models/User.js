const mongoose = require('mongoose');

const ROLES = ['admin', 'directeur', 'enseignant', 'comptable', 'parent', 'eleve'];

module.exports = mongoose.model('User', new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role: { type: String, enum: ROLES, required: true },
  schoolId: { type: mongoose.Schema.Types.ObjectId, ref: 'School', required: true }
}, { timestamps: true }));