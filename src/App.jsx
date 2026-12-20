import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  Building2,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  FileText,
  FolderOpen,
  HelpCircle,
  Home,
  Info,
  Layers,
  Lock,
  LogOut,
  Menu,
  MessageCircle,
  Moon,
  Pencil,
  Plus,
  Save,
  Settings,
  ShieldCheck,
  Star,
  Sun,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import {
  CAMPUSES,
  CURRICULUM,
  DEPARTMENTS,
  LEVEL_TERMS,
  formatSubjectLabel,
  getAllUniqueSubjects,
  getSubjectsByLevelTerm,
} from './data/curriculum';
import {
  dbRowToItem,
  isSupabaseConfigured,
  itemToDbRow,
  safeHref,
  supabase,
} from './lib/supabase';
import ResourceForm, { RESOURCE_CATEGORIES } from './components/ResourceForm';
import StudentPortal, { itemMatchesSlot } from './components/StudentPortal';

const STORAGE_KEY = 'tec_notes_hub_items_v1';
const VIEWED_KEY = 'tec_notes_hub_viewed_v1';
const STARRED_KEY = 'tec_notes_hub_starred_v1';
const VISITOR_KEY = 'tec_notes_hub_visitors_v1';
const VISITOR_DATE_KEY = 'tec_notes_hub_visit_date_v1';
const ADMIN_AUTH_KEY = 'tec_notes_admin_auth_v1';
const THEME_KEY = 'tec_notes_theme_v1';

function getInitialTheme() {
  if (typeof document !== 'undefined' && document.documentElement.getAttribute('data-theme') === 'dark') {
    return 'dark';
  }
  return 'light';
}

function TelegramBrandIcon({ size = 15 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M21.9 4.6a1.1 1.1 0 0 0-1.15-.18L2.72 11.44a1.05 1.05 0 0 0 .06 1.98l4.46 1.46 1.72 5.44a.9.9 0 0 0 1.48.38l2.58-2.46 4.78 3.5a1.1 1.1 0 0 0 1.72-.66l2.8-15.4a1.1 1.1 0 0 0-.42-1.08ZM9.65 14.3l-.55 3.6-1.1-3.52 9.9-6.28-8.25 6.2Z" />
    </svg>
  );
}

function TwoEyesIcon({ size = 16 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 14"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M1.5 7C2.8 4.2 5 2.8 6.8 2.8C8.6 2.8 10.6 4.2 11.4 7C10.6 9.8 8.6 11.2 6.8 11.2C5 11.2 2.8 9.8 1.5 7Z" />
      <circle cx="6.6" cy="7" r="1.4" fill="currentColor" stroke="none" />
      <path d="M12.6 7C13.4 4.2 15.4 2.8 17.2 2.8C19 2.8 21.2 4.2 22.5 7C21.2 9.8 19 11.2 17.2 11.2C15.4 11.2 13.4 9.8 12.6 7Z" />
      <circle cx="17.4" cy="7" r="1.4" fill="currentColor" stroke="none" />
    </svg>
  );
}

function loadLocalItems() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore
  }
  return [];
}

