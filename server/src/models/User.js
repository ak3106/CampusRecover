import mongoose from 'mongoose';
import { ROLES } from '../constants.js';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    enrollmentNumber: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
      uppercase: true,
      index: true,
      required() { return this.role === ROLES.STUDENT; },
    },
    email: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
      lowercase: true,
      index: true,
      required() { return this.role !== ROLES.STUDENT; },
    },
    password: { type: String, required: true, minlength: 8, select: false },
    role: { type: String, enum: Object.values(ROLES), default: ROLES.STUDENT, required: true, index: true },
    department: { type: String, trim: true, maxlength: 120 },
    course: { type: String, trim: true, maxlength: 120 },
    semester: { type: Number, min: 1, max: 20 },
    isVerified: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true, strict: true },
);

userSchema.methods.toSafeObject = function toSafeObject() {
  const value = this.toObject();
  delete value.password;
  return value;
};

export default mongoose.models.User || mongoose.model('User', userSchema);
