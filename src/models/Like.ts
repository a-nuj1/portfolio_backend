import { Schema, model } from "mongoose";

/**
 * One document per person who liked the portfolio. `visitorHash` is a SHA-256 of an anonymous,
 * browser-generated ID, so the unique index guarantees a person is counted once and the raw ID is never stored.
 * The like count is simply the number of documents.
 */
const likeSchema = new Schema(
  { visitorHash: { type: String, required: true, unique: true, minlength: 64, maxlength: 64 } },
  { timestamps: true },
);

export const Like = model("Like", likeSchema);
