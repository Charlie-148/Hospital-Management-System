import mongoose from "mongoose";

const patientSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      index: true,
    },

    firstName: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 50,
    },

    lastName: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 50,
    },

    dateOfBirth: {
      type: Date,
      required: true,
    },

    gender: {
      type: String,
      enum: ["MALE", "FEMALE", "OTHER", "PREFER_NOT_TO_SAY"],
      required: true,
    },

    bloodGroup: {
      type: String,
      enum: [
        "Don't Know",
        "Unknown",
        "UNKNOWN",
        "DONT_KNOW",
        "A+",
        "A-",
        "B+",
        "B-",
        "AB+",
        "AB-",
        "O+",
        "O-",
      ],
      default: "Don't Know",
    },

    phone: {
      type: String,
      required: true,
      trim: true,
    },

    address: {
      line1: {
        type: String,
        required: true,
        trim: true,
      },
      line2: {
        type: String,
        trim: true,
      },
      city: {
        type: String,
        required: true,
        trim: true,
      },
      state: {
        type: String,
        required: true,
        trim: true,
      },
      postalCode: {
        type: String,
        required: true,
        trim: true,
      },
      country: {
        type: String,
        required: true,
        trim: true,
      },
    },

    emergencyContact: {
      name: {
        type: String,
        required: true,
        trim: true,
      },
      relationship: {
        type: String,
        required: true,
        trim: true,
      },
      phone: {
        type: String,
        required: true,
        trim: true,
      },
    },

    medicalHistory: [
      {
        condition: {
          type: String,
          required: true,
          trim: true,
        },
        diagnosisDate: {
          type: Date,
        },
        notes: {
          type: String,
          trim: true,
        },
      },
    ],

    allergies: [
      {
        substance: {
          type: String,
          required: true,
          trim: true,
        },
        reaction: {
          type: String,
          trim: true,
        },
        severity: {
          type: String,
          enum: ["MILD", "MODERATE", "SEVERE"],
          default: "MILD",
        },
      },
    ],

    currentMedications: [
      {
        medicationName: {
          type: String,
          required: true,
          trim: true,
        },
        dosage: {
          type: String,
          required: true,
          trim: true,
        },
        frequency: {
          type: String,
          required: true,
          trim: true,
        },
        prescribedBy: {
          type: String,
          trim: true,
        },
        startDate: {
          type: Date,
        },
        endDate: {
          type: Date,
        },
        notes: {
          type: String,
          trim: true,
        },
      },
    ],

    insurance: {
      providerName: {
        type: String,
        trim: true,
      },
      policyNumber: {
        type: String,
        trim: true,
      },
      memberId: {
        type: String,
        trim: true,
      },
      groupNumber: {
        type: String,
        trim: true,
      },
      planType: {
        type: String,
        trim: true,
      },
      coverageStartDate: {
        type: Date,
      },
      coverageEndDate: {
        type: Date,
      },
      status: {
        type: String,
        enum: ["ACTIVE", "INACTIVE", "EXPIRED"],
        default: "ACTIVE",
      },
    },

    profileStatus: {
      type: String,
      enum: ["PENDING", "ACTIVE", "ON_HOLD", "ARCHIVED"],
      default: "PENDING",
      index: true,
    },

    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },

    notes: {
      type: String,
      trim: true,
    },

    lastReviewedAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

patientSchema.index({ firstName: 1, lastName: 1 });
patientSchema.index({ phone: 1 });

const Patient = mongoose.model("Patient", patientSchema);

export default Patient;