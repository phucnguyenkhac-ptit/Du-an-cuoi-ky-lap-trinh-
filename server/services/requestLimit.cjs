const mongoose = require("mongoose");
const { createHash } = require("node:crypto");

const rateSchema = new mongoose.Schema({
  _id: String,
  count: { type: Number, default: 0 },
  expiresAt: { type: Date, expires: 0 }
}, { collection: "auth_rate_limits", versionKey: false });
const AuthRateLimit = mongoose.model("AuthRateLimit", rateSchema);

async function allow(scope, value, limit, windowMs) {
  const bucket = Math.floor(Date.now() / windowMs);
  const hash = createHash("sha256").update(value).digest("hex");
  const id = `${scope}:${hash}:${bucket}`;
  let counter;
  try {
    counter = await AuthRateLimit.findOneAndUpdate({ _id: id }, {
      $inc: { count: 1 },
      $setOnInsert: { expiresAt: new Date((bucket + 1) * windowMs) }
    }, { upsert: true, new: true });
  } catch (error) {
    if (error.code !== 11000) throw error;
    counter = await AuthRateLimit.findOneAndUpdate({ _id: id }, { $inc: { count: 1 } }, { new: true });
  }
  return counter && counter.count <= limit;
}

module.exports = { AuthRateLimit, allow };
