import mongoose from "mongoose";
import bcrypt from "bcrypt";
import validator from "validator";

/**
 * @file User.js
 * @description User model for application authentication.
 * Blockchain wallet state is maintained on-chain.
 */

const userSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 100
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      validate: {
        validator: validator.isEmail,
        message: "Invalid email address."
      }
    },

    password: {
      type: String,
      required: true,
      minlength: 8,
      select: false
    },

    walletAddress: {
      type: String,
      required: false,
      trim: true,
      lowercase: true,
      validate: {
        validator(value) {

          if (
            value === null ||
            value === undefined
          ) {
            return true;
          }

          return /^0x[a-fA-F0-9]{40}$/.test(
            value
          );
        },

        message:
          "Invalid Ethereum wallet address."
      }
    },

    role: {
      type: String,
      enum: ["USER", "ADMIN"],
      default: "USER"
    },

    isActive: {
      type: Boolean,
      default: true
    },

    lastLogin: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true,
    versionKey: false
  }
);

/**
 * Hash password before saving.
 */
userSchema.pre("save", async function (next) {
  if (!this.isModified("password")) {
    return next();
  }

  this.password = await bcrypt.hash(this.password, 12);

  next();
});

/**
 * Compare plain password with stored hash.
 *
 * @param {string} candidatePassword
 * @returns {Promise<boolean>}
 */
userSchema.methods.comparePassword = async function (
  candidatePassword
) {
  return bcrypt.compare(
    candidatePassword,
    this.password
  );
};
userSchema.index(
  {
    walletAddress: 1
  },
  {
    unique: true,

    partialFilterExpression: {
      walletAddress: {
        $type: "string"
      }
    }
  }
);

/**
 * Remove sensitive fields from JSON.
 */
userSchema.methods.toJSON = function () {
  const user = this.toObject();

  delete user.password;

  return user;
};

export default mongoose.model(
  "User",
  userSchema
);