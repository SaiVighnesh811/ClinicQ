// Records a doctor's report about a receptionist for administrator review.
const mongoose = require("mongoose");

const staffFlagSchema = new mongoose.Schema(
  {
    raisedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    targetUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    reason: {
      type: String,
      required: true,
      trim: true,
      minlength: 10,
      maxlength: 500,
    },
    status: {
      type: String,
      enum: ["pending", "resolved", "dismissed"],
      default: "pending",
    },
    resolvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    resolvedAt: Date,
    resolutionNote: {
      type: String,
      maxlength: 300,
    },
  },
  {
    timestamps: true,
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

// This unique partial index backs up the controller check against concurrent reports.
staffFlagSchema.index(
  { raisedBy: 1, targetUser: 1 },
  {
    unique: true,
    partialFilterExpression: { status: "pending" },
  },
);
staffFlagSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model("StaffFlag", staffFlagSchema);
