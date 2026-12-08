import mongoose from "mongoose";

/**
 * @file ApplicationSettings.js
 * @description Stores application-wide configuration persisted in MongoDB.
 * This model contains backend operational settings only and does not
 * duplicate blockchain state.
 */

const applicationSettingsSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      maxlength: 100
    },

    value: {
      type: mongoose.Schema.Types.Mixed,
      required: true
    },

    description: {
      type: String,
      default: "",
      maxlength: 500
    },

    category: {
      type: String,
      enum: [
        "GENERAL",
        "SECURITY",
        "BLOCKCHAIN",
        "AI",
        "PQC",
        "SYSTEM"
      ],
      default: "GENERAL"
    },

    editable: {
      type: Boolean,
      default: true
    }
  },
  {
    timestamps: true,
    versionKey: false
  }
);

applicationSettingsSchema.index({
  category: 1
});

applicationSettingsSchema.index({
  key: 1
});

export default mongoose.model(
  "ApplicationSettings",
  applicationSettingsSchema
);