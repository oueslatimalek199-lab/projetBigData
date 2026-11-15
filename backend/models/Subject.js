const mongoose = require('mongoose');
module.exports = mongoose.model('Subject', new mongoose.Schema({
  schoolId: { type: mongoose.Schema.Types.ObjectId, ref: 'School', required: true },
  name: String
}));