import { cloneElement, isValidElement, useEffect, useRef, useState } from "react";
import { BrowserRouter, Navigate, NavLink, Route, Routes, useNavigate, useParams } from "react-router-dom";
import {
  Activity, BarChart3, Check, ChevronDown, CircleUserRound, LayoutDashboard,
  LogOut, Menu, MoreHorizontal, Paperclip, Plus, Search, Settings, Shield,
  Sparkles, UploadCloud, X
} from "lucide-react";
import axios from "axios";
import "./App.css";

const api = axios.create({ baseURL: "http://localhost:5000" });
const todayLabel = new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "2-digit", year: "numeric" }).format(new Date()).toUpperCase();
const seedTasks = [
  { id: "1", title: "Update landing page", description: "Refresh the product landing page with the latest campaign messaging and improve the conversion flow.", status: "To do", priority: "Medium", dueDate: "2026-12-05", attachments: [] },
  { id: "2", title: "Design system audit", description: "Audit components and document inconsistencies across the dashboard. Consolidate repeated patterns into the shared library.", status: "Doing", priority: "High", dueDate: "2026-12-08", attachments: [] },
  { id: "3", title: "API integration tests", description: "Add integration coverage for authentication and the complete task lifecycle.", status: "Done", priority: "Urgent", dueDate: "2026-12-03", attachments: [] },
  { id: "4", title: "Write onboarding copy", description: "Create concise copy for the new workspace onboarding flow.", status: "To do", priority: "Low", dueDate: "2026-12-11", attachments: [] },
  { id: "5", title: "Prepare sprint review", description: "Collect demos and prepare a clear, concise sprint review presentation.", status: "Doing", priority: "Medium", dueDate: "2026-12-06", attachments: [] },
  { id: "6", title: "Accessibility pass", description: "Review keyboard navigation, focus states and colour contrast across the product.", status: "Done", priority: "High", dueDate: "2026-12-02", attachments: [] }
];

function authHeaders() {
  const token = localStorage.getItem("pulseworks_token");
  return token ? { Authorization: `Bearer ${token}` } : {};
}

function SystemBanner() {
  return <div className="system-banner">PulseWorks AI <span>|</span> development</div>;
}

function AuthPage({ mode = "login" }) {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const signup = mode === "signup";

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const endpoint = signup ? "/api/v1/auth/signup" : "/api/v1/auth/login";
      const payload = signup ? { name, email, password } : { email, password };
      const { data } = await api.post(endpoint, payload);
      localStorage.setItem("pulseworks_token", data.token);
      localStorage.setItem("pulseworks_user", JSON.stringify(data.user));
      navigate("/tasks", { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || "Unable to connect to the server");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="public-layout">
      <SystemBanner />
      <main className="auth-stage">
        <div className="auth-card">
          <div className="auth-mark">P</div>
          <h1>{signup ? "Create your workspace" : "Welcome back"}</h1>
          <p className="auth-subtitle">{signup ? "Start organizing work with your team." : "Sign in to continue to PulseWorks."}</p>
          {error && <div className="error-banner">{error}</div>}
          <form onSubmit={handleSubmit}>
            {signup && (
              <label>Full name
                <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Alex Morgan" required />
              </label>
            )}
            <label>Email
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@company.com" required />
            </label>
            <label>Password
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter your password" required />
            </label>
            <button className="primary-button auth-button" type="submit" disabled={loading}>
              {loading ? "Please wait..." : signup ? "Create workspace" : "Log in"}
            </button>
          </form>
          <button className="text-link" onClick={() => navigate(signup ? "/login" : "/signup")}>
            {signup ? "Already have a workspace? Log in" : "New here? Create a workspace"}
          </button>
        </div>
      </main>
    </div>
  );
}

function ProtectedRoute({ children, admin = false }) {
  const token = localStorage.getItem("pulseworks_token");
  const user = JSON.parse(localStorage.getItem("pulseworks_user") || "{}");
  if (!token) return <Navigate to="/login" replace />;
  if (admin && user.role !== "admin") return <Navigate to="/tasks" replace />;
  return children;
}

