const mongoose = require('mongoose');
const id = (ref) => ({ type: mongoose.Schema.Types.ObjectId, ref });
module.exports = mongoose.model('Payment', new mongoose.Schema({
  schoolId: { ...id('School'), required: true },
  studentId: id('Student'),
  amount: Number, date: Date
}));