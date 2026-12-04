require("dotenv").config();
const express = require("express");
const cors = require("cors");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const multer = require("multer");
const mongoose = require("mongoose");
const fs = require("fs");
const path = require("path");
const { User, Task } = require("./models");

const app = express();
const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || "pulseworks-development-secret";
const usingMongo = Boolean(process.env.MONGO_URI);

const allowedOrigins = [
  process.env.CLIENT_URL || "http://localhost:5173",
  "http://127.0.0.1:5173",
  "http://localhost:5173"
];

app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    callback(new Error("Origin not allowed"));
  },
  credentials: true
}));
app.use(express.json({ limit: "2mb" }));
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

fs.mkdirSync(path.join(__dirname, "uploads"), { recursive: true });

const memoryUsers = [];
const memoryTasks = [
  { id: "1", title: "Update landing page", description: "Refresh the product landing page with the latest campaign messaging.", status: "To do", priority: "Medium", dueDate: "2026-12-05", attachments: [], createdAt: new Date().toISOString() },
  { id: "2", title: "Design system audit", description: "Audit components and document inconsistencies across the dashboard.", status: "Doing", priority: "High", dueDate: "2026-12-08", attachments: [], createdAt: new Date().toISOString() },
  { id: "3", title: "API integration tests", description: "Add integration coverage for authentication and task lifecycle endpoints.", status: "Done", priority: "Urgent", dueDate: "2026-12-03", attachments: [], createdAt: new Date().toISOString() },
  { id: "4", title: "Write onboarding copy", description: "Create concise copy for the new workspace onboarding flow.", status: "To do", priority: "Low", dueDate: "2026-12-11", attachments: [], createdAt: new Date().toISOString() },
  { id: "5", title: "Prepare sprint review", description: "Collect demos and prepare a short sprint review presentation.", status: "Doing", priority: "Medium", dueDate: "2026-12-06", attachments: [], createdAt: new Date().toISOString() },
  { id: "6", title: "Accessibility pass", description: "Review keyboard navigation, focus states and colour contrast.", status: "Done", priority: "High", dueDate: "2026-12-02", attachments: [], createdAt: new Date().toISOString() }
];

const storage = multer.diskStorage({
  destination: path.join(__dirname, "uploads"),
  filename: (_req, file, cb) => cb(null, `${Date.now()}-${file.originalname.replace(/[^a-zA-Z0-9.-]/g, "_")}`)
});
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => ["image/png", "image/jpeg"].includes(file.mimetype)
    ? cb(null, true)
    : cb(new Error("Only PNG and JPG files are allowed"))
});

function publicUser(user) {
  return { id: user._id?.toString?.() || user.id, name: user.name, email: user.email, role: user.role };
}

function signToken(user) {
  return jwt.sign({ id: publicUser(user).id, role: user.role }, JWT_SECRET, { expiresIn: "7d" });
}

async function auth(req, res, next) {
  const token = req.headers.authorization?.replace(/^Bearer\s+/i, "");
  if (!token) return res.status(401).json({ message: "Authentication required" });
  try {
    req.auth = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ message: "Invalid or expired token" });
  }
}

function adminOnly(req, res, next) {
  if (req.auth.role !== "admin") return res.status(403).json({ message: "Forbidden" });
  next();
}