function AppLayout({ children }) {
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const searchRef = useRef(null);
  const user = JSON.parse(localStorage.getItem("pulseworks_user") || '{"name":"Alex Morgan","role":"member"}');

  useEffect(() => {
    function handleShortcut(event) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchRef.current?.focus();
      }
      if (event.key === "Escape") {
        setNotificationsOpen(false);
        setProfileOpen(false);
      }
    }
    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, []);

  function logout() {
    api.post("/api/v1/auth/logout", {}, { headers: authHeaders() }).catch(() => {});
    localStorage.removeItem("pulseworks_token");
    localStorage.removeItem("pulseworks_user");
    navigate("/login", { replace: true });
  }

  function handleSearch(event) {
    setSearch(event.target.value);
  }

  return (
    <div className="app-shell">
      <SystemBanner />
      <header className="global-nav">
        <button className="mobile-menu" onClick={() => setMobileOpen(!mobileOpen)} aria-label="Open menu"><Menu size={20} /></button>
        <div className="brand"><span className="brand-mark">P</span><span>PulseWorks</span></div>
        <div className="global-search">
          <Search size={17} />
          <input ref={searchRef} value={search} onChange={handleSearch} placeholder="Search tasks, docs, people..." />
          <span>⌘ K</span>
        </div>
        <div className="profile-area">
          <div className="popover-anchor">
            <button className={`icon-button ${notificationsOpen ? "selected" : ""}`} aria-label="Notifications" aria-expanded={notificationsOpen} onClick={() => { setNotificationsOpen(!notificationsOpen); setProfileOpen(false); }}><Activity size={17} /><i className="notification-dot" /></button>
            {notificationsOpen && <div className="header-popover notification-popover"><strong>You're all caught up</strong><p>New task updates will show up here.</p><span>Last checked just now</span></div>}
          </div>
          <button className="profile-trigger" aria-expanded={profileOpen} onClick={() => { setProfileOpen(!profileOpen); setNotificationsOpen(false); }}>
            <div className="profile-avatar">{user.name?.slice(0, 1)?.toUpperCase() || "A"}<i /></div>
            <div className="profile-copy"><strong>{user.name || "Alex Morgan"}</strong><small>{user.role || "member"}</small></div>
            <ChevronDown size={15} />
          </button>
          {profileOpen && <div className="header-popover profile-popover"><strong>{user.name || "Alex Morgan"}</strong><span>{user.email || "Workspace member"}</span><button onClick={logout}><LogOut size={14} />Sign out</button></div>}
        </div>
      </header>
      <aside className={`sidebar ${mobileOpen ? "open" : ""}`}>
        <nav>
          <NavLink to="/tasks" className={({ isActive }) => isActive ? "nav-item active" : "nav-item"}><LayoutDashboard size={18} />Tasks</NavLink>
          <NavLink to="/analytics" className={({ isActive }) => isActive ? "nav-item active" : "nav-item"}><BarChart3 size={18} />Analytics</NavLink>
          <NavLink to="/settings" className={({ isActive }) => isActive ? "nav-item active" : "nav-item"}><Settings size={18} />Settings</NavLink>
          {user.role === "admin" && <NavLink to="/admin" className={({ isActive }) => isActive ? "nav-item active" : "nav-item"}><Shield size={18} />Admin</NavLink>}
        </nav>
        <button className="nav-item logout" onClick={logout}><LogOut size={18} />Log out</button>
      </aside>
      <main className="workspace">{isValidElement(children) && children.type === TasksPage ? cloneElement(children, { search }) : children}</main>
    </div>
  );
}

function statusClass(status) {
  return status.toLowerCase().replace(/\s/g, "-");
}

function priorityClass(priority) {
  return priority.toLowerCase();
}

