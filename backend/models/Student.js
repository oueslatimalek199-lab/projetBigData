const mongoose = require('mongoose');
const id = (ref) => ({ type: mongoose.Schema.Types.ObjectId, ref });
module.exports = mongoose.model('Student', new mongoose.Schema({
  schoolId: { ...id('School'), required: true },
  classId: id('Class'),
  userId: id('User'),     // compte de l'élève
  parentId: id('User'),   // compte du parent
  firstName: String, lastName: String,
  enrollmentYear: Number,
  tuitionFee: Number,
  matricule: String
}));