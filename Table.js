const { Schema, model } = require('mongoose');
module.exports = model('Table', new Schema({
  code: { type: String, required: true, unique: true, trim: true },
  capacity: { type: Number, required: true, min: 1, validate: Number.isInteger },
  area: { type: String, default: '' },
  active: { type: Boolean, default: true },
}, { timestamps: true }));
