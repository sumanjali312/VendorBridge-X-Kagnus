
import bcrypt from "bcryptjs";
import mongoose from "mongoose";

export const USER_ROLES = [
  "Procurement Officer",
  "Vendor",
  "Manager/Approver",
  "Admin"
];

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100
  },
  email: {
    type: String,
    required: true,
    lowercase: true,
    trim: true,
    unique: true,
    maxlength: 254
  },
  phone: {
    type: String,
    trim: true,
    default: ""
  },
  country: {
    type: String,
    trim: true,
    default: "India"
  },
  additionalInfo: {
    type: String,
    trim: true,
    default: ""
  },
  password: {
    type: String,
    required: true,
    select: false
  },
  role: {
    type: String,
    enum: USER_ROLES,
    default: "Vendor",
    required: true
  },
  disabled: {
    type: Boolean,
    default: false
  }
}, { timestamps: true });

userSchema.pre("save", async function () {
  if (this.isModified("password")) {
    this.password = await bcrypt.hash(this.password, 8);
  }
});

userSchema.methods.verifyPassword = function (candidate) {
  return bcrypt.compare(candidate, this.password);
};

export default mongoose.model("User", userSchema);
