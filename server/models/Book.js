import mongoose from "mongoose";
import { toJSON } from "./toJSON.js";

const bookSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 100,
    },
    owner: {
  type: mongoose.Schema.Types.ObjectId,
  ref: "User",
  required: true,
},
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Author",
      required: true,
    },
    year: {
      type: Number,
      required: true,
      min: 1000,
    max: new Date().getFullYear(),
      validate: {
        validator: Number.isInteger,
        message: "Year must be an integer",
      },
    },
    genre: {
      type: String,
      enum: ["fiction", "non-fiction", "science", "history", "fantasy", "other"],
      default: "other",
    },
    read: {
      type: Boolean,
      default: false,
    },
    rating: {
      type: Number,
      default: null,
      min: 1,
      max: 5,
      validate: {
        validator(value) {
          return value === null || (Number.isInteger(value) && this.read === true);
        },
        message: "Rating must be an integer and is only allowed for read books",
      },
    },
    tags: {
      type: [
        {
          type: String,
          required: true,
          trim: true,
          lowercase: true,
          minlength: 1,
          maxlength: 20,
        },
      ],
      validate: {
        validator(tags) {
          return Array.isArray(tags) && tags.length <= 5;
        },
        message: "A book can have at most 5 tags",
      },
    },
  },
  {
    timestamps: true,
    toJSON: { transform: toJSON },
  },
);

bookSchema.index(
{ owner: 1, title: 1, author: 1 },
  { unique: true, collation: { locale: "en", strength: 2 } },
);

export default mongoose.model("Book", bookSchema);