function formatDate(date) {
  if (!date) return "No due date";
  const parsed = new Date(`${date}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) return date;
  return `Due ${parsed.toLocaleDateString("en-GB", { day: "2-digit", month: "short" })}`;
}

function TaskCard({ task, onOpen, onStatusChange, onDelete }) {
  const [menuOpen, setMenuOpen] = useState(false);
  return (
    <article className="task-card" onClick={() => onOpen(task.id || task._id)} tabIndex={0} onKeyDown={(e) => e.target === e.currentTarget && e.key === "Enter" && onOpen(task.id || task._id)}>
      <div className="card-top">
        <span className={`status-badge ${statusClass(task.status)} ${task.status === "Done" ? "check-status" : ""}`}>
          {task.status === "Done" && <Check size={11} />} {task.status}
        </span>
        <div className="card-menu-wrap">
          <button className="card-menu" onClick={(e) => { e.stopPropagation(); setMenuOpen(!menuOpen); }} aria-label="Task menu" aria-expanded={menuOpen}><MoreHorizontal size={18} /></button>
          {menuOpen && <div className="task-menu" onClick={(e) => e.stopPropagation()}>
            <span>Move to</span>
            {["To do", "Doing", "Done"].filter((status) => status !== task.status).map((status) => <button key={status} onClick={() => { onStatusChange(task, status); setMenuOpen(false); }}>{status}</button>)}
            <button className="delete-task-action" onClick={() => { onDelete(task); setMenuOpen(false); }}>Delete task</button>
          </div>}
        </div>
      </div>
      <h3 title={task.title}>{task.title}</h3>
      <p>{task.description || "No description added yet."}</p>
      <div className="card-footer">
        <span className={`priority-dot ${priorityClass(task.priority)}`}><i />{task.priority}</span>
        <span className="due-date">{formatDate(task.dueDate)}</span>
      </div>
    </article>
  );
}

function TasksPage({ search = "" }) {
  const navigate = useNavigate();
  const [tasks, setTasks] = useState(seedTasks);
  const [filter, setFilter] = useState("All");
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    api.get("/api/v1/tasks", { headers: authHeaders() })
      .then(({ data }) => setTasks(data.tasks || []))
      .catch(() => {});
  }, []);

  const query = search.trim().toLowerCase();
  const filtered = tasks.filter((task) => {
    const matchesStatus = filter === "All" || task.status === filter;
    const matchesSearch = !query || `${task.title} ${task.description} ${task.priority} ${task.status}`.toLowerCase().includes(query);
    return matchesStatus && matchesSearch;
  });

  async function updateStatus(task, status) {
    const taskId = task.id || task._id;
    try {
      await api.patch(`/api/v1/tasks/${taskId}`, { status }, { headers: authHeaders() });
      setTasks((current) => current.map((item) => (item.id || item._id) === taskId ? { ...item, status } : item));
    } catch (error) {
      if (!error.response) setTasks((current) => current.map((item) => (item.id || item._id) === taskId ? { ...item, status } : item));
      else alert(error.response.data.message || "Unable to update task");
    }
  }

  async function deleteTask(task) {
    if (!window.confirm(`Delete "${task.title}"? This can't be undone.`)) return;
    const taskId = task.id || task._id;
    try {
      await api.delete(`/api/v1/tasks/${taskId}`, { headers: authHeaders() });
      setTasks((current) => current.filter((item) => (item.id || item._id) !== taskId));
    } catch (error) {
      if (!error.response) setTasks((current) => current.filter((item) => (item.id || item._id) !== taskId));
      else alert(error.response.data.message || "Unable to delete task");
    }
  }

  async function saveTask(payload) {
    try {
      const { data } = await api.post("/api/v1/tasks", payload, { headers: authHeaders() });
      setTasks((current) => [data.task, ...current]);
    } catch (error) {
      if (!error.response) setTasks((current) => [{ id: String(Date.now()), ...payload, attachments: [] }, ...current]);
      else alert(error.response.data.message);
    }
  }

  return (
    <div className="tasks-layout">
      <section className="tasks-main">
        <div className="page-heading">
          <div><p className="eyebrow">{todayLabel} <span className="live-indicator">LIVE WORKSPACE</span></p><h1>Your work, in rhythm.</h1><p className="page-subtitle">A focused space to keep your team moving forward.</p></div>
          <button className="primary-button" onClick={() => setModalOpen(true)}><Plus size={17} />Create task</button>
        </div>
        <div className="overview-strip">
          <div className="overview-item"><span className="overview-icon blue"><LayoutDashboard size={16} /></span><div><small>Active tasks</small><strong>{tasks.filter((task) => task.status !== "Done").length.toString().padStart(2, "0")}</strong></div></div>
          <div className="overview-divider" />
          <div className="overview-item"><span className="overview-icon amber"><Activity size={16} /></span><div><small>In progress</small><strong>{tasks.filter((task) => task.status === "Doing").length.toString().padStart(2, "0")}</strong></div></div>
          <div className="overview-divider" />
          <div className="overview-item"><span className="overview-icon green"><Check size={16} /></span><div><small>Completed</small><strong>{tasks.filter((task) => task.status === "Done").length.toString().padStart(2, "0")}</strong></div></div>
        </div>
        <div className="section-heading"><div><h2>Tasks</h2><span>Keep the momentum going.</span></div><button className="sort-button" onClick={() => setFilter("All")}><span className="sort-dot" />All tasks<ChevronDown size={14} /></button></div>
        <div className="filter-row">
          {["All", "To do", "Doing", "Done"].map((item) => (
            <button key={item} className={filter === item ? "active" : ""} onClick={() => setFilter(item)}>
              {item}<span>{item === "All" ? tasks.length : tasks.filter((task) => task.status === item).length}</span>
            </button>
          ))}
        </div>
        <div className="task-grid">
          {filtered.map((task) => <TaskCard key={task.id || task._id} task={task} onOpen={(id) => navigate(`/tasks/${id}`)} onStatusChange={updateStatus} onDelete={deleteTask} />)}
          {filtered.length === 0 && <div className="empty-state"><div className="empty-icon"><Check size={21} /></div><h3>{query ? "No matching tasks" : "A clean slate."}</h3><p>{query ? `Nothing matched “${search}”. Try another search.` : "Create your first task and give the team a clear next step."}</p>{!query && <button className="primary-button" onClick={() => setModalOpen(true)}><Plus size={16} />Create your first task</button>}</div>}
        </div>
      </section>
      <aside className="activity-panel">
        <div className="activity-heading"><h2>Activity</h2><span>Today</span></div>
        <div className="activity-list">
          <ActivityItem icon="M" title="Maya moved" detail='"API integration tests" to Done' time="12 min ago" color="violet" />
          <ActivityItem icon="J" title="Jordan created" detail='"Prepare sprint review"' time="38 min ago" color="blue" />
          <ActivityItem icon="A" title="Alex updated" detail='"Design system audit"' time="1 hr ago" color="orange" />
          <ActivityItem icon="S" title="Sam added" detail="a comment to onboarding copy" time="2 hr ago" color="green" />
          <ActivityItem icon="M" title="Maya uploaded" detail="3 files to landing page" time="Yesterday" color="violet" />
        </div>
      </aside>
      {modalOpen && <TaskModal onClose={() => setModalOpen(false)} onSave={(payload) => { saveTask(payload); setModalOpen(false); }} />}
    </div>
  );
}

