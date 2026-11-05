
import mongoose from "mongoose";

const adminBootstrapLockSchema = new mongoose.Schema({
  _id: {
    type: String,
    default: "first-admin",
    immutable: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

export default mongoose.model(
  "AdminBootstrapLock",
  adminBootstrapLockSchema
);