function loadViewedIds() {
  try {
    const raw = localStorage.getItem(VIEWED_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore
  }
  return [];
}

function loadStarredIds() {
  try {
    const raw = localStorage.getItem(STARRED_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore
  }
  return [];
}

function loadAdminAuth() {
  try {
    const raw = sessionStorage.getItem(ADMIN_AUTH_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore
  }
  return null;
}

function getCategoryLabel(kind) {
  return RESOURCE_CATEGORIES.find((c) => c.id === kind)?.label || kind;
}

function mapCampusRow(row) {
  return {
    id: row.campus_id,
    name: row.campus_name,
    sessions: Array.isArray(row.sessions) ? row.sessions : [],
    isNew: Boolean(row.is_new),
  };
}

export default function App() {
  const urlParams = useMemo(() => new URLSearchParams(window.location.search), []);
  const startsInAdmin =
    window.location.pathname.startsWith('/admin') || urlParams.get('admin') === '1';

  const initialAdminTab = ['upload', 'browse', 'manage', 'settings'].includes(
    urlParams.get('atab')
  )
    ? urlParams.get('atab')
    : 'upload';

  const [mode, setMode] = useState(startsInAdmin ? 'admin' : 'student');
  const [activeTab, setActiveTab] = useState(initialAdminTab);

  const [items, setItems] = useState(() =>
    isSupabaseConfigured ? [] : loadLocalItems()
  );
  const [campuses, setCampuses] = useState(CAMPUSES);
  const [remoteContributors, setRemoteContributors] = useState([]);
  const [adminUsers, setAdminUsers] = useState([]);
  const [loadingData, setLoadingData] = useState(isSupabaseConfigured);

  const [viewedIds, setViewedIds] = useState(loadViewedIds);
  const [starredIds, setStarredIds] = useState(loadStarredIds);
  const [adminSuccessMsg, setAdminSuccessMsg] = useState('');
  const [visitorCount, setVisitorCount] = useState(0);
  const [displayVisitors, setDisplayVisitors] = useState(0);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [theme, setTheme] = useState(getInitialTheme);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.setAttribute('data-theme', 'dark');
    } else {
      root.removeAttribute('data-theme');
    }
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // Ignore storage failures in private browsing
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const [adminAuth, setAdminAuth] = useState(loadAdminAuth);
  const [adminError, setAdminError] = useState('');

  // Load initial public data from Supabase (or localStorage fallback)
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      let target = 1;
      try {
        const today = new Date().toLocaleDateString('en-CA');
        const prev = parseInt(localStorage.getItem(VISITOR_KEY) || '0', 10);
        const lastDate = localStorage.getItem(VISITOR_DATE_KEY);
        if (lastDate !== today) {
          target = (Number.isFinite(prev) ? prev : 0) + 1;
          localStorage.setItem(VISITOR_KEY, String(target));
          localStorage.setItem(VISITOR_DATE_KEY, today);
        } else {
          target = Number.isFinite(prev) && prev > 0 ? prev : 1;
        }
      } catch {
        target = 1;
      }
      setVisitorCount(target);
      return;
    }

    let cancelled = false;
    async function loadPublic() {
      setLoadingData(true);
      try {
        const [resResult, campResult, contribResult] = await Promise.all([
          supabase
            .from('resources')
            .select('*')
            .eq('status', 'approved')
            .order('created_at', { ascending: false }),
          supabase
            .from('campus_sessions')
            .select('*')
            .order('sort_order', { ascending: true }),
          supabase.from('contributors').select('*'),
        ]);

        if (!cancelled) {
          if (resResult.data) {
            setItems(resResult.data.map(dbRowToItem));
          }
          if (campResult.data && campResult.data.length > 0) {
            setCampuses(campResult.data.map(mapCampusRow));
          }
          if (contribResult.data) {
            setRemoteContributors(
              contribResult.data.map((c) => ({
                campus: c.campus,
                studentId: c.student_id,
                name: c.name,
                session: c.session || '',
                levelTerm: c.level_term || '',
              }))
            );
          }
        }

        // Visitor count: increment once per unique daily visit (local date)
        const today = new Date().toLocaleDateString('en-CA');
        const lastDate = localStorage.getItem(VISITOR_DATE_KEY);
        let currentVisitors = 0;

        if (lastDate !== today) {
          const { data: vCount, error: rpcErr } = await supabase.rpc('increment_site_visitors');
          const parsed = Number(vCount);
          if (!rpcErr && Number.isFinite(parsed) && parsed > 0) {
            currentVisitors = parsed;
            localStorage.setItem(VISITOR_DATE_KEY, today);
          }
        }

        if (currentVisitors <= 0) {
          const { data: stat } = await supabase
            .from('site_stats')
            .select('visitors')
            .eq('id', 'global')
            .maybeSingle();
          const fetched = Number(stat?.visitors);
          if (Number.isFinite(fetched) && fetched > 0) {
            currentVisitors = fetched;
            localStorage.setItem(VISITOR_DATE_KEY, today);
          } else {
            const { data: vCount, error: rpcErr } = await supabase.rpc('increment_site_visitors');
            const parsed = Number(vCount);
            if (!rpcErr && Number.isFinite(parsed) && parsed > 0) {
              currentVisitors = parsed;
              localStorage.setItem(VISITOR_DATE_KEY, today);
            }
          }
        }

        if (!cancelled && currentVisitors > 0) {
          setVisitorCount(currentVisitors);
        }
      } catch (err) {
        console.error('Supabase load error:', err);
      } finally {
        if (!cancelled) setLoadingData(false);
      }
    }

    loadPublic();
    return () => {
      cancelled = true;
    };
  }, []);

  // Admin API helper
  const callAdminApi = useCallback(
    async (action, payload = {}, overrideAuth = null) => {
      const creds = overrideAuth || adminAuth;
      const res = await fetch('/api/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action,
          email: creds?.email,
          passcode: creds?.passcode,
          payload,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Admin request failed');
      }
      return data;
    },
    [adminAuth]
  );

  // Load full admin list (including pending items & admin users) when logged in
  const refreshAdminData = useCallback(
    async (creds = null) => {
      if (!isSupabaseConfigured) return;
      try {
        const data = await callAdminApi('list', {}, creds);
        if (data.resources) {
          setItems(data.resources.map(dbRowToItem));
        }
        if (data.campuses && data.campuses.length > 0) {
          setCampuses(data.campuses.map(mapCampusRow));
        }
        if (data.admins) {
          setAdminUsers(data.admins);
        }
        setAdminError('');
      } catch (err) {
        setAdminError(err.message);
      }
    },
    [callAdminApi]
  );

  useEffect(() => {
    if (mode === 'admin' && adminAuth && isSupabaseConfigured) {
      refreshAdminData(adminAuth);
    }
  }, [mode, adminAuth, refreshAdminData]);

  // Subtle smooth count-up animation for Total Visitors
  useEffect(() => {
    if (visitorCount <= 0) return;
    let frame = 0;
    const steps = 18;
    const timer = setInterval(() => {
      frame += 1;
      if (frame >= steps) {
        setDisplayVisitors(visitorCount);
        clearInterval(timer);
      } else {
        setDisplayVisitors(
          Math.max(1, Math.round((visitorCount * frame) / steps))
        );
      }
    }, 25);
    return () => clearInterval(timer);
  }, [visitorCount]);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
      } catch {
        // ignore
      }
    }
  }, [items]);

  useEffect(() => {
    try {
      localStorage.setItem(VIEWED_KEY, JSON.stringify(viewedIds));
    } catch {
      // ignore
    }
  }, [viewedIds]);

  useEffect(() => {
    try {
      localStorage.setItem(STARRED_KEY, JSON.stringify(starredIds));
    } catch {
      // ignore
    }
  }, [starredIds]);

  useEffect(() => {
    const onPopState = (e) => {
      if (drawerOpen && !e.state?.drawerOpen) {
        setDrawerOpen(false);
        return;
      }
      const p = new URLSearchParams(window.location.search);
      const isAdm =
        window.location.pathname.startsWith('/admin') || p.get('admin') === '1';
      setMode(isAdm ? 'admin' : 'student');
      const tab = p.get('atab');
      if (['upload', 'browse', 'manage', 'settings'].includes(tab)) {
        setActiveTab(tab);
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [drawerOpen]);

  const openDrawer = () => {
    window.history.pushState(
      { ...(window.history.state || {}), drawerOpen: true },
      '',
      window.location.href
    );
    setDrawerOpen(true);
  };

  const closeDrawer = () => {
    if (window.history.state?.drawerOpen) {
      window.history.back();
      return;
    }
    setDrawerOpen(false);
  };

  const navigateFromDrawer = (detail) => {
    setDrawerOpen(false);
    if (window.history.state?.drawerOpen) {
      window.history.replaceState({}, '', window.location.href);
    }
    window.dispatchEvent(new CustomEvent('tec-portal-nav', { detail }));
  };

  const switchMode = (nextMode) => {
    if (nextMode === 'admin') {
      window.history.pushState({ admin: true }, '', `?admin=1&atab=${activeTab}`);
      setMode('admin');
    } else {
      window.history.pushState({}, '', '/');
      setMode('student');
    }
  };

  const switchAdminTab = (tab) => {
    setActiveTab(tab);
    window.history.replaceState({ admin: true }, '', `?admin=1&atab=${tab}`);
  };

  const totalUniqueSubjects = useMemo(() => getAllUniqueSubjects().length, []);
  const pendingCount = useMemo(
    () => items.filter((item) => item.status === 'pending').length,
    [items]
  );

  // Student submission (goes to pending queue)
  const handleStudentSubmit = async (newItem) => {
    if (!isSupabaseConfigured || !supabase) {
      setItems((prev) => [newItem, ...prev]);
      return { ok: true };
    }

    const row = itemToDbRow({ ...newItem, status: 'pending' });
    const { error } = await supabase.from('resources').insert(row);
    if (error) {
      if (error.code === '23505') {
        return {
          error:
            'এই লিংকটি ইতিমধ্যেই ওয়েবসাইটে সাবমিট করা আছে! একই ফাইল দুইবার আপলোড করার প্রয়োজন নেই।',
        };
      }
      return { error: error.message };
    }

    // Save contributor profile once (insert-only; ignores conflict if already exists)
    if (newItem.authorCampus && newItem.studentId && newItem.authorName) {
      await supabase.from('contributors').insert({
        campus: newItem.authorCampus,
        student_id: newItem.studentId,
        name: newItem.authorName,
        session: newItem.authorSession || null,
        level_term: newItem.authorLT || null,
      });
    }

    return { ok: true };
  };

  // Admin direct publish
  const handleAdminCreate = async (newItem) => {
    if (!isSupabaseConfigured) {
      setItems((prev) => [newItem, ...prev]);
      return { ok: true };
    }
    try {
      const data = await callAdminApi('create', itemToDbRow(newItem));
      if (data.item) {
        setItems((prev) => [dbRowToItem(data.item), ...prev]);
      }
      return { ok: true };
    } catch (err) {
      if (err.message.includes('duplicate')) {
        return { error: 'এই লিংকটি ইতিমধ্যেই ডাটাবেসে রয়েছে!' };
      }
      return { error: err.message };
    }
  };

  const handleUpdateStatus = async (id, status, updatedTitle) => {
    if (!isSupabaseConfigured) {
      setItems((prev) =>
        prev.map((item) =>
          item.id === id
            ? { ...item, status, title: updatedTitle ?? item.title }
            : item
        )
      );
      return;
    }
    try {
      const data = await callAdminApi('approve', { id, title: updatedTitle });
      if (data.item) {
        const mapped = dbRowToItem(data.item);
        setItems((prev) => prev.map((i) => (i.id === id ? mapped : i)));
      }
    } catch (err) {
      alert(err.message);
    }
  };

  const handleAdminUpdate = async (id, updatedFields) => {
    if (!isSupabaseConfigured) {
      setItems((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, ...updatedFields } : item
        )
      );
      return { ok: true };
    }
    try {
      const dbPayload = {
        id,
        kind: updatedFields.kind,
        dept: updatedFields.dept,
        level_term: updatedFields.levelTerm,
        subject: updatedFields.subject,
        targets: updatedFields.targets,
        title: updatedFields.title,
        source_type: updatedFields.sourceType,
        link: updatedFields.link,
        campus: updatedFields.campus || null,
        session: updatedFields.session || null,
        ct_number: updatedFields.ctNumber || null,
        note_scope: updatedFields.noteScope || null,
        solve_format: updatedFields.solveFormat || null,
        solved_up_to: updatedFields.solvedUpTo || null,
        uploader: updatedFields.uploader || 'Student',
        status: updatedFields.status,
      };
      const data = await callAdminApi('update', dbPayload);
      if (data.item) {
        const mapped = dbRowToItem(data.item);
        setItems((prev) => prev.map((i) => (i.id === id ? mapped : i)));
      }
      return { ok: true };
    } catch (err) {
      return { error: err.message };
    }
  };

  const handleDelete = async (id) => {
    if (!isSupabaseConfigured) {
      setItems((prev) => prev.filter((item) => item.id !== id));
      return;
    }
    try {
      await callAdminApi('delete', { id });
      setItems((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      alert(err.message);
    }
  };

  const handleMarkViewed = (id) => {
    setViewedIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
    setItems((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, views: (item.views || 0) + 1 } : item
      )
    );
    if (isSupabaseConfigured && supabase) {
      supabase.rpc('increment_resource_view', { row_id: id }).then(() => {});
    }
  };

  const handleToggleStar = (id) => {
    const alreadyStarred = starredIds.includes(id);
    const delta = alreadyStarred ? -1 : 1;
    setStarredIds((prev) =>
      alreadyStarred ? prev.filter((x) => x !== id) : [...prev, id]
    );
    setItems((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, stars: Math.max(0, (item.stars || 0) + delta) }
          : item
      )
    );
    if (isSupabaseConfigured && supabase) {
      supabase
        .rpc('update_resource_star', { row_id: id, delta })
        .then(() => {});
    }
  };

  const handleAdminLogout = () => {
    sessionStorage.removeItem(ADMIN_AUTH_KEY);
    setAdminAuth(null);
  };

  const goHomeTop = () => {
    setDrawerOpen(false);
    if (mode !== 'student') {
      switchMode('student');
      setTimeout(() => {
        window.dispatchEvent(new CustomEvent('tec-portal-nav', { detail: {} }));
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }, 40);
    } else {
      window.dispatchEvent(new CustomEvent('tec-portal-nav', { detail: {} }));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <header className="topbar">
        <div className="topbar-inner topbar-student">
          <button
            type="button"
            className="brand"
            onClick={goHomeTop}
          >
            <div className="brand-mark" aria-hidden="true">
              ATN
            </div>
            <div className="brand-text">
              <h1>All TEC Note</h1>
              <p>Find whatever you need for textile academics</p>
            </div>
          </button>

          <div className="header-actions">
            <button
              type="button"
              className={`theme-toggle ${theme === 'dark' ? 'is-dark' : ''}`}
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
              <span className="theme-toggle-thumb">
                <span className="theme-toggle-icon" key={theme}>
                  {theme === 'dark' ? <Moon size={15} /> : <Sun size={15} />}
                </span>
              </span>
            </button>
            {mode === 'student' ? (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                aria-label="Open menu"
                onClick={() => (drawerOpen ? closeDrawer() : openDrawer())}
                style={{ width: 36, height: 32, padding: 0, justifyContent: 'center' }}
              >
                <Menu size={18} />
              </button>
            ) : adminAuth || !isSupabaseConfigured ? (
              <>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => switchMode('student')}
                  title="Student View"
                  style={{ height: 32, padding: '0 10px' }}
                >
                  <BookOpen size={15} />
                  <span className="hide-mobile">Student View</span>
                </button>
                {adminAuth && (
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={handleAdminLogout}
                    title="Logout Admin"
                    aria-label="Logout Admin"
                    style={{ width: 36, height: 32, padding: 0, justifyContent: 'center' }}
                  >
                    <LogOut size={16} />
                  </button>
                )}
              </>
            ) : (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => switchMode('student')}
                title="Student View"
                style={{ height: 32, padding: '0 10px' }}
              >
                <BookOpen size={15} />
                <span className="hide-mobile">Student View</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <main id="main-content" className="main-container">
        {mode === 'student' ? (
          loadingData && items.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>
              Loading resources...
            </div>
          ) : (
            <StudentPortal
              items={items.filter((i) => i.status === 'approved')}
              campuses={campuses}
              remoteContributors={remoteContributors}
              existingLinks={items.map((i) => i.link)}
              viewedIds={viewedIds}
              starredIds={starredIds}
              onMarkViewed={handleMarkViewed}
              onToggleStar={handleToggleStar}
              onSubmitPending={handleStudentSubmit}
              initialSubmitLink={urlParams.get('link') || ''}
              initialSubmitDept={
                DEPARTMENTS.some((d) => d.id === urlParams.get('dept'))
                  ? urlParams.get('dept')
                  : undefined
              }
              initialSubmitLT={
                LEVEL_TERMS.includes(urlParams.get('lt'))
                  ? urlParams.get('lt')
                  : undefined
              }
            />
          )
        ) : !adminAuth && isSupabaseConfigured ? (
          <AdminLoginGate
            onVerify={async (email, passcode) => {
              const creds = { email, passcode };
              await callAdminApi('login', {}, creds);
              sessionStorage.setItem(ADMIN_AUTH_KEY, JSON.stringify(creds));
              setAdminAuth(creds);
            }}
          />
        ) : (
          <>
            {adminError && (
              <div className="alert-danger" style={{ marginBottom: 16 }}>
                {adminError}
              </div>
            )}

            <nav className="admin-nav-grid" aria-label="Admin navigation">
              <button
                type="button"
                className={`source-tab ${activeTab === 'upload' ? 'active' : ''}`}
                onClick={() => switchAdminTab('upload')}
              >
                <Upload size={15} />
                <span>Upload</span>
              </button>
              <button
                type="button"
                className={`source-tab ${activeTab === 'browse' ? 'active' : ''}`}
                onClick={() => switchAdminTab('browse')}
              >
                <FolderOpen size={15} />
                <span>Browse</span>
              </button>
              <button
                type="button"
                className={`source-tab ${activeTab === 'manage' ? 'active' : ''}`}
                onClick={() => switchAdminTab('manage')}
              >
                <ShieldCheck size={15} />
                <span>Queue</span>
                {pendingCount > 0 && (
                  <span className="badge-count">{pendingCount}</span>
                )}
              </button>
              <button
                type="button"
                className={`source-tab ${activeTab === 'settings' ? 'active' : ''}`}
                onClick={() => switchAdminTab('settings')}
              >
                <Settings size={15} />
                <span>Settings</span>
              </button>
            </nav>

            <section className="stats-row">
              <div className="stat-card">
                <div className="stat-icon">
                  <Layers size={20} />
                </div>
                <div>
                  <div className="stat-value">{totalUniqueSubjects}</div>
                  <div className="stat-label">Unique Theory Subjects</div>
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-icon">
                  <Building2 size={20} />
                </div>
                <div>
                  <div className="stat-value">{campuses.length}</div>
                  <div className="stat-label">TEC Campuses</div>
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-icon">
                  <FileText size={20} />
                </div>
                <div>
                  <div className="stat-value">
                    {items.filter((i) => i.kind === 'note' && i.status === 'approved').length}
                  </div>
                  <div className="stat-label">Published Notes</div>
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-icon">
                  <HelpCircle size={20} />
                </div>
                <div>
                  <div className="stat-value">
                    {items.filter((i) => i.status === 'approved').length}
                  </div>
                  <div className="stat-label">Total Published Resources</div>
                </div>
              </div>
            </section>

            {activeTab === 'upload' && (
              <div className="card">
                <div className="card-header">
                  <h2 className="card-title">Admin Upload Resource</h2>
                  <p className="card-subtitle">
                    Select any category to publish directly to the archive.
                  </p>
                </div>

                {adminSuccessMsg && (
                  <div className="alert-success">
                    <CheckCircle2 size={18} />
                    <span>{adminSuccessMsg}</span>
                  </div>
                )}

                <ResourceForm
                  isAdmin={true}
                  campuses={campuses}
                  defaultDept={
                    urlParams.get('link') &&
                    DEPARTMENTS.some((d) => d.id === urlParams.get('dept'))
                      ? urlParams.get('dept')
                      : ''
                  }
                  defaultLT={
                    urlParams.get('link') &&
                    LEVEL_TERMS.includes(urlParams.get('lt'))
                      ? urlParams.get('lt')
                      : ''
                  }
                  defaultLink={urlParams.get('link') || ''}
                  existingLinks={items.map((i) => i.link)}
                  onSubmitItem={async (item) => {
                    const res = await handleAdminCreate(item);
                    if (res && res.error) return res;
                    setAdminSuccessMsg(
                      `Published "${item.title}" (${getCategoryLabel(item.kind)}).`
                    );
                    setTimeout(() => setAdminSuccessMsg(''), 5000);
                    return { ok: true };
                  }}
                />
              </div>
            )}

            {activeTab === 'browse' && (
              <StudentExplorer
                items={items.filter((i) => i.status === 'approved')}
                campuses={campuses}
                viewedIds={viewedIds}
                starredIds={starredIds}
                onMarkViewed={handleMarkViewed}
                onToggleStar={handleToggleStar}
              />
            )}

            {activeTab === 'manage' && (
              <ManagePanel
                items={items}
                campuses={campuses}
                onUpdateStatus={handleUpdateStatus}
                onEditItem={handleAdminUpdate}
                onDelete={handleDelete}
              />
            )}

            {activeTab === 'settings' && (
              <AdminSettingsPanel
                campuses={campuses}
                adminUsers={adminUsers}
                onAddSession={async (sessionName, campusIds) => {
                  if (!isSupabaseConfigured) return;
                  const data = await callAdminApi('add_session', {
                    sessionName,
                    campusIds,
                  });
                  if (data.campuses) setCampuses(data.campuses.map(mapCampusRow));
                }}
                onAddAdmin={async (email) => {
                  if (!isSupabaseConfigured) return;
                  const data = await callAdminApi('add_admin', { email });
                  if (data.admin) {
                    setAdminUsers((prev) => [
                      data.admin,
                      ...prev.filter((a) => a.email !== data.admin.email),
                    ]);
                  }
                }}
                onRemoveAdmin={async (email) => {
                  if (!isSupabaseConfigured) return;
                  await callAdminApi('remove_admin', { email });
                  setAdminUsers((prev) =>
                    prev.filter((a) => a.email !== email)
                  );
                }}
              />
            )}
          </>
        )}
      </main>

      <footer className="app-footer">
        <div className="footer-container">
          <div className="footer-telegram-bar">
            <span className="footer-kicker footer-tg-label">
              Join Telegram for the latest updates
            </span>

            <div className="footer-tg-btn-row">
              <a
                href="https://t.me/+Rc5nAlGZ3505ZWI1"
                target="_blank"
                rel="noreferrer"
                className="btn btn-outline btn-sm footer-tg-btn"
              >
                <TelegramBrandIcon size={15} />
                Retakian Syndicate
              </a>

              <a
                href="https://t.me/tecian"
                target="_blank"
                rel="noreferrer"
                className="btn btn-outline btn-sm footer-tg-btn"
              >
                <TelegramBrandIcon size={15} />
                Tecian
              </a>
            </div>
          </div>

          <div className="footer-credits-center">
            <p className="footer-credit-line">
              Founder of Retakian Syndicate:{' '}
              <a
                href="https://www.facebook.com/profile.php?id=61579100066467"
                target="_blank"
                rel="noreferrer"
                className="footer-author-link"
              >
                Tanay Chowdhury
              </a>
            </p>
            <p className="footer-credit-line">
              This website is developed by{' '}
              <a
                href="https://www.facebook.com/share/1Cj5ErqvTC/"
                target="_blank"
                rel="noreferrer"
                className="footer-author-link"
              >
                Rafi Chowdhury
              </a>
            </p>
            <p className="footer-credit-line">
              Have any suggestions or want to know something?
            </p>
            <a
              href="https://www.facebook.com/share/1Cj5ErqvTC/"
              target="_blank"
              rel="noreferrer"
              className="btn btn-outline btn-sm footer-rect-btn"
            >
              <MessageCircle size={14} />
              Tap to Contact
              <ExternalLink size={12} />
            </a>
          </div>

          <div className="footer-bottom-center">
            <p className="footer-brand-line">
              <button
                type="button"
                className="footer-home-link"
                onClick={goHomeTop}
              >
                All TEC Note
              </button>{' '}
              &mdash; Find notes &amp; resources of all Textile Engineering Colleges without any hassle.
            </p>
            <p className="footer-brand-line">Built with love &amp; precision</p>
            <p className="footer-brand-line">
              Please upload whatever you have to build the resources of this website.
            </p>
            <button
              type="button"
              className="btn btn-primary btn-sm footer-rect-btn"
              onClick={() => {
                setDrawerOpen(false);
                if (mode !== 'student') {
                  switchMode('student');
                  setTimeout(() => {
                    window.dispatchEvent(
                      new CustomEvent('tec-portal-nav', { detail: { share: true } })
                    );
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }, 40);
                } else {
                  window.dispatchEvent(
                    new CustomEvent('tec-portal-nav', { detail: { share: true } })
                  );
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }
              }}
            >
              <Upload size={14} />
              Upload Resource
            </button>
            <span className="visitor-pill" title="Unique daily visitors">
              <Users size={14} />
              Visitors: <strong>{displayVisitors.toLocaleString()}</strong>
            </span>
            <p className="footer-care-line">
              Join{' '}
              <a
                href="https://t.me/careforcandidates"
                target="_blank"
                rel="noreferrer"
                className="footer-care-link"
              >
                <TelegramBrandIcon size={13} />
                Habib&apos;s Care
              </a>{' '}
              for Textile Engineering admission, career &amp; other info.
            </p>
          </div>
        </div>
      </footer>

      {mode === 'student' && drawerOpen && (
        <div className="drawer-backdrop" onClick={closeDrawer}>
          <aside className="drawer-panel" onClick={(e) => e.stopPropagation()}>
            <div className="drawer-header">
              <strong>Menu</strong>
              <button
                type="button"
                className="modal-close"
                aria-label="Close menu"
                onClick={closeDrawer}
              >
                <X size={18} />
              </button>
            </div>

            <button
              type="button"
              className="drawer-nav-btn"
              onClick={() => navigateFromDrawer({})}
            >
              <Home size={17} />
              Home
            </button>

            <button
              type="button"
              className="drawer-nav-btn"
              onClick={() => navigateFromDrawer({ leaderboard: true })}
            >
              <Award size={17} />
              Top Contributors
            </button>

            <button
              type="button"
              className="drawer-nav-btn"
              onClick={() => navigateFromDrawer({ share: true })}
            >
              <Plus size={17} />
              Upload Your Resources
            </button>

            <button
              type="button"
              className="drawer-nav-btn"
              onClick={() => navigateFromDrawer({ guide: true })}
            >
              <Info size={17} />
              How to Use (ব্যবহারবিধি)
            </button>
          </aside>
        </div>
      )}
    </div>
  );
}

function AdminLoginGate({ onVerify }) {
  const [email, setEmail] = useState('');
  const [passcode, setPasscode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await onVerify(email.trim(), passcode);
    } catch (err) {
      setError(err.message || 'Verification failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card" style={{ maxWidth: 440, margin: '32px auto' }}>
      <div className="card-header">
        <h2 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Lock size={19} style={{ color: 'var(--primary)' }} />
          Admin Verification
        </h2>
        <p className="card-subtitle">
          Enter your authorized Admin Gmail and Passcode to continue.
        </p>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="form-group" style={{ marginBottom: 14 }}>
          <label>Admin Gmail</label>
          <input
            type="email"
            required
            className="form-control"
            placeholder="yourmail@gmail.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>

        <div className="form-group" style={{ marginBottom: 16 }}>
          <label>Passcode</label>
          <input
            type="password"
            required
            className="form-control"
            placeholder="Enter admin passcode"
            value={passcode}
            onChange={(e) => setPasscode(e.target.value)}
          />
        </div>

        {error && (
          <div className="alert-danger" style={{ marginTop: 0, marginBottom: 14 }}>
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="btn btn-primary"
          style={{ width: '100%' }}
        >
          {loading ? 'Verifying...' : 'Unlock Admin Panel'}
        </button>
      </form>
    </div>
  );
}

function AdminSettingsPanel({
  campuses,
  adminUsers,
  onAddSession,
  onAddAdmin,
  onRemoveAdmin,
}) {
  const [newSession, setNewSession] = useState('');
  const [selectedCampusIds, setSelectedCampusIds] = useState(() =>
    campuses.map((c) => c.id)
  );
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const handleSessionSubmit = async (e) => {
    e.preventDefault();
    setMsg('');
    setErr('');
    if (!newSession.trim()) return;
    try {
      await onAddSession(newSession.trim(), selectedCampusIds);
      setMsg(`Added session "${newSession.trim()}" successfully!`);
      setNewSession('');
    } catch (error) {
      setErr(error.message);
    }
  };

  const handleAddAdminSubmit = async (e) => {
    e.preventDefault();
    setMsg('');
    setErr('');
    if (!newAdminEmail.trim()) return;
    try {
      await onAddAdmin(newAdminEmail.trim());
      setMsg(`Authorized "${newAdminEmail.trim()}" as Admin!`);
      setNewAdminEmail('');
    } catch (error) {
      setErr(error.message);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {msg && (
        <div className="alert-success" style={{ marginBottom: 0 }}>
          <CheckCircle2 size={18} />
          <span>{msg}</span>
        </div>
      )}
      {err && (
        <div className="alert-danger" style={{ marginTop: 0 }}>
          {err}
        </div>
      )}

      {/* Dynamic Sessions */}
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Manage Sessions (No Code Needed)</h2>
          <p className="card-subtitle">
            When a new batch arrives (e.g. 26-27), add it here and select which campuses get it.
          </p>
        </div>

        <form onSubmit={handleSessionSubmit}>
          <div className="form-group" style={{ marginBottom: 14 }}>
            <label>New Session Name</label>
            <input
              type="text"
              required
              className="form-control"
              placeholder="e.g. 26-27"
              value={newSession}
              onChange={(e) => setNewSession(e.target.value)}
            />
          </div>

          <div className="shared-box" style={{ marginBottom: 14 }}>
            <div className="shared-box-header">
              <h4>Apply to Campuses:</h4>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() =>
                  setSelectedCampusIds(
                    selectedCampusIds.length === campuses.length
                      ? []
                      : campuses.map((c) => c.id)
                  )
                }
              >
                {selectedCampusIds.length === campuses.length
                  ? 'Unselect All'
                  : 'Select All'}
              </button>
            </div>
            <div className="checkbox-list">
              {campuses.map((c) => {
                const checked = selectedCampusIds.includes(c.id);
                return (
                  <label key={c.id} className="checkbox-row">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setSelectedCampusIds((prev) =>
                          prev.includes(c.id)
                            ? prev.filter((id) => id !== c.id)
                            : [...prev, c.id]
                        )
                      }
                    />
                    <span>
                      {c.name} (Current: {c.sessions.join(', ')})
                    </span>
                  </label>
                );
              })}
            </div>
          </div>

          <button type="submit" className="btn btn-primary">
            <Plus size={16} />
            Add Session
          </button>
        </form>
      </div>

      {/* Authorized Admin Emails */}
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Authorized Admin Gmails</h2>
          <p className="card-subtitle">
            People listed here (plus ADMIN_EMAILS in Vercel) can access this Admin Panel using the passcode.
          </p>
        </div>

        <form onSubmit={handleAddAdminSubmit} style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 16 }}>
          <input
            type="email"
            required
            className="form-control"
            style={{ flex: 1, minWidth: 220 }}
            placeholder="moderator@gmail.com"
            value={newAdminEmail}
            onChange={(e) => setNewAdminEmail(e.target.value)}
          />
          <button type="submit" className="btn btn-primary">
            <Plus size={16} />
            Add Admin Gmail
          </button>
        </form>

        {adminUsers.length === 0 ? (
          <div className="empty-state">
            No extra admin Gmails added here yet (Vercel ADMIN_EMAILS are active).
          </div>
        ) : (
          <div className="resource-list">
            {adminUsers.map((adm) => (
              <div key={adm.email} className="resource-item">
                <div className="resource-info">
                  <h4>{adm.email}</h4>
                  <div className="resource-sub">
                    Added by {adm.added_by || 'Admin'}
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  onClick={() => onRemoveAdmin(adm.email)}
                >
                  <Trash2 size={14} />
                  Remove
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function StudentExplorer({
  items,
  campuses,
  viewedIds,
  starredIds,
  onMarkViewed,
  onToggleStar,
}) {
  const [dept, setDept] = useState('YE');
  const [levelTerm, setLevelTerm] = useState('L1-T1');
  const subjects = useMemo(() => CURRICULUM[dept]?.[levelTerm] || [], [dept, levelTerm]);
  const [selectedSubject, setSelectedSubject] = useState(subjects[0] || '');

  useEffect(() => {
    if (!subjects.includes(selectedSubject)) {
      setSelectedSubject(subjects[0] || '');
    }
  }, [subjects, selectedSubject]);

  const [resourceTab, setResourceTab] = useState('note');
  const [campusFilter, setCampusFilter] = useState('ALL');
  const [sessionFilter, setSessionFilter] = useState('ALL');
  const [ctFilter, setCtFilter] = useState('ALL');

  const allKnownSessions = useMemo(() => {
    const set = new Set();
    for (const c of campuses) {
      for (const s of c.sessions || []) set.add(s);
    }
    return Array.from(set);
  }, [campuses]);

  const subjectItems = useMemo(() => {
    const filtered = items.filter((item) => {
      if (!itemMatchesSlot(item, resourceTab, dept, levelTerm, selectedSubject)) {
        return false;
      }

      if (
        (resourceTab === 'ct' ||
          resourceTab === 'ct_solve' ||
          resourceTab === 'slide' ||
          resourceTab === 'suggestion' ||
          resourceTab === 'suggestion_solve') &&
        campusFilter !== 'ALL' &&
        item.campus !== campusFilter &&
        item.campus !== 'All TEC'
      ) {
        return false;
      }

      if (
        (resourceTab === 'ct' ||
          resourceTab === 'ct_solve' ||
          resourceTab === 'suggestion' ||
          resourceTab === 'suggestion_solve') &&
        sessionFilter !== 'ALL' &&
        item.session !== sessionFilter
      ) {
        return false;
      }

      if (
        (resourceTab === 'ct' || resourceTab === 'ct_solve') &&
        ctFilter !== 'ALL' &&
        item.ctNumber !== ctFilter &&
        item.ctNumber !== 'CT-1 & CT-2'
      ) {
        return false;
      }

      return true;
    });

    return filtered.sort((a, b) => {
      const starDiff = (b.stars || 0) - (a.stars || 0);
      if (starDiff !== 0) return starDiff;
      return (b.views || 0) - (a.views || 0);
    });
  }, [
    items,
    selectedSubject,
    resourceTab,
    dept,
    levelTerm,
    campusFilter,
    sessionFilter,
    ctFilter,
  ]);

  return (
    <div className="card">
      <div className="filter-bar">
        <div className="pill-group">
          {DEPARTMENTS.map((d) => (
            <button
              key={d.id}
              type="button"
              className={`filter-pill ${dept === d.id ? 'active' : ''}`}
              onClick={() => setDept(d.id)}
            >
              {d.short}
            </button>
          ))}
        </div>

        <div className="pill-group">
          {LEVEL_TERMS.map((lt) => (
            <button
              key={lt}
              type="button"
              className={`filter-pill ${levelTerm === lt ? 'active' : ''}`}
              onClick={() => setLevelTerm(lt)}
            >
              {lt}
            </button>
          ))}
        </div>
      </div>

      <div className="subject-grid">
        {subjects.map((sub) => {
          const totalCount = items.filter((i) =>
            itemMatchesSlot(i, i.kind, dept, levelTerm, sub)
          ).length;

          return (
            <button
              key={sub}
              type="button"
              className={`subject-card ${selectedSubject === sub ? 'selected' : ''}`}
              onClick={() => setSelectedSubject(sub)}
            >
              <h4>{formatSubjectLabel(sub)}</h4>
              <div className="subject-meta">
                <span>{totalCount} Resources</span>
              </div>
            </button>
          );
        })}
      </div>

      <div className="filter-bar" style={{ justifyContent: 'space-between' }}>
        <div className="source-tabs" style={{ marginBottom: 0, flexWrap: 'wrap' }}>
          {RESOURCE_CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            return (
              <button
                key={cat.id}
                type="button"
                className={`source-tab ${resourceTab === cat.id ? 'active' : ''}`}
                onClick={() => setResourceTab(cat.id)}
              >
                <Icon size={14} />
                {cat.label}
              </button>
            );
          })}
        </div>

        {(resourceTab === 'ct' ||
          resourceTab === 'ct_solve' ||
          resourceTab === 'slide' ||
          resourceTab === 'suggestion' ||
          resourceTab === 'suggestion_solve') && (
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <select
              className="form-control"
              style={{ width: 'auto', padding: '6px 10px' }}
              value={campusFilter}
              onChange={(e) => setCampusFilter(e.target.value)}
            >
              <option value="ALL">All Campuses</option>
              <option value="All TEC">All TEC (Combined)</option>
              {campuses.map((c) => (
                <option key={c.id} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>

            {resourceTab !== 'slide' && (
              <select
                className="form-control"
                style={{ width: 'auto', padding: '6px 10px' }}
                value={sessionFilter}
                onChange={(e) => setSessionFilter(e.target.value)}
              >
                <option value="ALL">All Sessions</option>
                {allKnownSessions.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            )}

            {(resourceTab === 'ct' || resourceTab === 'ct_solve') && (
              <select
                className="form-control"
                style={{ width: 'auto', padding: '6px 10px' }}
                value={ctFilter}
                onChange={(e) => setCtFilter(e.target.value)}
              >
                <option value="ALL">CT-1 &amp; CT-2</option>
                <option value="CT-1">CT-1</option>
                <option value="CT-2">CT-2</option>
              </select>
            )}
          </div>
        )}
      </div>

      {subjectItems.length === 0 ? (
        <div className="empty-state">
          No {getCategoryLabel(resourceTab).toLowerCase()} found for{' '}
          <strong>{formatSubjectLabel(selectedSubject)}</strong> yet.
        </div>
      ) : (
        <div className="resource-list">
          {subjectItems.map((item) => {
            const isViewed = viewedIds.includes(item.id);
            const isStarred = starredIds.includes(item.id);
            const isSharedEverywhere = (item.targets?.length || 0) > 1;
            return (
              <div key={item.id} className="resource-item">
                <div className="resource-info">
                  <h4>
                    {item.title}
                    <span className="tag">
                      {item.sourceType === 'telegram' ? 'Telegram' : 'Google Drive'}
                    </span>
                    {item.subject === 'All Subjects' && (
                      <span className="tag">All Subjects</span>
                    )}
                    {(item.kind === 'ct' || item.kind === 'ct_solve') && (
                      <span className="tag tag-code">
                        {item.ctNumber} &middot; {item.session}
                      </span>
                    )}
                    {item.kind === 'note' && item.noteScope && (
                      <span className="tag">{item.noteScope}</span>
                    )}
                    {item.kind === 'pyq_solve' && item.solveFormat && (
                      <span className="tag">
                        {item.solveFormat}
                        {item.solvedUpTo ? ` · ${item.solvedUpTo}` : ''}
                      </span>
                    )}
                    {isSharedEverywhere && (
                      <span className="tag">
                        Shared ({item.targets.map((t) => `${t.dept} ${t.levelTerm}`).join(', ')})
                      </span>
                    )}
                    {isViewed && <span className="tag tag-green">✓ Viewed</span>}
                  </h4>
                  <div className="resource-sub">
                    Campus: {item.campus} &bull; By {item.uploader} &bull; {item.createdAt}
                  </div>
                </div>

                <div className="metric-group">
                  <span className="views-pill" title="Total opens">
                    <TwoEyesIcon size={17} />
                    {item.views || 0}
                  </span>

                  <button
                    type="button"
                    className={`star-btn ${isStarred ? 'starred' : ''}`}
                    onClick={() => onToggleStar(item.id)}
                    title="Give star"
                  >
                    <Star
                      size={14}
                      fill={isStarred ? '#b47d1c' : 'none'}
                      strokeWidth={1.8}
                    />
                    {item.stars || 0}
                  </button>

                  <a
                    href={safeHref(item.link)}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-primary btn-sm"
                    onClick={() => onMarkViewed(item.id)}
                  >
                    Open {item.sourceType === 'telegram' ? 'Telegram' : 'Drive'}
                    <ExternalLink size={14} />
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function ManagePanel({ items, campuses, onUpdateStatus, onEditItem, onDelete }) {
  const [statusFilter, setStatusFilter] = useState('all');
  const [editingId, setEditingId] = useState(null);
  const [draft, setDraft] = useState(null);
  const [savingEdit, setSavingEdit] = useState(false);
  const [editError, setEditError] = useState('');
  const [copiedKey, setCopiedKey] = useState('');
  const [openExistingFor, setOpenExistingFor] = useState(null);

  const pendingItems = useMemo(
    () => items.filter((i) => i.status !== 'approved'),
    [items]
  );
  const publishedItems = useMemo(
    () => items.filter((i) => i.status === 'approved'),
    [items]
  );

  const visibleItems = useMemo(() => {
    const base =
      statusFilter === 'pending'
        ? pendingItems
        : statusFilter === 'approved'
        ? publishedItems
        : [...pendingItems, ...publishedItems];
    return base;
  }, [statusFilter, pendingItems, publishedItems]);

  const allSessionsList = useMemo(() => {
    const set = new Set();
    for (const c of campuses || CAMPUSES) {
      for (const s of c.sessions || []) set.add(s);
    }
    return Array.from(set);
  }, [campuses]);

  const copyText = (text, key) => {
    if (!text) return;
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(''), 2000);
  };

  const buildSharePageUrl = (item) => {
    const origin =
      typeof window !== 'undefined' ? window.location.origin : 'https://all-tec-note.vercel.app';
    const params = new URLSearchParams();
    if (item.kind) params.set('cat', item.kind);
    if (item.dept) params.set('dept', item.dept);
    if (item.levelTerm) params.set('lt', item.levelTerm);
    if (item.subject) params.set('sub', item.subject);
    return `${origin}/?${params.toString()}`;
  };

  const startEditing = (item) => {
    setEditError('');
    setEditingId(item.id);
    setDraft({
      kind: item.kind || 'note',
      dept: item.dept || 'YE',
      levelTerm: item.levelTerm || 'L1-T1',
      subject: item.subject || '',
      targets: Array.isArray(item.targets) ? item.targets : [],
      title: item.title || '',
      sourceType: item.sourceType || 'telegram',
      link: item.link || '',
      campus: item.campus || '',
      session: item.session || '',
      ctNumber: item.ctNumber || '',
      noteScope: item.noteScope || '',
      solveFormat: item.solveFormat || '',
      solvedUpTo: item.solvedUpTo || '',
      uploader: item.uploader || 'Student',
      status: item.status || 'pending',
    });
  };

  const cancelEditing = () => {
    setEditingId(null);
    setDraft(null);
    setEditError('');
  };

  const handleSaveEdit = async (itemId, forceApprove = false) => {
    if (!draft) return;
    const cleanLink = (draft.link || '').trim();
    if (!/^https?:\/\//i.test(cleanLink)) {
      setEditError('Link must start with http:// or https://');
      return;
    }
    const cleanTitle = (draft.title || '').trim();
    if (!cleanTitle) {
      setEditError('Title cannot be empty.');
      return;
    }

    setSavingEdit(true);
    setEditError('');
    try {
      const nextSourceType =
        cleanLink.toLowerCase().includes('drive.google.com')
          ? 'drive'
          : cleanLink.toLowerCase().includes('t.me/') || cleanLink.toLowerCase().includes('telegram.')
          ? 'telegram'
          : draft.sourceType;

      const updatedTargets =
        draft.targets && draft.targets.length > 0
          ? draft.targets
          : [{ dept: draft.dept, levelTerm: draft.levelTerm }];

      const res = await onEditItem(itemId, {
        ...draft,
        title: cleanTitle,
        link: cleanLink,
        sourceType: nextSourceType,
        targets: updatedTargets,
        status: forceApprove ? 'approved' : draft.status,
      });
      if (res?.error) {
        setEditError(res.error);
        return;
      }
      cancelEditing();
    } finally {
      setSavingEdit(false);
    }
  };

  return (
    <div className="card">
      <div className="card-header">
        <h2 className="card-title">Admin Moderation Queue</h2>
        <p className="card-subtitle">
          Approve, edit any detail (title, file link, category, subject, uploader), copy/share links, or delete submissions.
        </p>
      </div>

      <div className="admin-filter-row">
        <button
          type="button"
          className={`source-tab ${statusFilter === 'all' ? 'active' : ''}`}
          onClick={() => setStatusFilter('all')}
        >
          All ({items.length})
        </button>
        <button
          type="button"
          className={`source-tab ${statusFilter === 'pending' ? 'active' : ''}`}
          onClick={() => setStatusFilter('pending')}
        >
          Pending ({pendingItems.length})
        </button>
        <button
          type="button"
          className={`source-tab ${statusFilter === 'approved' ? 'active' : ''}`}
          onClick={() => setStatusFilter('approved')}
        >
          Published ({publishedItems.length})
        </button>
      </div>

      {visibleItems.length === 0 ? (
        <div className="empty-state">No uploads in this view.</div>
      ) : (
        <div className="resource-list">
          {visibleItems.map((item) => {
            const isEditing = editingId === item.id && draft;
            const existingInSlot =
              item.status !== 'approved'
                ? items.filter(
                    (other) =>
                      other.id !== item.id &&
                      other.status === 'approved' &&
                      other.kind === item.kind &&
                      (other.subject === item.subject ||
                        (item.kind === 'ct' && other.subject === 'All Subjects'))
                  )
                : [];
            const isExpanded = openExistingFor === item.id;
            const editSubjects = isEditing
              ? getSubjectsByLevelTerm(draft.levelTerm)
              : [];

            return (
              <div key={item.id} className="resource-item" style={{ alignItems: 'stretch' }}>
                <div className="resource-info" style={{ flex: '1 1 260px', minWidth: 0 }}>
                  <h4>
                    <span>{item.title}</span>
                    <span
                      className={`tag ${
                        item.status === 'approved' ? 'tag-green' : 'tag-amber'
                      }`}
                    >
                      {item.status === 'approved' ? 'Published' : 'Pending Approval'}
                    </span>
                    <span className="tag">
                      {getCategoryLabel(item.kind)}
                    </span>
                    {(item.kind === 'ct' || item.kind === 'ct_solve') && item.ctNumber && (
                      <span className="tag tag-code">
                        {item.ctNumber} {item.session ? `(${item.session})` : ''}
                      </span>
                    )}
                    {item.kind === 'pyq_solve' && item.solvedUpTo && (
                      <span className="tag">{item.solvedUpTo}</span>
                    )}
                  </h4>
                  <div className="resource-sub">
                    {item.dept} &bull; {item.levelTerm} &bull; {item.subject}
                    {item.campus ? ` • Campus: ${item.campus}` : ''} &bull; By {item.uploader}
                  </div>

                  {isEditing && (
                    <div className="admin-edit-box">
                      {editError && (
                        <div className="alert-danger" style={{ marginBottom: 10 }}>
                          {editError}
                        </div>
                      )}

                      <div className="form-grid">
                        <div className="form-group">
                          <label>Title</label>
                          <input
                            type="text"
                            className="form-control"
                            value={draft.title}
                            onChange={(e) =>
                              setDraft((d) => ({ ...d, title: e.target.value }))
                            }
                          />
                        </div>

                        <div className="form-group">
                          <label>Category</label>
                          <select
                            className="form-control"
                            value={draft.kind}
                            onChange={(e) =>
                              setDraft((d) => ({ ...d, kind: e.target.value }))
                            }
                          >
                            {RESOURCE_CATEGORIES.map((c) => (
                              <option key={c.id} value={c.id}>
                                {c.label}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                          <label>File Link (Editable)</label>
                          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                            <input
                              type="url"
                              className="form-control"
                              style={{ flex: '1 1 220px' }}
                              value={draft.link}
                              onChange={(e) =>
                                setDraft((d) => ({ ...d, link: e.target.value }))
                              }
                            />
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              onClick={() => copyText(draft.link, `draft-link-${item.id}`)}
                            >
                              <Copy size={13} />
                              {copiedKey === `draft-link-${item.id}` ? 'Copied!' : 'Copy Link'}
                            </button>
                          </div>
                        </div>

                        <div className="form-group">
                          <label>Department</label>
                          <select
                            className="form-control"
                            value={draft.dept}
                            onChange={(e) =>
                              setDraft((d) => ({
                                ...d,
                                dept: e.target.value,
                                targets: [{ dept: e.target.value, levelTerm: d.levelTerm }],
                              }))
                            }
                          >
                            {DEPARTMENTS.map((dep) => (
                              <option key={dep.id} value={dep.id}>
                                {dep.short} — {dep.name}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="form-group">
                          <label>Level &amp; Term</label>
                          <select
                            className="form-control"
                            value={draft.levelTerm}
                            onChange={(e) =>
                              setDraft((d) => ({
                                ...d,
                                levelTerm: e.target.value,
                                targets: [{ dept: d.dept, levelTerm: e.target.value }],
                              }))
                            }
                          >
                            {LEVEL_TERMS.map((lt) => (
                              <option key={lt} value={lt}>
                                {lt}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="form-group">
                          <label>Subject</label>
                          <select
                            className="form-control"
                            value={draft.subject}
                            onChange={(e) =>
                              setDraft((d) => ({ ...d, subject: e.target.value }))
                            }
                          >
                            {draft.subject &&
                              draft.subject !== 'All Subjects' &&
                              !editSubjects.includes(draft.subject) && (
                                <option value={draft.subject}>
                                  {draft.subject}
                                </option>
                              )}
                            {draft.kind === 'ct' && (
                              <option value="All Subjects">All Subjects</option>
                            )}
                            {editSubjects.map((sub) => (
                              <option key={sub} value={sub}>
                                {formatSubjectLabel(sub)}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="form-group">
                          <label>Campus</label>
                          <select
                            className="form-control"
                            value={draft.campus}
                            onChange={(e) =>
                              setDraft((d) => ({ ...d, campus: e.target.value }))
                            }
                          >
                            <option value="">None / Unspecified</option>
                            <option value="All TEC">All TEC</option>
                            {(campuses || CAMPUSES).map((c) => (
                              <option key={c.id} value={c.name}>
                                {c.name}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="form-group">
                          <label>Session</label>
                          <select
                            className="form-control"
                            value={draft.session}
                            onChange={(e) =>
                              setDraft((d) => ({ ...d, session: e.target.value }))
                            }
                          >
                            <option value="">None / Optional</option>
                            {draft.session && !allSessionsList.includes(draft.session) && (
                              <option value={draft.session}>{draft.session}</option>
                            )}
                            {allSessionsList.map((s) => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="form-group">
                          <label>Uploaded By / Published By</label>
                          <input
                            type="text"
                            className="form-control"
                            value={draft.uploader}
                            onChange={(e) =>
                              setDraft((d) => ({ ...d, uploader: e.target.value }))
                            }
                          />
                        </div>

                        {(draft.kind === 'ct' || draft.kind === 'ct_solve') && (
                          <div className="form-group">
                            <label>CT Number</label>
                            <select
                              className="form-control"
                              value={draft.ctNumber}
                              onChange={(e) =>
                                setDraft((d) => ({ ...d, ctNumber: e.target.value }))
                              }
                            >
                              <option value="">Select CT</option>
                              <option value="CT-1">CT-1</option>
                              <option value="CT-2">CT-2</option>
                              <option value="CT-1 & CT-2">CT-1 &amp; CT-2</option>
                            </select>
                          </div>
                        )}

                        {draft.kind === 'note' && (
                          <div className="form-group">
                            <label>Note Type</label>
                            <select
                              className="form-control"
                              value={draft.noteScope}
                              onChange={(e) =>
                                setDraft((d) => ({ ...d, noteScope: e.target.value }))
                              }
                            >
                              <option value="">Unspecified</option>
                              <option value="Full Subject Note">Full Subject Note</option>
                              <option value="Chapter / Topic Note">Chapter / Topic Note</option>
                            </select>
                          </div>
                        )}

                        {draft.kind === 'pyq_solve' && (
                          <>
                            <div className="form-group">
                              <label>Solve Type</label>
                              <select
                                className="form-control"
                                value={draft.solveFormat}
                                onChange={(e) =>
                                  setDraft((d) => ({ ...d, solveFormat: e.target.value }))
                                }
                              >
                                <option value="">Unspecified</option>
                                <option value="Year-wise Solve">Year-wise Solve</option>
                                <option value="Chapter-wise Solve">Chapter-wise Solve</option>
                                <option value="Topic-wise / Other">Topic-wise / Other</option>
                              </select>
                            </div>
                            <div className="form-group">
                              <label>Solved Up To</label>
                              <input
                                type="text"
                                className="form-control"
                                value={draft.solvedUpTo}
                                onChange={(e) =>
                                  setDraft((d) => ({ ...d, solvedUpTo: e.target.value }))
                                }
                                placeholder="e.g. Up to 2024"
                              />
                            </div>
                          </>
                        )}

                        <div className="form-group">
                          <label>Status</label>
                          <select
                            className="form-control"
                            value={draft.status}
                            onChange={(e) =>
                              setDraft((d) => ({ ...d, status: e.target.value }))
                            }
                          >
                            <option value="pending">Pending Approval</option>
                            <option value="approved">Published</option>
                          </select>
                        </div>
                      </div>

                      <div className="admin-action-row" style={{ marginTop: 12 }}>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          disabled={savingEdit}
                          onClick={() => handleSaveEdit(item.id, false)}
                        >
                          <Save size={14} />
                          {savingEdit ? 'Saving...' : 'Save Changes'}
                        </button>
                        {item.status !== 'approved' && (
                          <button
                            type="button"
                            className="btn btn-success btn-sm"
                            disabled={savingEdit}
                            onClick={() => handleSaveEdit(item.id, true)}
                          >
                            <Check size={14} />
                            Save &amp; Approve
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          disabled={savingEdit}
                          onClick={cancelEditing}
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}

                  {existingInSlot.length > 0 && (
                    <div style={{ marginTop: 8 }}>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        style={{ fontSize: '0.76rem' }}
                        onClick={() =>
                          setOpenExistingFor(isExpanded ? null : item.id)
                        }
                      >
                        {isExpanded ? 'Hide' : 'Check'} Existing in {item.subject} ({existingInSlot.length})
                      </button>
                      {isExpanded && (
                        <div
                          style={{
                            marginTop: 8,
                            padding: '8px 10px',
                            background: 'var(--bg)',
                            border: '1px solid var(--border)',
                            borderRadius: 8,
                            fontSize: '0.8rem',
                          }}
                        >
                          {existingInSlot.map((ex) => (
                            <div
                              key={ex.id}
                              style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                gap: 8,
                                padding: '4px 0',
                              }}
                            >
                              <span>
                                &bull; {ex.title} ({ex.campus})
                              </span>
                              <a
                                href={safeHref(ex.link)}
                                target="_blank"
                                rel="noreferrer"
                                style={{ color: 'var(--primary)', fontWeight: 600 }}
                              >
                                Open
                              </a>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div className="admin-action-row">
                  <a
                    href={safeHref(item.link)}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-outline btn-sm"
                  >
                    Open File
                    <ExternalLink size={13} />
                  </a>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => copyText(item.link, `file-${item.id}`)}
                    title="Copy file link to share with uploader or users"
                  >
                    <Copy size={13} />
                    {copiedKey === `file-${item.id}` ? 'Copied!' : 'Copy File Link'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => copyText(buildSharePageUrl(item), `page-${item.id}`)}
                    title="Copy website link for this resource"
                  >
                    <Copy size={13} />
                    {copiedKey === `page-${item.id}` ? 'Copied!' : 'Share Page'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => (isEditing ? cancelEditing() : startEditing(item))}
                  >
                    <Pencil size={13} />
                    {isEditing ? 'Close Edit' : 'Edit'}
                  </button>
                  {item.status !== 'approved' && !isEditing && (
                    <button
                      type="button"
                      className="btn btn-success btn-sm"
                      onClick={() => onUpdateStatus(item.id, 'approved', item.title)}
                    >
                      <Check size={14} />
                      Approve
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => {
                      if (window.confirm(`Delete "${item.title}"?`)) {
                        onDelete(item.id);
                      }
                    }}
                  >
                    <Trash2 size={14} />
                    Delete
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