app.post("/api/v1/auth/signup", async (req, res) => {
  const { name, email, password } = req.body;
  if (!name?.trim() || !email?.match(/^[^\s@]+@[^\s@]+\.[^\s@]+$/) || !password || password.length < 6) {
    return res.status(400).json({ message: "Name, valid email and a 6-character password are required" });
  }
  try {
    let user;
    if (usingMongo) {
      if (await User.findOne({ email: email.toLowerCase() })) return res.status(400).json({ message: "Email already exists" });
      user = await User.create({ name: name.trim(), email: email.toLowerCase(), password: await bcrypt.hash(password, 12), role: "member" });
    } else {
      if (memoryUsers.some((item) => item.email === email.toLowerCase())) return res.status(400).json({ message: "Email already exists" });
      user = { id: String(Date.now()), name: name.trim(), email: email.toLowerCase(), password: await bcrypt.hash(password, 12), role: "member" };
      memoryUsers.push(user);
    }
    res.status(201).json({ token: signToken(user), user: publicUser(user) });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.post("/api/v1/auth/login", async (req, res) => {
  const { email, password } = req.body;
  try {
    const user = usingMongo ? await User.findOne({ email: email?.toLowerCase() }) : memoryUsers.find((item) => item.email === email?.toLowerCase());
    if (!user || !(await bcrypt.compare(password || "", user.password))) return res.status(401).json({ message: "Invalid email or password" });
    res.json({ token: signToken(user), user: publicUser(user) });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.post("/api/v1/auth/logout", auth, (_req, res) => res.json({ message: "Logged out" }));

app.get("/api/v1/auth/me", auth, async (req, res) => {
  if (usingMongo) {
    const user = await User.findById(req.auth.id);
    return user ? res.json({ user: publicUser(user) }) : res.status(404).json({ message: "User not found" });
  }
  const user = memoryUsers.find((item) => item.id === req.auth.id);
  res.status(user ? 200 : 404).json(user ? { user: publicUser(user) } : { message: "User not found" });
});

app.get("/api/v1/tasks", auth, async (req, res) => {
  const { status, priority } = req.query;
  if (usingMongo) {
    const query = {};
    if (status) query.status = status;
    if (priority) query.priority = priority;
    const tasks = await Task.find(query).sort({ createdAt: -1 });
    return res.json({ tasks });
  }
  const tasks = memoryTasks.filter((task) => (!status || task.status === status) && (!priority || task.priority === priority));
  res.json({ tasks });
});

app.post("/api/v1/tasks", auth, async (req, res) => {
  const { title, description = "", status = "To do", priority = "Medium", dueDate = "" } = req.body;
  if (!title || title.length < 3 || title.length > 120) return res.status(400).json({ message: "Title must be 3-120 characters" });
  if (usingMongo) {
    const task = await Task.create({ title, description, status, priority, dueDate, createdBy: req.auth.id });
    return res.status(201).json({ task });
  }
  const task = { id: String(Date.now()), title, description, status, priority, dueDate, attachments: [], createdAt: new Date().toISOString() };
  memoryTasks.unshift(task);
  res.status(201).json({ task });
});

app.get("/api/v1/tasks/:id", auth, async (req, res) => {
  if (usingMongo) {
    const task = await Task.findById(req.params.id);
    return task ? res.json({ task }) : res.status(404).json({ message: "Task not found" });
  }
  const task = memoryTasks.find((item) => item.id === req.params.id);
  res.status(task ? 200 : 404).json(task ? { task } : { message: "Task not found" });
});

app.patch("/api/v1/tasks/:id", auth, async (req, res) => {
  if (req.body.title && (req.body.title.length < 3 || req.body.title.length > 120)) return res.status(400).json({ message: "Title must be 3-120 characters" });
  if (usingMongo) {
    const task = await Task.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    return task ? res.json({ task }) : res.status(404).json({ message: "Task not found" });
  }
  const task = memoryTasks.find((item) => item.id === req.params.id);
  if (!task) return res.status(404).json({ message: "Task not found" });
  Object.assign(task, req.body);
  res.json({ task });
});

app.delete("/api/v1/tasks/:id", auth, async (req, res) => {
  if (usingMongo) {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ message: "Task not found" });
    task.attachments.forEach((item) => { if (item.filename) fs.rmSync(path.join(__dirname, "uploads", item.filename), { force: true }); });
    await Task.findByIdAndDelete(req.params.id);
  } else {
    const index = memoryTasks.findIndex((item) => item.id === req.params.id);
    if (index < 0) return res.status(404).json({ message: "Task not found" });
    memoryTasks.splice(index, 1);
  }
  res.json({ message: "Task deleted" });
});

app.post("/api/v1/tasks/:id/attachments", auth, (req, res) => {
  upload.single("file")(req, res, async (error) => {
    if (error) return res.status(400).json({ message: error.message });
    if (!req.file) return res.status(400).json({ message: "No file provided" });
    const attachment = { name: req.file.originalname, filename: req.file.filename, mimeType: req.file.mimetype, size: req.file.size, url: `/uploads/${req.file.filename}` };
    if (usingMongo) {
      const task = await Task.findById(req.params.id);
      if (!task) return res.status(404).json({ message: "Task not found" });
      task.attachments.push(attachment);
      await task.save();
    } else {
      const task = memoryTasks.find((item) => item.id === req.params.id);
      if (!task) return res.status(404).json({ message: "Task not found" });
      task.attachments.push(attachment);
    }
    res.status(201).json({ attachment });
  });
});

app.delete("/api/v1/tasks/:id/attachments/:attachmentId", auth, async (req, res) => {
  if (usingMongo) {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ message: "Task not found" });
    const item = task.attachments.id(req.params.attachmentId);
    if (!item) return res.status(404).json({ message: "Attachment not found" });
    fs.rmSync(path.join(__dirname, "uploads", item.filename), { force: true });
    task.attachments.pull(req.params.attachmentId);
    await task.save();
  } else {
    const task = memoryTasks.find((item) => item.id === req.params.id);
    if (!task) return res.status(404).json({ message: "Task not found" });
    const index = task.attachments.findIndex((item) => (item.id || item.filename) === req.params.attachmentId);
    if (index < 0) return res.status(404).json({ message: "Attachment not found" });
    fs.rmSync(path.join(__dirname, "uploads", task.attachments[index].filename), { force: true });
    task.attachments.splice(index, 1);
  }
  res.json({ message: "Attachment removed" });
});

app.get("/api/v1/admin/users", auth, adminOnly, async (_req, res) => {
  if (usingMongo) {
    const users = await User.find().select("-password").sort({ createdAt: -1 });
    return res.json({ users });
  }
  res.json({ users: memoryUsers.map(publicUser) });
});

app.use((error, _req, res, _next) => res.status(error.status || 500).json({ message: error.message || "Server error" }));

async function start() {
  if (usingMongo) {
    try {
      await mongoose.connect(process.env.MONGO_URI);
      console.log("MongoDB connected");
    } catch (error) {
      console.error("MongoDB connection failed:", error.message);
    }
  }
  app.listen(PORT, () => console.log(`PulseWorks API running at http://localhost:${PORT}`));
}

start();
