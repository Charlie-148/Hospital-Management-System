import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    firstName: {
      type: String,
      required: true,
      trim: true,
    },

    lastName: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    phone: {
      type: String,
      trim: true,
      sparse: true,
      index: true,
    },

    gender: {
      type: String,
      enum: ["MALE", "FEMALE", "OTHER", "PREFER_NOT_TO_SAY"],
      default: "OTHER",
    },

    dateOfBirth: {
      type: Date,
      default: null,
    },

    bloodGroup: {
      type: String,
      default: "Don't Know",
    },

    password: {
      type: String,
      required: true,
      minlength: 6,
    },

    role: {
      type: String,
      enum: [
        "ADMIN",
        "DOCTOR",
        "PATIENT",
        "RECEPTIONIST",
        "NURSE",
        "PHARMACIST",
        "LAB_TECHNICIAN",
        "STAFF",
      ],
      default: "PATIENT",
    },

    isVerified: {
      type: Boolean,
      default: false,
    },
    
     isActive: {
      type: Boolean,
      default: true,
    },
    failedLoginAttempts: {  
      type: Number,
      default: 0,
    },

lockUntil: {
  type: Date,
  default: null,
},

passwordHistory: [
  {
    type: String,
  },
],

    refreshToken: {
      type: String,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

const User = mongoose.model("User", userSchema);

export default User;