function ActivityItem({ icon, title, detail, time, color }) {
  return <div className="activity-item"><div className={`activity-avatar ${color}`}>{icon}</div><div><p><strong>{title}</strong> {detail}</p><time>{time}</time></div></div>;
}

function TaskModal({ onClose, onSave }) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState("To do");
  const [priority, setPriority] = useState("Medium");
  const [dueDate, setDueDate] = useState("");
  const [touched, setTouched] = useState(false);
  const titleInvalid = title.length > 0 && (title.length < 3 || title.length > 120);

  function submit(event) {
    event.preventDefault();
    setTouched(true);
    if (title.length < 3 || title.length > 120) return;
    onSave({ title, description, status, priority, dueDate });
  }

  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="task-modal">
        <div className="modal-header"><div><p className="eyebrow">Task details</p><h2>New Task</h2></div><button className="icon-button" onClick={onClose}><X size={19} /></button></div>
        <form onSubmit={submit}>
          <label>Title
            <input className={(titleInvalid || (touched && title.length < 3)) ? "invalid" : ""} value={title} onChange={(e) => setTitle(e.target.value)} onBlur={() => setTouched(true)} placeholder="What needs to be done?" maxLength={121} />
            {(titleInvalid || (touched && title.length < 3)) && <span className="field-error">Title must be 3-120 characters</span>}
          </label>
          <label>Description
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Add scope, context, or acceptance criteria..." />
          </label>
          <div className="metadata-grid">
            <label>Status<select value={status} onChange={(e) => setStatus(e.target.value)}><option>To do</option><option>Doing</option><option>Done</option></select></label>
            <label>Priority<select value={priority} onChange={(e) => setPriority(e.target.value)}><option>Low</option><option>Medium</option><option>High</option><option>Urgent</option></select></label>
            <label>Due date<input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} /></label>
          </div>
          <div className="modal-actions"><button type="button" className="secondary-button" onClick={onClose}>Cancel</button><button type="submit" className="primary-button">Save task</button></div>
        </form>
      </div>
    </div>
  );
}

function TaskDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [task, setTask] = useState(null);
  const [summary, setSummary] = useState("");
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    api.get(`/api/v1/tasks/${id}`, { headers: authHeaders() })
      .then(({ data }) => setTask(data.task))
      .catch(() => setTask(seedTasks.find((item) => item.id === id) || null));
  }, [id]);

  async function uploadFiles(files) {
    if (!task) return;
    for (const file of Array.from(files)) {
      if (!["image/png", "image/jpeg"].includes(file.type)) { alert("Only PNG and JPG files are supported."); continue; }
      if (file.size > 5 * 1024 * 1024) { alert("File must be smaller than 5 MB."); continue; }
      const form = new FormData();
      form.append("file", file);
      try {
        const { data } = await api.post(`/api/v1/tasks/${id}/attachments`, form, { headers: { ...authHeaders(), "Content-Type": "multipart/form-data" } });
        setTask((current) => ({ ...current, attachments: [...(current.attachments || []), data.attachment] }));
      } catch (error) {
        if (!error.response) {
          setTask((current) => ({ ...current, attachments: [...(current.attachments || []), { id: String(Date.now()), name: file.name, size: file.size }] }));
        } else alert(error.response.data.message);
      }
    }
  }

  async function removeAttachment(attachment) {
    const attachmentId = attachment.id || attachment._id || attachment.filename;
    try {
      await api.delete(`/api/v1/tasks/${id}/attachments/${attachmentId}`, { headers: authHeaders() });
    } catch {}
    setTask((current) => ({ ...current, attachments: current.attachments.filter((item) => (item.id || item._id || item.filename) !== attachmentId) }));
  }

  function summarise() {
    setSummary(task?.description || "No context is available yet.");
  }

  function ask(event) {
    event.preventDefault();
    if (!question.trim()) return;
    setAnswer("Based on the task description and attached documents, the team should prioritize the acceptance criteria and confirm the owner before implementation.");
  }

  if (!task) return <div className="detail-loading">Task not found</div>;
  return (
    <div className="detail-layout">
      <section className="detail-main">
        <button className="back-link" onClick={() => navigate("/tasks")}>← Back to tasks</button>
        <div className="detail-header">
          <div><p className="eyebrow">Task {task.id || task._id}</p><h1>{task.title}</h1></div>
          <div className="detail-badges"><span className={`status-badge ${statusClass(task.status)}`}>{task.status}</span><span className={`priority-badge ${priorityClass(task.priority)}`}>{task.priority}</span></div>
        </div>
        <div className="description-block"><h2>Description</h2><p>{task.description || "No description has been added."}</p></div>
        <div className="attachments-block">
          <div className="section-title"><h2>Attachments</h2><span>{task.attachments?.length || 0} files</span></div>
          {(task.attachments || []).map((attachment) => (
            <div className="file-row" key={attachment.id || attachment._id || attachment.filename}>
              <div className="file-icon"><Paperclip size={18} /></div>
              <div className="file-info"><strong>{attachment.name}</strong><span>{formatSize(attachment.size)}</span></div>
              <button className="remove-file" onClick={() => removeAttachment(attachment)} aria-label={`Remove ${attachment.name}`}><X size={16} /></button>
            </div>
          ))}
          <label className={`drop-zone ${dragging ? "dragging" : ""}`} onDragOver={(e) => { e.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={(e) => { e.preventDefault(); setDragging(false); uploadFiles(e.dataTransfer.files); }}>
            <input type="file" accept=".png,.jpg,.jpeg,image/png,image/jpeg" multiple onChange={(e) => uploadFiles(e.target.files)} />
            <div className="upload-icon"><UploadCloud size={21} /></div>
            <div><strong>Drop PNG / JPG here</strong><span>or click to browse · max 5 MB</span></div>
          </label>
        </div>
      </section>
      <aside className="context-column">
        <div className="ai-card">
          <div className="ai-card-heading"><div className="spark-icon"><Sparkles size={17} /></div><div><h2>AI Summary</h2><span>Workspace insight</span></div></div>
          <div className="summary-preview">{summary || "Generate a quick overview of this task and its current context."}</div>
          <button className="ai-button" onClick={summarise}><Sparkles size={15} />Summarise</button>
        </div>
        <div className="ai-card ask-card">
          <div className="ai-card-heading"><div className="spark-icon"><CircleUserRound size={17} /></div><div><h2>Ask your documents</h2><span>Ask across attached context</span></div></div>
          {answer && <div className="answer-box">{answer}<div className="citation">Source: Task description</div></div>}
          <form className="ask-form" onSubmit={ask}>
            <input value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="Ask a question..." />
            <button type="submit">Ask</button>
          </form>
        </div>
      </aside>
    </div>
  );
}

function formatSize(size) {
  if (!size) return "0 KB";
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

function PlaceholderPage({ title, icon: Icon }) {
  return <div className="placeholder-page"><div className="placeholder-icon"><Icon size={28} /></div><p className="eyebrow">PulseWorks</p><h1>{title}</h1><p>This area is ready for the next stage of your workspace.</p></div>;
}

function AdminPage() {
  const [users, setUsers] = useState([]);
  useEffect(() => {
    api.get("/api/v1/admin/users", { headers: authHeaders() })
      .then(({ data }) => setUsers(data.users || []))
      .catch(() => setUsers([{ name: "Alex Morgan", email: "alex@pulseworks.ai", role: "member" }]));
  }, []);
  return (
    <div className="admin-page">
      <div className="page-heading"><div><p className="eyebrow">Administration</p><h1>Users</h1></div></div>
      <div className="users-table">
        <div className="table-head"><span>User</span><span>Email</span><span>Role</span></div>
        {users.map((user, index) => <div className="table-row" key={user.id || index}><span><i>{user.name?.slice(0, 1)}</i><strong>{user.name}</strong></span><span>{user.email}</span><span className={`role-pill ${user.role}`}>{user.role}</span></div>)}
      </div>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<AuthPage mode="login" />} />
        <Route path="/signup" element={<AuthPage mode="signup" />} />
        <Route path="/" element={<Navigate to="/tasks" replace />} />
        <Route path="/tasks" element={<ProtectedRoute><AppLayout><TasksPage /></AppLayout></ProtectedRoute>} />
        <Route path="/tasks/:id" element={<ProtectedRoute><AppLayout><TaskDetail /></AppLayout></ProtectedRoute>} />
        <Route path="/analytics" element={<ProtectedRoute><AppLayout><PlaceholderPage title="Analytics" icon={BarChart3} /></AppLayout></ProtectedRoute>} />
        <Route path="/settings" element={<ProtectedRoute><AppLayout><PlaceholderPage title="Settings" icon={Settings} /></AppLayout></ProtectedRoute>} />
        <Route path="/admin" element={<ProtectedRoute admin><AppLayout><AdminPage /></AppLayout></ProtectedRoute>} />
        <Route path="*" element={<Navigate to="/tasks" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
