import { useEffect, useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  Building2,
  Check,
  CheckCircle2,
  ExternalLink,
  FileText,
  FolderOpen,
  HelpCircle,
  Home,
  Layers,
  Menu,
  Plus,
  ShieldCheck,
  Star,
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
} from './data/curriculum';
import ResourceForm, { RESOURCE_CATEGORIES } from './components/ResourceForm';
import StudentPortal, { itemMatchesSlot } from './components/StudentPortal';

const STORAGE_KEY = 'tec_notes_hub_items_v1';
const VIEWED_KEY = 'tec_notes_hub_viewed_v1';
const STARRED_KEY = 'tec_notes_hub_starred_v1';
const VISITOR_KEY = 'tec_notes_hub_visitors_v1';
const VISITOR_DATE_KEY = 'tec_notes_hub_visit_date_v1';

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

const SEED_ITEMS = [
  {
    id: 'seed-1',
    kind: 'note',
    dept: 'YE',
    levelTerm: 'L1-T1',
    subject: 'Natural Textile Fibres',
    title: 'NTF Full Handnote (Ch 1-5)',
    noteScope: 'Full Subject Note',
    sourceType: 'telegram',
    link: 'https://t.me/alltecnote/3',
    campus: 'PTEC',
    uploader: 'Admin',
    targets: [
      { dept: 'YE', levelTerm: 'L1-T1' },
      { dept: 'FE', levelTerm: 'L1-T1' },
    ],
    status: 'approved',
    views: 128,
    stars: 24,
    createdAt: '2026-12-18',
  },
  {
    id: 'seed-2',
    kind: 'note',
    dept: 'WPE',
    levelTerm: 'L1-T2',
    subject: 'Natural Textile Fibres',
    title: 'NTF Combined Sheet (All 4 Depts)',
    noteScope: 'Full Subject Note',
    sourceType: 'drive',
    link: 'https://drive.google.com/file/d/example-ntf-all/view',
    campus: 'CTEC',
    uploader: 'Admin',
    targets: [
      { dept: 'YE', levelTerm: 'L1-T1' },
      { dept: 'FE', levelTerm: 'L1-T1' },
      { dept: 'WPE', levelTerm: 'L1-T2' },
      { dept: 'AE', levelTerm: 'L1-T2' },
    ],
    status: 'approved',
    views: 86,
    stars: 15,
    createdAt: '2026-12-18',
  },
  {
    id: 'seed-3',
    kind: 'ct',
    dept: 'YE',
    levelTerm: 'L3-T1',
    subject: 'Long Staple Spinning',
    title: 'Long Staple Spinning • CT-1 (22-23)',
    ctNumber: 'CT-1',
    session: '22-23',
    campus: 'PTEC',
    sourceType: 'telegram',
    link: 'https://t.me/alltecnote/3',
    uploader: 'Admin',
    targets: [{ dept: 'YE', levelTerm: 'L3-T1' }],
    status: 'approved',
    views: 64,
    stars: 9,
    createdAt: '2026-12-19',
  },
  {
    id: 'seed-4',
    kind: 'pyq_solve',
    dept: 'YE',
    levelTerm: 'L1-T1',
    subject: 'Mathematics-I',
    title: 'Math-1 Full PYQ Solve',
    solveFormat: 'Year-wise Solve',
    solvedUpTo: 'Up to 22-23 Session',
    campus: 'PTEC',
    sourceType: 'telegram',
    link: 'https://t.me/alltecnote/3',
    uploader: 'Admin',
    targets: [
      { dept: 'YE', levelTerm: 'L1-T1' },
      { dept: 'FE', levelTerm: 'L1-T1' },
      { dept: 'WPE', levelTerm: 'L1-T1' },
      { dept: 'AE', levelTerm: 'L1-T1' },
    ],
    status: 'approved',
    views: 52,
    stars: 18,
    createdAt: '2026-12-20',
  },
  {
    id: 'seed-5',
    kind: 'ct',
    dept: 'AE',
    levelTerm: 'L1-T2',
    subject: 'Natural Textile Fibres',
    title: 'Natural Textile Fibres • CT-1 (24-25)',
    ctNumber: 'CT-1',
    session: '24-25',
    campus: 'STEC',
    sourceType: 'telegram',
    link: 'https://t.me/alltecnote/3',
    uploader: 'Student',
    targets: [{ dept: 'AE', levelTerm: 'L1-T2' }],
    status: 'pending',
    views: 0,
    stars: 0,
    createdAt: '2026-12-19',
  },
];

