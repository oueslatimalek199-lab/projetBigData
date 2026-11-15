const mongoose = require('mongoose');
module.exports = mongoose.model('Class', new mongoose.Schema({
  schoolId: { type: mongoose.Schema.Types.ObjectId, ref: 'School', required: true },
  name: String, level: String, capacity: Number
}));