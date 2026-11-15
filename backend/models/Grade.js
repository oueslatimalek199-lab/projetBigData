const mongoose = require('mongoose');
const id = (ref) => ({ type: mongoose.Schema.Types.ObjectId, ref });
module.exports = mongoose.model('Grade', new mongoose.Schema({
  schoolId: { ...id('School'), required: true },
  studentId: id('Student'), subjectId: id('Subject'),
  term: Number, value: Number   // trimestre 1 à 3, note sur 20
}));