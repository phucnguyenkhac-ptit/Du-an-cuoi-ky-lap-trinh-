const mongoose = require("mongoose");
const { TABLE_IDS } = require("../reservations/policy.cjs");

const tableSchema = new mongoose.Schema({
  _id: { type: String, enum: TABLE_IDS, required: true },
  capacity: { type: Number, enum: [4, 6, 8], required: true, immutable: true },
  active: { type: Boolean, default: true, required: true }
}, { collection: "tables", timestamps: true, versionKey: false });

module.exports = mongoose.model("RestaurantTable", tableSchema);
