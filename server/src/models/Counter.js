// Atomically assigns increasing appointment tokens for each doctor and clinic date.
const mongoose = require("mongoose");

const counterSchema = new mongoose.Schema(
  {
    _id: String,
    seq: { type: Number, default: 0 },
  },
  {
    toJSON: {
      transform(doc, ret) {
        ret.id = ret._id.toString();
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  },
);

counterSchema.statics.nextSequence = function nextSequence(key) {
  return this.findOneAndUpdate(
    { _id: key },
    { $inc: { seq: 1 } },
    { upsert: true, new: true },
  ).then((document) => document.seq);
};

module.exports = mongoose.model("Counter", counterSchema);
