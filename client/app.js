const API = "http://localhost:8000";

// ── Auth helpers ──────────────────────────────────────────────────────────────
function getToken() { return localStorage.getItem("token"); }
function getUser()  { try { return JSON.parse(localStorage.getItem("user")); } catch { return null; } }

async function api(path, opts = {}) {
  const token = getToken();
  const res = await fetch(API + path, {
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    ...opts,
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
  if (!res.ok) { const e = await res.json().catch(() => ({})); throw new Error(e.detail || "Request failed"); }
  return res.json();
}

// ── Router ────────────────────────────────────────────────────────────────────
const { useState, useEffect, useRef, useCallback } = React;

function useRoute() {
  const [path, setPath] = useState(location.hash.slice(1) || "/");
  useEffect(() => {
    const handler = () => setPath(location.hash.slice(1) || "/");
    window.addEventListener("hashchange", handler);
    return () => window.removeEventListener("hashchange", handler);
  }, []);
  const navigate = (to) => { location.hash = to; };
  return { path, navigate };
}

// ── Components ────────────────────────────────────────────────────────────────
function Spinner() {
  return <div className="flex justify-center py-10"><div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"/></div>;
}

function Alert({ msg, type = "error" }) {
  if (!msg) return null;
  const cls = type === "error" ? "bg-red-50 text-red-700 border-red-200" : "bg-green-50 text-green-700 border-green-200";
  return <div className={`border rounded-lg px-4 py-3 text-sm mb-4 ${cls}`}>{msg}</div>;
}

function Badge({ status }) {
  const colors = { DRAFT: "bg-gray-100 text-gray-600", SUBMITTED: "bg-blue-100 text-blue-700", EVALUATED: "bg-green-100 text-green-700" };
  return <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${colors[status] || "bg-gray-100"}`}>{status}</span>;
}

function ScoreBadge({ score }) {
  if (score == null) return <span className="text-gray-400 text-sm">—</span>;
  const color = score >= 24 ? "text-green-600" : score >= 15 ? "text-yellow-600" : "text-red-500";
  return <span className={`font-bold ${color}`}>{score}</span>;
}

// ── Login Page ────────────────────────────────────────────────────────────────
function LoginPage({ onLogin, navigate }) {
  const [form, setForm] = useState({ email: "", password: "" });
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e) {
    e.preventDefault(); setErr(""); setLoading(true);
    try {
      const data = await api("/auth/login", { method: "POST", body: form });
      localStorage.setItem("token", data.access_token);
      localStorage.setItem("user", JSON.stringify(data.user));
      onLogin(data.user);
    } catch (e) { setErr(e.message); }
    finally { setLoading(false); }
  }

  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="bg-white rounded-2xl shadow-lg p-8 w-full max-w-sm">
        <h1 className="text-2xl font-bold text-indigo-700 mb-1">💡 Ideation Portal</h1>
        <p className="text-gray-500 text-sm mb-6">Sign in to continue</p>
        <Alert msg={err} />
        <form onSubmit={submit} className="space-y-4">
          <input className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
            placeholder="Email" type="email" value={form.email} onChange={e => setForm({...form, email: e.target.value})} required />
          <input className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
            placeholder="Password" type="password" value={form.password} onChange={e => setForm({...form, password: e.target.value})} required />
          <button className="w-full bg-indigo-600 text-white rounded-lg py-2 text-sm font-medium hover:bg-indigo-700 disabled:opacity-50"
            disabled={loading}>{loading ? "Signing in…" : "Sign In"}</button>
        </form>
        <p className="text-center text-sm text-gray-500 mt-4">
          No account? <a href="#/register" className="text-indigo-600 hover:underline">Register</a>
        </p>
      </div>
    </div>
  );
}

// ── Register Page ─────────────────────────────────────────────────────────────
function RegisterPage({ navigate }) {
  const [form, setForm] = useState({ name: "", email: "", password: "", role: "EMPLOYEE" });
  const [err, setErr] = useState(""); const [ok, setOk] = useState("");

  async function submit(e) {
    e.preventDefault(); setErr(""); setOk("");
    try {
      await api("/auth/register", { method: "POST", body: form });
      setOk("Registered! You can now sign in.");
    } catch (e) { setErr(e.message); }
  }

  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="bg-white rounded-2xl shadow-lg p-8 w-full max-w-sm">
        <h1 className="text-2xl font-bold text-indigo-700 mb-6">Create Account</h1>
        <Alert msg={err} /><Alert msg={ok} type="success" />
        <form onSubmit={submit} className="space-y-4">
          {["name","email","password"].map(f => (
            <input key={f} className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
              placeholder={f.charAt(0).toUpperCase()+f.slice(1)} type={f==="password"?"password":f==="email"?"email":"text"}
              value={form[f]} onChange={e => setForm({...form, [f]: e.target.value})} required />
          ))}
          <select className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
            value={form.role} onChange={e => setForm({...form, role: e.target.value})}>
            <option value="EMPLOYEE">Employee</option>
            <option value="PANEL">Panel Member</option>
            <option value="ADMIN">Admin</option>
          </select>
          <button className="w-full bg-indigo-600 text-white rounded-lg py-2 text-sm font-medium hover:bg-indigo-700">Register</button>
        </form>
        <p className="text-center text-sm text-gray-500 mt-4">
          Have an account? <a href="#/login" className="text-indigo-600 hover:underline">Sign in</a>
        </p>
      </div>
    </div>
  );
}

// ── Nav ───────────────────────────────────────────────────────────────────────
function Nav({ user, onLogout }) {
  const links = [
    { href: "#/ideas", label: "Ideas" },
    { href: "#/dashboard", label: "Dashboard" },
    { href: "#/analytics", label: "Analytics" },
    { href: "#/recognition", label: "🏆 Recognition" },
    ...(user?.role === "ADMIN" ? [{ href: "#/admin", label: "Admin" }] : []),
  ];
  return (
    <nav className="bg-indigo-700 text-white px-6 py-3 flex items-center justify-between shadow">
      <a href="#/ideas" className="font-bold text-lg">💡 Ideation Portal</a>
      <div className="flex items-center gap-4 text-sm">
        {links.map(l => <a key={l.href} href={l.href} className="hover:text-indigo-200">{l.label}</a>)}
        <span className="text-indigo-300">|</span>
        <span className="text-indigo-200">{user?.name}</span>
        <button onClick={onLogout} className="bg-indigo-800 hover:bg-indigo-900 px-3 py-1 rounded-lg text-xs">Logout</button>
      </div>
    </nav>
  );
}

// ── Ideas List ────────────────────────────────────────────────────────────────
function IdeasPage({ user, navigate }) {
  const [ideas, setIdeas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("ALL");

  useEffect(() => { api("/ideas").then(setIdeas).finally(() => setLoading(false)); }, []);

  const filtered = ideas.filter(i => {
    const matchSearch = i.title.toLowerCase().includes(search.toLowerCase()) ||
                        i.category.toLowerCase().includes(search.toLowerCase());
    const matchFilter = filter === "ALL" || i.status === filter;
    return matchSearch && matchFilter;
  });

  return (
    <div className="max-w-5xl mx-auto p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-gray-800">Ideas</h2>
        <a href="#/ideas/new" className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-indigo-700">+ New Idea</a>
      </div>
      <div className="flex gap-3 mb-4">
        <input className="border rounded-lg px-3 py-2 text-sm flex-1 focus:outline-none focus:ring-2 focus:ring-indigo-400"
          placeholder="Search ideas…" value={search} onChange={e => setSearch(e.target.value)} />
        <select className="border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
          value={filter} onChange={e => setFilter(e.target.value)}>
          <option value="ALL">All Status</option>
          <option value="DRAFT">Draft</option>
          <option value="SUBMITTED">Submitted</option>
          <option value="EVALUATED">Evaluated</option>
        </select>
      </div>
      {loading ? <Spinner /> : (
        <div className="space-y-3">
          {filtered.length === 0 && <p className="text-gray-400 text-center py-10">No ideas found.</p>}
          {filtered.map(idea => (
            <a key={idea.id} href={`#/ideas/${idea.id}`}
              className="block bg-white rounded-xl shadow-sm border hover:border-indigo-300 p-4 transition">
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-semibold text-gray-800">{idea.title}</span>
                    <Badge status={idea.status} />
                    {idea.recognition && <span className="text-xs bg-yellow-100 text-yellow-700 px-2 py-0.5 rounded-full">#{idea.recognition.rank} Winner</span>}
                  </div>
                  <p className="text-sm text-gray-500">{idea.category} · by {idea.author.name}</p>
                  {idea.tags && <p className="text-xs text-indigo-400 mt-1">{idea.tags}</p>}
                </div>
                <div className="text-right text-sm">
                  <div className="text-gray-400 text-xs mb-1">{idea.score_count} score{idea.score_count !== 1 ? "s" : ""}</div>
                  <ScoreBadge score={idea.avg_total} />
                </div>
              </div>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Idea Form ─────────────────────────────────────────────────────────────────
function IdeaFormPage({ user, navigate, ideaId }) {
  const isEdit = !!ideaId;
  const [form, setForm] = useState({ title: "", description: "", category: "", tags: "" });
  const [err, setErr] = useState(""); const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isEdit) api(`/ideas/${ideaId}`).then(d => setForm({ title: d.title, description: d.description, category: d.category, tags: d.tags || "" }));
  }, [ideaId]);

  async function save(submit = false) {
    setErr(""); setLoading(true);
    try {
      const method = isEdit ? "PUT" : "POST";
      const url = isEdit ? `/ideas/${ideaId}` : "/ideas";
      const idea = await api(url, { method, body: form });
      if (submit) await api(`/ideas/${idea.id}/submit`, { method: "POST" });
      navigate(`/ideas/${idea.id}`);
    } catch (e) { setErr(e.message); }
    finally { setLoading(false); }
  }

  return (
    <div className="max-w-2xl mx-auto p-6">
      <h2 className="text-xl font-bold text-gray-800 mb-6">{isEdit ? "Edit Idea" : "New Idea"}</h2>
      <Alert msg={err} />
      <div className="bg-white rounded-xl shadow p-6 space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Title *</label>
          <input className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
            value={form.title} onChange={e => setForm({...form, title: e.target.value})} required />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Description *</label>
          <textarea className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 h-32 resize-none"
            value={form.description} onChange={e => setForm({...form, description: e.target.value})} required />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Category *</label>
          <input className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
            placeholder="e.g. Process, Technology, Culture" value={form.category} onChange={e => setForm({...form, category: e.target.value})} required />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Tags</label>
          <input className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
            placeholder="comma-separated tags" value={form.tags} onChange={e => setForm({...form, tags: e.target.value})} />
        </div>
        <div className="flex gap-3 pt-2">
          <button onClick={() => save(false)} disabled={loading}
            className="flex-1 border border-indigo-600 text-indigo-600 rounded-lg py-2 text-sm hover:bg-indigo-50 disabled:opacity-50">
            Save Draft
          </button>
          <button onClick={() => save(true)} disabled={loading}
            className="flex-1 bg-indigo-600 text-white rounded-lg py-2 text-sm hover:bg-indigo-700 disabled:opacity-50">
            {loading ? "Saving…" : "Submit Idea"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Idea Detail ───────────────────────────────────────────────────────────────
function IdeaDetailPage({ user, navigate, ideaId }) {
  const [idea, setIdea] = useState(null);
  const [scores, setScores] = useState([]);
  const [scoreForm, setScoreForm] = useState({ feasibility: 5, impact: 5, innovation: 5, comment: "" });
  const [err, setErr] = useState(""); const [ok, setOk] = useState("");

  const load = useCallback(() => {
    api(`/ideas/${ideaId}`).then(setIdea);
    if (user.role !== "EMPLOYEE") api(`/ideas/${ideaId}/scores`).then(setScores);
  }, [ideaId]);

  useEffect(() => { load(); }, [load]);

  async function submitScore(e) {
    e.preventDefault(); setErr(""); setOk("");
    try {
      await api(`/ideas/${ideaId}/score`, { method: "POST", body: scoreForm });
      setOk("Score submitted!"); load();
    } catch (e) { setErr(e.message); }
  }

  if (!idea) return <Spinner />;
  const isOwner = idea.author.id === user.id;
  const canScore = (user.role === "PANEL" || user.role === "ADMIN") && idea.status !== "DRAFT";

  return (
    <div className="max-w-3xl mx-auto p-6 space-y-6">
      <div className="bg-white rounded-xl shadow p-6">
        <div className="flex items-start justify-between mb-3">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <h2 className="text-xl font-bold text-gray-800">{idea.title}</h2>
              <Badge status={idea.status} />
              {idea.recognition && <span className="bg-yellow-100 text-yellow-700 text-xs px-2 py-0.5 rounded-full font-medium">🏆 Rank #{idea.recognition.rank}</span>}
            </div>
            <p className="text-sm text-gray-500">{idea.category} · by {idea.author.name}</p>
            {idea.tags && <p className="text-xs text-indigo-400 mt-1">{idea.tags}</p>}
          </div>
          {isOwner && idea.status === "DRAFT" && (
            <a href={`#/ideas/${ideaId}/edit`} className="text-sm text-indigo-600 hover:underline">Edit</a>
          )}
        </div>
        <p className="text-gray-700 text-sm leading-relaxed">{idea.description}</p>
        {idea.avg_total != null && (
          <div className="mt-4 grid grid-cols-4 gap-3 text-center">
            {[["Feasibility", idea.avg_feasibility], ["Impact", idea.avg_impact], ["Innovation", idea.avg_innovation], ["Total", idea.avg_total]].map(([label, val]) => (
              <div key={label} className="bg-gray-50 rounded-lg p-3">
                <div className="text-xs text-gray-500 mb-1">{label}</div>
                <div className="text-lg font-bold text-indigo-600">{val}</div>
              </div>
            ))}
          </div>
        )}
      </div>

      {canScore && (
        <div className="bg-white rounded-xl shadow p-6">
          <h3 className="font-semibold text-gray-800 mb-4">Score this Idea</h3>
          <Alert msg={err} /><Alert msg={ok} type="success" />
          <form onSubmit={submitScore} className="space-y-4">
            {[["feasibility","Feasibility"],["impact","Impact"],["innovation","Innovation"]].map(([key, label]) => (
              <div key={key}>
                <label className="block text-sm font-medium text-gray-700 mb-1">{label}: <span className="text-indigo-600">{scoreForm[key]}</span>/10</label>
                <input type="range" min="1" max="10" step="0.5" className="w-full accent-indigo-600"
                  value={scoreForm[key]} onChange={e => setScoreForm({...scoreForm, [key]: parseFloat(e.target.value)})} />
              </div>
            ))}
            <textarea className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 h-20 resize-none"
              placeholder="Optional comment…" value={scoreForm.comment} onChange={e => setScoreForm({...scoreForm, comment: e.target.value})} />
            <button className="bg-indigo-600 text-white px-6 py-2 rounded-lg text-sm hover:bg-indigo-700">Submit Score</button>
          </form>
        </div>
      )}

      {scores.length > 0 && (
        <div className="bg-white rounded-xl shadow p-6">
          <h3 className="font-semibold text-gray-800 mb-4">Panel Scores ({scores.length})</h3>
          <div className="space-y-3">
            {scores.map(s => (
              <div key={s.id} className="border rounded-lg p-3 text-sm">
                <div className="flex justify-between items-center mb-1">
                  <span className="font-medium text-gray-700">{s.panel_member}</span>
                  <span className="text-xs text-gray-400">{new Date(s.scored_at).toLocaleDateString()}</span>
                </div>
                <div className="flex gap-4 text-xs text-gray-600">
                  <span>Feasibility: <b>{s.feasibility}</b></span>
                  <span>Impact: <b>{s.impact}</b></span>
                  <span>Innovation: <b>{s.innovation}</b></span>
                </div>
                {s.comment && <p className="text-gray-500 mt-1 italic">"{s.comment}"</p>}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ── Dashboard ─────────────────────────────────────────────────────────────────
function DashboardPage({ user }) {
  const [data, setData] = useState(null);
  const chartRef = useRef(null);
  const chartInstance = useRef(null);

  useEffect(() => { api("/dashboard").then(setData); }, []);

  useEffect(() => {
    if (!data || !chartRef.current) return;
    if (chartInstance.current) chartInstance.current.destroy();
    const top = data.leaderboard.slice(0, 8);
    chartInstance.current = new Chart(chartRef.current, {
      type: "bar",
      data: {
        labels: top.map(i => i.title.length > 20 ? i.title.slice(0, 20) + "…" : i.title),
        datasets: [
          { label: "Feasibility", data: top.map(i => i.avg_feasibility), backgroundColor: "#6366f1" },
          { label: "Impact", data: top.map(i => i.avg_impact), backgroundColor: "#22c55e" },
          { label: "Innovation", data: top.map(i => i.avg_innovation), backgroundColor: "#f59e0b" },
        ],
      },
      options: { responsive: true, plugins: { legend: { position: "top" } }, scales: { y: { max: 10 } } },
    });
  }, [data]);

  if (!data) return <Spinner />;

  return (
    <div className="max-w-5xl mx-auto p-6 space-y-6">
      <h2 className="text-xl font-bold text-gray-800">Dashboard</h2>
      <div className="grid grid-cols-3 gap-4">
        {[["Total Ideas", data.stats.total_ideas, "📝"], ["Submitted", data.stats.submitted, "📤"], ["Drafts", data.stats.drafts, "✏️"]].map(([label, val, icon]) => (
          <div key={label} className="bg-white rounded-xl shadow p-5 text-center">
            <div className="text-3xl mb-1">{icon}</div>
            <div className="text-2xl font-bold text-indigo-600">{val}</div>
            <div className="text-sm text-gray-500">{label}</div>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-xl shadow p-6">
        <h3 className="font-semibold text-gray-800 mb-4">Leaderboard</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="text-left text-gray-500 border-b">
              <th className="pb-2 pr-4">#</th><th className="pb-2 pr-4">Idea</th><th className="pb-2 pr-4">Author</th>
              <th className="pb-2 pr-4">Category</th><th className="pb-2 pr-4">Feasibility</th>
              <th className="pb-2 pr-4">Impact</th><th className="pb-2 pr-4">Innovation</th><th className="pb-2">Total</th>
            </tr></thead>
            <tbody>
              {data.leaderboard.map((idea, idx) => (
                <tr key={idea.id} className="border-b last:border-0 hover:bg-gray-50">
                  <td className="py-2 pr-4 text-gray-400">{idx + 1}</td>
                  <td className="py-2 pr-4">
                    <a href={`#/ideas/${idea.id}`} className="text-indigo-600 hover:underline font-medium">{idea.title}</a>
                    {idea.recognition && <span className="ml-1 text-yellow-500">🏆</span>}
                  </td>
                  <td className="py-2 pr-4 text-gray-600">{idea.author}</td>
                  <td className="py-2 pr-4 text-gray-500">{idea.category}</td>
                  <td className="py-2 pr-4">{idea.avg_feasibility || "—"}</td>
                  <td className="py-2 pr-4">{idea.avg_impact || "—"}</td>
                  <td className="py-2 pr-4">{idea.avg_innovation || "—"}</td>
                  <td className="py-2 font-bold"><ScoreBadge score={idea.avg_total || null} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow p-6">
        <h3 className="font-semibold text-gray-800 mb-4">Score Comparison (Top 8)</h3>
        <canvas ref={chartRef} />
      </div>
    </div>
  );
}

// ── Analytics ─────────────────────────────────────────────────────────────────
function AnalyticsPage({ user }) {
  const [data, setData] = useState(null);
  const radarRef = useRef(null);
  const radarInstance = useRef(null);

  useEffect(() => { api("/analytics").then(setData); }, []);

  useEffect(() => {
    if (!data || !radarRef.current) return;
    if (radarInstance.current) radarInstance.current.destroy();
    const top = data.top_ideas.slice(0, 5);
    radarInstance.current = new Chart(radarRef.current, {
      type: "radar",
      data: {
        labels: ["Feasibility", "Impact", "Innovation"],
        datasets: top.map((idea, i) => ({
          label: idea.title.length > 18 ? idea.title.slice(0, 18) + "…" : idea.title,
          data: [idea.avg_feasibility, idea.avg_impact, idea.avg_innovation],
          borderColor: ["#6366f1","#22c55e","#f59e0b","#ef4444","#8b5cf6"][i],
          backgroundColor: ["#6366f120","#22c55e20","#f59e0b20","#ef444420","#8b5cf620"][i],
        })),
      },
      options: { responsive: true, scales: { r: { min: 0, max: 10 } } },
    });
  }, [data]);

  if (!data) return <Spinner />;
  const { dimension_averages: avg } = data;

  return (
    <div className="max-w-5xl mx-auto p-6 space-y-6">
      <h2 className="text-xl font-bold text-gray-800">Analytics</h2>
      <div className="grid grid-cols-3 gap-4">
        {[["Avg Feasibility", avg.feasibility, "🔧"], ["Avg Impact", avg.impact, "🎯"], ["Avg Innovation", avg.innovation, "💡"]].map(([label, val, icon]) => (
          <div key={label} className="bg-white rounded-xl shadow p-5 text-center">
            <div className="text-3xl mb-1">{icon}</div>
            <div className="text-2xl font-bold text-indigo-600">{val}</div>
            <div className="text-sm text-gray-500">{label}</div>
          </div>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-6">
        <div className="bg-white rounded-xl shadow p-6">
          <h3 className="font-semibold text-gray-800 mb-4">Top Ideas</h3>
          <div className="space-y-3">
            {data.top_ideas.map((idea, i) => (
              <div key={idea.id} className="flex items-center gap-3">
                <span className="w-6 h-6 rounded-full bg-indigo-100 text-indigo-700 text-xs font-bold flex items-center justify-center">{i+1}</span>
                <div className="flex-1 min-w-0">
                  <a href={`#/ideas/${idea.id}`} className="text-sm font-medium text-indigo-600 hover:underline truncate block">{idea.title}</a>
                  <p className="text-xs text-gray-400">{idea.author}</p>
                </div>
                <span className="font-bold text-gray-700">{idea.avg_total}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="bg-white rounded-xl shadow p-6">
          <h3 className="font-semibold text-gray-800 mb-4">Dimension Radar (Top 5)</h3>
          <canvas ref={radarRef} />
        </div>
      </div>
    </div>
  );
}

// ── Recognition ───────────────────────────────────────────────────────────────
function RecognitionPage({ user }) {
  const [winners, setWinners] = useState([]);
  const [err, setErr] = useState(""); const [ok, setOk] = useState("");

  useEffect(() => { api("/recognition").then(setWinners); }, []);

  async function award() {
    setErr(""); setOk("");
    try {
      const res = await api("/recognition", { method: "POST" });
      setOk(res.message);
      api("/recognition").then(setWinners);
    } catch (e) { setErr(e.message); }
  }

  const medals = ["🥇", "🥈", "🥉"];
  const colors = ["from-yellow-50 to-yellow-100 border-yellow-300", "from-gray-50 to-gray-100 border-gray-300", "from-orange-50 to-orange-100 border-orange-300"];

  return (
    <div className="max-w-3xl mx-auto p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-gray-800">🏆 Recognition</h2>
        {user.role === "ADMIN" && (
          <button onClick={award} className="bg-yellow-500 text-white px-4 py-2 rounded-lg text-sm hover:bg-yellow-600">Award Top 3</button>
        )}
      </div>
      <Alert msg={err} /><Alert msg={ok} type="success" />
      {winners.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <div className="text-5xl mb-3">🏆</div>
          <p>No winners recognized yet.</p>
          {user.role === "ADMIN" && <p className="text-sm mt-1">Click "Award Top 3" to recognize the highest-scoring ideas.</p>}
        </div>
      ) : (
        <div className="space-y-4">
          {winners.map(w => (
            <div key={w.idea_id} className={`bg-gradient-to-r ${colors[w.rank-1]} border rounded-2xl p-6`}>
              <div className="flex items-center gap-4">
                <span className="text-5xl">{medals[w.rank-1]}</span>
                <div>
                  <div className="text-xs text-gray-500 uppercase tracking-wide mb-1">Rank #{w.rank}</div>
                  <a href={`#/ideas/${w.idea_id}`} className="text-lg font-bold text-gray-800 hover:text-indigo-600">{w.title}</a>
                  <p className="text-sm text-gray-600 mt-0.5">by {w.author}</p>
                  <p className="text-xs text-gray-400 mt-1">Awarded {new Date(w.awarded_at).toLocaleDateString()}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Admin ─────────────────────────────────────────────────────────────────────
function AdminPage({ user }) {
  const [ideas, setIdeas] = useState([]);
  useEffect(() => { api("/ideas").then(setIdeas); }, []);

  const byStatus = ideas.reduce((acc, i) => { acc[i.status] = (acc[i.status] || 0) + 1; return acc; }, {});

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <h2 className="text-xl font-bold text-gray-800">Admin Panel</h2>
      <div className="grid grid-cols-3 gap-4">
        {Object.entries(byStatus).map(([status, count]) => (
          <div key={status} className="bg-white rounded-xl shadow p-5 text-center">
            <div className="text-2xl font-bold text-indigo-600">{count}</div>
            <div className="text-sm text-gray-500">{status}</div>
          </div>
        ))}
      </div>
      <div className="bg-white rounded-xl shadow p-6">
        <h3 className="font-semibold text-gray-800 mb-4">All Ideas</h3>
        <div className="space-y-2">
          {ideas.map(idea => (
            <div key={idea.id} className="flex items-center justify-between border-b py-2 text-sm">
              <div>
                <a href={`#/ideas/${idea.id}`} className="text-indigo-600 hover:underline font-medium">{idea.title}</a>
                <span className="text-gray-400 ml-2">by {idea.author.name}</span>
              </div>
              <div className="flex items-center gap-3">
                <Badge status={idea.status} />
                <ScoreBadge score={idea.avg_total} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ── App Root ──────────────────────────────────────────────────────────────────
function App() {
  const [user, setUser] = useState(getUser());
  const { path, navigate } = useRoute();

  function logout() {
    localStorage.clear();
    setUser(null);
    navigate("/login");
  }

  if (!user) {
    if (path === "/register") return <RegisterPage navigate={navigate} />;
    return <LoginPage onLogin={u => { setUser(u); navigate("/ideas"); }} navigate={navigate} />;
  }

  // Route matching
  const ideaDetailMatch = path.match(/^\/ideas\/(\d+)$/);
  const ideaEditMatch = path.match(/^\/ideas\/(\d+)\/edit$/);

  return (
    <div className="min-h-screen bg-gray-50">
      <Nav user={user} onLogout={logout} />
      <main className="py-6">
        {path === "/ideas" && <IdeasPage user={user} navigate={navigate} />}
        {path === "/ideas/new" && <IdeaFormPage user={user} navigate={navigate} />}
        {ideaDetailMatch && <IdeaDetailPage user={user} navigate={navigate} ideaId={ideaDetailMatch[1]} />}
        {ideaEditMatch && <IdeaFormPage user={user} navigate={navigate} ideaId={ideaEditMatch[1]} />}
        {path === "/dashboard" && <DashboardPage user={user} />}
        {path === "/analytics" && <AnalyticsPage user={user} />}
        {path === "/recognition" && <RecognitionPage user={user} />}
        {path === "/admin" && user.role === "ADMIN" && <AdminPage user={user} />}
        {path === "/" && <IdeasPage user={user} navigate={navigate} />}
      </main>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById("root")).render(<App />);
