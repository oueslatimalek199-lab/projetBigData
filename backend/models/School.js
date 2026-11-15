const mongoose = require("mongoose");

module.exports = mongoose.model(
  "School",
  new mongoose.Schema(
    {
      name: { type: String, required: true },
      city: String,
      capacity: Number,
    },
    { timestamps: true },
  ),
);
