const mongoose = require('mongoose');
const id = (ref) => ({ type: mongoose.Schema.Types.ObjectId, ref });
module.exports = mongoose.model('Absence', new mongoose.Schema({
  schoolId: { ...id('School'), required: true },
  studentId: id('Student'),
  date: Date, justified: Boolean
}));