function loadInitialItems() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore storage errors
  }
  return SEED_ITEMS;
}

function loadViewedIds() {
  try {
    const raw = localStorage.getItem(VIEWED_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore storage errors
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

function getCategoryLabel(kind) {
  return RESOURCE_CATEGORIES.find((c) => c.id === kind)?.label || kind;
}

export default function App() {
  const urlParams = useMemo(() => new URLSearchParams(window.location.search), []);
  const startsInAdmin =
    window.location.pathname.startsWith('/admin') || urlParams.get('admin') === '1';

  const initialAdminTab = ['upload', 'browse', 'manage'].includes(
    urlParams.get('atab')
  )
    ? urlParams.get('atab')
    : 'upload';

  const [mode, setMode] = useState(startsInAdmin ? 'admin' : 'student');
  const [activeTab, setActiveTab] = useState(initialAdminTab);
  const [items, setItems] = useState(loadInitialItems);
  const [viewedIds, setViewedIds] = useState(loadViewedIds);
  const [starredIds, setStarredIds] = useState(loadStarredIds);
  const [adminSuccessMsg, setAdminSuccessMsg] = useState('');
  const [visitorCount, setVisitorCount] = useState(0);
  const [displayVisitors, setDisplayVisitors] = useState(0);
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Track unique daily visitor count (never increments on page refresh)
  useEffect(() => {
    let target = 1;
    try {
      const today = new Date().toISOString().slice(0, 10);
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
  }, []);

  // Subtle smooth count-up animation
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
        setDisplayVisitors(Math.max(1, Math.round((visitorCount * frame) / steps)));
      }
    }, 25);
    return () => clearInterval(timer);
  }, [visitorCount]);

  useEffect(() => {
    const onPopState = (e) => {
      // If drawer was open, mobile Back closes the drawer first
      if (drawerOpen && !e.state?.drawerOpen) {
        setDrawerOpen(false);
        return;
      }
      const p = new URLSearchParams(window.location.search);
      const isAdm =
        window.location.pathname.startsWith('/admin') || p.get('admin') === '1';
      setMode(isAdm ? 'admin' : 'student');
      const tab = p.get('atab');
      if (['upload', 'browse', 'manage'].includes(tab)) {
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
    // Replace the drawer history state so Back from destination doesn't reopen drawer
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
      window.history.pushState({}, '', window.location.pathname);
      setMode('student');
    }
  };

  const switchAdminTab = (tab) => {
    setActiveTab(tab);
    window.history.replaceState({ admin: true }, '', `?admin=1&atab=${tab}`);
  };

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // ignore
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

  const totalUniqueSubjects = useMemo(() => getAllUniqueSubjects().length, []);
  const pendingCount = useMemo(
    () => items.filter((item) => item.status === 'pending').length,
    [items]
  );

  const handleAddItem = (newItem) => {
    setItems((prev) => [newItem, ...prev]);
  };

  const handleUpdateStatus = (id, status, updatedTitle) => {
    setItems((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, status, title: updatedTitle ?? item.title }
          : item
      )
    );
  };

  const handleDelete = (id) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  const handleMarkViewed = (id) => {
    setViewedIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
    setItems((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, views: (item.views || 0) + 1 } : item
      )
    );
  };

  const handleToggleStar = (id) => {
    const alreadyStarred = starredIds.includes(id);
    setStarredIds((prev) =>
      alreadyStarred ? prev.filter((x) => x !== id) : [...prev, id]
    );
    setItems((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              stars: Math.max(0, (item.stars || 0) + (alreadyStarred ? -1 : 1)),
            }
          : item
      )
    );
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand">
            <div className="brand-icon">
              <BookOpen size={20} />
            </div>
            <div>
              <h1>TEC Notes &amp; CT Hub</h1>
              <p>10 Campuses &bull; 4 Departments &bull; 80 Theory Subjects</p>
            </div>
          </div>

          {mode === 'student' ? (
            <button
              type="button"
              className="btn btn-outline btn-sm"
              aria-label="Open menu"
              onClick={() => (drawerOpen ? closeDrawer() : openDrawer())}
              style={{ padding: '7px 10px' }}
            >
              <Menu size={19} />
            </button>
          ) : (
            <nav className="nav-tabs">
              <button
                type="button"
                className={`nav-tab ${activeTab === 'upload' ? 'active' : ''}`}
                onClick={() => switchAdminTab('upload')}
              >
                <Upload size={16} />
                Upload Resource
              </button>
              <button
                type="button"
                className={`nav-tab ${activeTab === 'browse' ? 'active' : ''}`}
                onClick={() => switchAdminTab('browse')}
              >
                <FolderOpen size={16} />
                Browse All
              </button>
              <button
                type="button"
                className={`nav-tab ${activeTab === 'manage' ? 'active' : ''}`}
                onClick={() => switchAdminTab('manage')}
              >
                <ShieldCheck size={16} />
                Manage Queue
                {pendingCount > 0 && (
                  <span className="badge-count">{pendingCount}</span>
                )}
              </button>
              <button
                type="button"
                className="nav-tab"
                onClick={() => switchMode('student')}
              >
                <BookOpen size={16} />
                Student View
              </button>
            </nav>
          )}
        </div>
      </header>

      <main className="main-container">
        {mode === 'student' ? (
          <StudentPortal
            items={items.filter((i) => i.status === 'approved')}
            existingLinks={items.map((i) => i.link)}
            viewedIds={viewedIds}
            starredIds={starredIds}
            onMarkViewed={handleMarkViewed}
            onToggleStar={handleToggleStar}
            onSubmitPending={handleAddItem}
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
        ) : (
          <>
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
                  <div className="stat-value">{CAMPUSES.length}</div>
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
                    Select any category to publish directly to the live hub.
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
                  onSubmitItem={(item) => {
                    handleAddItem(item);
                    setAdminSuccessMsg(
                      `Published "${item.title}" (${getCategoryLabel(item.kind)}) to the live hub!`
                    );
                    setTimeout(() => setAdminSuccessMsg(''), 5000);
                  }}
                />
              </div>
            )}

            {activeTab === 'browse' && (
              <StudentExplorer
                items={items.filter((i) => i.status === 'approved')}
                viewedIds={viewedIds}
                starredIds={starredIds}
                onMarkViewed={handleMarkViewed}
                onToggleStar={handleToggleStar}
              />
            )}

            {activeTab === 'manage' && (
              <ManagePanel
                items={items}
                onUpdateStatus={handleUpdateStatus}
                onDelete={handleDelete}
              />
            )}
          </>
        )}
      </main>

      <footer className="app-footer">
        <div className="footer-inner">
          <span>TEC Notes &amp; CT Hub &bull; Built for all 10 TEC Campuses</span>
          <span className="visitor-pill" title="Unique daily visitors">
            <span className="visitor-dot" />
            <Users size={14} />
            Total Visitors: <strong>{displayVisitors.toLocaleString()}</strong>
          </span>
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
              Share Your Resources
            </button>
          </aside>
        </div>
      )}
    </div>
  );
}

