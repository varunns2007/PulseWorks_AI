const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true },
  role: { type: String, enum: ["member", "admin"], default: "member" }
}, { timestamps: true });

const attachmentSchema = new mongoose.Schema({
  name: String,
  filename: String,
  mimeType: String,
  size: Number,
  url: String
}, { timestamps: true });

const taskSchema = new mongoose.Schema({
  title: { type: String, required: true, minlength: 3, maxlength: 120, trim: true },
  description: { type: String, default: "" },
  status: { type: String, enum: ["To do", "Doing", "Done"], default: "To do" },
  priority: { type: String, enum: ["Low", "Medium", "High", "Urgent"], default: "Medium" },
  dueDate: { type: String, default: "" },
  attachments: [attachmentSchema],
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" }
}, { timestamps: true });

const User = mongoose.models.User || mongoose.model("User", userSchema);
const Task = mongoose.models.Task || mongoose.model("Task", taskSchema);

module.exports = { User, Task };
