import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const AdminUserSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true },
  passwordHash: { type: String, required: true },
});

AdminUserSchema.methods.checkPassword = function (plainPassword) {
  return bcrypt.compare(plainPassword, this.passwordHash);
};

AdminUserSchema.statics.hashPassword = function (plainPassword) {
  return bcrypt.hash(plainPassword, 10);
};

// Ensures at least one admin user exists on startup, seeded from env vars
// (or sensible defaults) — see README.md "MongoDB setup" for changing it.
AdminUserSchema.statics.ensureSeedAdmin = async function () {
  const count = await this.countDocuments();
  if (count > 0) return;

  const username = process.env.ADMIN_SEED_USERNAME || 'admin';
  const password = process.env.ADMIN_SEED_PASSWORD || 'changeme123';
  const passwordHash = await this.hashPassword(password);
  await this.create({ username, passwordHash });
  console.log(
    `Seeded initial admin user "${username}" — change this password via the database or by setting ADMIN_SEED_USERNAME/ADMIN_SEED_PASSWORD before first run.`
  );
};

export default mongoose.model('AdminUser', AdminUserSchema);
