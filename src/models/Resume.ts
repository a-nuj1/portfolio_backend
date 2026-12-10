import { Schema, model } from "mongoose";

/**
 * Holds the public resume link. Update the `url` field of the (single) document in MongoDB
 * to change what the website serves, with no redeploy.
 */
const resumeSchema = new Schema(
  {
    url: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
      validate: { validator: (v: string) => /^https:\/\//.test(v), message: "url must start with https://" },
    },
  },
  { timestamps: true },
);

export const Resume = model("Resume", resumeSchema);