function StudentExplorer({ items, viewedIds, starredIds, onMarkViewed, onToggleStar }) {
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
              {CAMPUSES.map((c) => (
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
                {['21-22', '22-23', '23-24', '24-25', '25-26'].map((s) => (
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
                    <span className="tag tag-blue">
                      {item.sourceType === 'telegram' ? 'Telegram' : 'Google Drive'}
                    </span>
                    {item.subject === 'All Subjects' && (
                      <span className="tag tag-purple">All Subjects Pack</span>
                    )}
                    {(item.kind === 'ct' || item.kind === 'ct_solve') && (
                      <span className="tag tag-amber">
                        {item.ctNumber} &bull; {item.session}
                      </span>
                    )}
                    {item.kind === 'note' && item.noteScope && (
                      <span className="tag tag-teal">{item.noteScope}</span>
                    )}
                    {item.kind === 'pyq_solve' && item.solveFormat && (
                      <span className="tag tag-teal">
                        {item.solveFormat}
                        {item.solvedUpTo ? ` • ${item.solvedUpTo}` : ''}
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
                    href={item.link}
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

function ManagePanel({ items, onUpdateStatus, onDelete }) {
  const [editedTitles, setEditedTitles] = useState({});
  const [openExistingFor, setOpenExistingFor] = useState(null);

  return (
    <div className="card">
      <div className="card-header">
        <h2 className="card-title">Admin Moderation Queue</h2>
        <p className="card-subtitle">
          Review student submissions, check existing files in the same subject, edit title if needed, and approve or delete.
        </p>
      </div>

      {items.length === 0 ? (
        <div className="empty-state">No uploads yet.</div>
      ) : (
        <div className="resource-list">
          {items.map((item) => {
            const currentTitle = editedTitles[item.id] ?? item.title;
            const existingInSlot =
              item.status !== 'approved'
                ? items.filter(
                    (other) =>
                      other.id !== item.id &&
                      other.status === 'approved' &&
                      other.kind === item.kind &&
                      other.subject === item.subject
                  )
                : [];
            const isExpanded = openExistingFor === item.id;

            return (
              <div key={item.id} className="resource-item">
                <div className="resource-info" style={{ flex: 1, minWidth: 240 }}>
                  <h4>
                    {item.title}
                    <span
                      className={`tag ${
                        item.status === 'approved' ? 'tag-green' : 'tag-amber'
                      }`}
                    >
                      {item.status === 'approved' ? 'Published' : 'Pending Approval'}
                    </span>
                    <span className="tag tag-blue">
                      {getCategoryLabel(item.kind)}
                    </span>
                    {(item.kind === 'ct' || item.kind === 'ct_solve') && (
                      <span className="tag tag-amber">
                        {item.ctNumber} ({item.session})
                      </span>
                    )}
                    {item.kind === 'pyq_solve' && item.solvedUpTo && (
                      <span className="tag tag-teal">{item.solvedUpTo}</span>
                    )}
                  </h4>
                  <div className="resource-sub">
                    {item.dept} &bull; {item.levelTerm} &bull; {item.subject} &bull; Campus: {item.campus} &bull; By {item.uploader}
                  </div>
                  {item.kind !== 'ct' && item.status !== 'approved' && (
                    <input
                      type="text"
                      className="form-control"
                      style={{ marginTop: 8, padding: '6px 10px', fontSize: '0.84rem' }}
                      value={currentTitle}
                      onChange={(e) =>
                        setEditedTitles((prev) => ({
                          ...prev,
                          [item.id]: e.target.value,
                        }))
                      }
                      placeholder="Edit title / coverage before approving..."
                    />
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
                            background: '#f8fafc',
                            border: '1px solid #e2e8f0',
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
                                href={ex.link}
                                target="_blank"
                                rel="noreferrer"
                                style={{ color: '#2563eb', fontWeight: 600 }}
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

                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <a
                    href={item.link}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-outline btn-sm"
                  >
                    Check Link
                    <ExternalLink size={13} />
                  </a>
                  {item.status !== 'approved' && (
                    <button
                      type="button"
                      className="btn btn-success btn-sm"
                      onClick={() => onUpdateStatus(item.id, 'approved', currentTitle)}
                    >
                      <Check size={14} />
                      Approve
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => onDelete(item.id)}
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
