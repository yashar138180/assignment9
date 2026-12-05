import bcrypt from "bcrypt";
import mongoose from "mongoose";
import User from "./models/User.js";

const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD;
const uri = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/readinglist";

if (!password) {
  console.error("ADMIN_PASSWORD is required");
  process.exit(1);
}

if (!email) {
  console.error("ADMIN_EMAIL is required");
  process.exit(1);
}

if ([...password].length < 8 || Buffer.byteLength(password, "utf8") > 72) {
  console.error("ADMIN_PASSWORD must be at least 8 characters and at most 72 bytes");
  process.exit(1);
}

try {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
  await User.init();

  const passwordHash = await bcrypt.hash(password, 12);
  await User.updateOne(
    { email },
    { $set: { email, passwordHash, role: "admin" } },
    { upsert: true, runValidators: true },
  );

  console.log("Administrator account is ready");
} catch (error) {
  console.error(`Could not seed administrator: ${error.name}`);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}