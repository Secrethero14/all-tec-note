import { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Building2,
  Check,
  CheckCircle2,
  ExternalLink,
  FileText,
  FolderOpen,
  HelpCircle,
  Layers,
  Send,
  ShieldCheck,
  Star,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  CAMPUSES,
  CURRICULUM,
  DEPARTMENTS,
  LEVEL_TERMS,
  formatSubjectLabel,
  getAllUniqueSubjects,
  getSubjectOccurrences,
} from './data/curriculum';
import StudentPortal from './components/StudentPortal';

const STORAGE_KEY = 'tec_notes_hub_items_v1';
const VIEWED_KEY = 'tec_notes_hub_viewed_v1';
const STARRED_KEY = 'tec_notes_hub_starred_v1';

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
      {/* Left eye */}
      <path d="M1.5 7C2.8 4.2 5 2.8 6.8 2.8C8.6 2.8 10.6 4.2 11.4 7C10.6 9.8 8.6 11.2 6.8 11.2C5 11.2 2.8 9.8 1.5 7Z" />
      <circle cx="6.6" cy="7" r="1.4" fill="currentColor" stroke="none" />
      {/* Right eye */}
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
    title: 'NTF Full Handnote + Previous Year Solve (L1-T1 Focused)',
    sourceType: 'telegram',
    link: 'https://t.me/TECNotesArchive/101',
    campus: 'PTEC',
    uploader: 'Admin',
    targets: [{ dept: 'YE', levelTerm: 'L1-T1' }, { dept: 'FE', levelTerm: 'L1-T1' }],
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
    title: 'Long Staple Spinning CT-1 (22-23)',
    ctNumber: 'CT-1',
    session: '22-23',
    campus: 'PTEC',
    sourceType: 'telegram',
    link: 'https://t.me/TECNotesArchive/205',
    uploader: 'Admin',
    targets: [{ dept: 'YE', levelTerm: 'L3-T1' }],
    status: 'approved',
    views: 64,
    stars: 9,
    createdAt: '2026-12-19',
  },
  {
    id: 'seed-4',
    kind: 'ct',
    dept: 'AE',
    levelTerm: 'L1-T2',
    subject: 'Natural Textile Fibres',
    title: 'NTF CT-1 Question (24-25)',
    ctNumber: 'CT-1',
    session: '24-25',
    campus: 'STEC',
    sourceType: 'telegram',
    link: 'https://t.me/TECNotesArchive/209',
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

function targetKey(t) {
  return `${t.dept}::${t.levelTerm}`;
}

export default function App() {
  const urlParams = useMemo(() => new URLSearchParams(window.location.search), []);
  const startsInAdmin =
    window.location.pathname.startsWith('/admin') || urlParams.get('admin') === '1';

  const [mode, setMode] = useState(startsInAdmin ? 'admin' : 'student');
  const [activeTab, setActiveTab] = useState('upload-note');
  const [items, setItems] = useState(loadInitialItems);
  const [viewedIds, setViewedIds] = useState(loadViewedIds);
  const [starredIds, setStarredIds] = useState(loadStarredIds);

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
              onClick={() => setMode('admin')}
            >
              <ShieldCheck size={15} />
              Admin Panel
              {pendingCount > 0 && (
                <span className="badge-count">{pendingCount}</span>
              )}
            </button>
          ) : (
            <nav className="nav-tabs">
              <button
                type="button"
                className={`nav-tab ${activeTab === 'upload-note' ? 'active' : ''}`}
                onClick={() => setActiveTab('upload-note')}
              >
                <FileText size={16} />
                Upload Note
              </button>
              <button
                type="button"
                className={`nav-tab ${activeTab === 'upload-ct' ? 'active' : ''}`}
                onClick={() => setActiveTab('upload-ct')}
              >
                <HelpCircle size={16} />
                Upload CT Question
              </button>
              <button
                type="button"
                className={`nav-tab ${activeTab === 'browse' ? 'active' : ''}`}
                onClick={() => setActiveTab('browse')}
              >
                <FolderOpen size={16} />
                Browse
              </button>
              <button
                type="button"
                className={`nav-tab ${activeTab === 'manage' ? 'active' : ''}`}
                onClick={() => setActiveTab('manage')}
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
                onClick={() => setMode('student')}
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
                    {items.filter((i) => i.kind === 'ct' && i.status === 'approved').length}
                  </div>
                  <div className="stat-label">Published CT Questions</div>
                </div>
              </div>
            </section>

            {activeTab === 'upload-note' && (
              <UploadPanel kind="note" onAdd={handleAddItem} />
            )}
            {activeTab === 'upload-ct' && (
              <UploadPanel kind="ct" onAdd={handleAddItem} />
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
    </div>
  );
}

function UploadPanel({ kind, onAdd }) {
  // Support deep-link return parameters: ?dept=YE&lt=L3-T1&link=https://t.me/...
  const urlParams = useMemo(() => new URLSearchParams(window.location.search), []);
  const initialDept = DEPARTMENTS.some((d) => d.id === urlParams.get('dept'))
    ? urlParams.get('dept')
    : 'YE';
  const initialLT = LEVEL_TERMS.includes(urlParams.get('lt'))
    ? urlParams.get('lt')
    : 'L1-T1';
  const initialLink = urlParams.get('link') || '';

  const [dept, setDept] = useState(initialDept);
  const [levelTerm, setLevelTerm] = useState(initialLT);

  const availableSubjects = useMemo(() => {
    const base = CURRICULUM[dept]?.[levelTerm] || [];
    return kind === 'ct' ? ['All Subjects', ...base] : base;
  }, [kind, dept, levelTerm]);

  const [subject, setSubject] = useState(() => availableSubjects[0] || '');

  useEffect(() => {
    if (!availableSubjects.includes(subject)) {
      setSubject(availableSubjects[0] || '');
    }
  }, [availableSubjects, subject]);

  const occurrences = useMemo(() => {
    if (!subject) return [];
    if (kind === 'ct' && subject === 'All Subjects') {
      const currentSubs = CURRICULUM[dept]?.[levelTerm] || [];
      return DEPARTMENTS.filter(
        (d) =>
          d.id === dept ||
          (CURRICULUM[d.id]?.[levelTerm] || []).some((s) =>
            currentSubs.includes(s)
          )
      ).map((d) => ({ dept: d.id, levelTerm }));
    }
    const all = getSubjectOccurrences(subject);
    return kind === 'ct' ? all.filter((o) => o.levelTerm === levelTerm) : all;
  }, [subject, kind, dept, levelTerm]);

  // Selected target dept+term pairs for shared notes or same-term shared CTs
  const [selectedTargets, setSelectedTargets] = useState([
    `${initialDept}::${initialLT}`,
  ]);

  useEffect(() => {
    setSelectedTargets([`${dept}::${levelTerm}`]);
  }, [dept, levelTerm, subject, kind]);

  const [campusId, setCampusId] = useState('PTEC');
  const [isAllTec, setIsAllTec] = useState(false);
  const selectedCampus = useMemo(
    () => CAMPUSES.find((c) => c.id === campusId) || CAMPUSES[0],
    [campusId]
  );

  const availableSessions = useMemo(
    () =>
      isAllTec
        ? ['21-22', '22-23', '23-24', '24-25', '25-26']
        : selectedCampus.sessions,
    [isAllTec, selectedCampus]
  );

  const [session, setSession] = useState(availableSessions[0]);
  useEffect(() => {
    if (!availableSessions.includes(session)) {
      setSession(availableSessions[0]);
    }
  }, [availableSessions, session]);

  const [ctNumber, setCtNumber] = useState('CT-1');
  const [sourceType, setSourceType] = useState(
    initialLink.includes('drive.google.com') ? 'drive' : 'telegram'
  );
  const [link, setLink] = useState(initialLink);
  const [title, setTitle] = useState('');
  const [publishedBy, setPublishedBy] = useState('Admin');
  const [successMsg, setSuccessMsg] = useState('');

  const toggleTarget = (occ) => {
    const key = targetKey(occ);
    setSelectedTargets((prev) =>
      prev.includes(key)
        ? prev.length > 1
          ? prev.filter((k) => k !== key)
          : prev
        : [...prev, key]
    );
  };

  const handleSelectAllTargets = () => {
    const allKeys = occurrences.map(targetKey);
    const allSelected = allKeys.every((k) => selectedTargets.includes(k));
    if (allSelected) {
      setSelectedTargets([`${dept}::${levelTerm}`]);
    } else {
      setSelectedTargets(allKeys);
    }
  };

  const botUsername = (import.meta.env.VITE_BOT_USERNAME || 'TECNotesArchiveBot').replace(/^@/, '');
  const telegramDeepLink = `https://t.me/${botUsername}?start=${dept}_${levelTerm.replace('-', '_')}`;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!link.trim()) return;

    const campusLabel = isAllTec ? 'All TEC' : selectedCampus.name;

    const finalTitle =
      kind === 'ct'
        ? `${subject} • ${ctNumber} (${session})`
        : title.trim() || `${subject} Note`;

    const resolvedTargets = selectedTargets.map((key) => {
      const [d, lt] = key.split('::');
      return { dept: d, levelTerm: lt };
    });

    onAdd({
      id: `item-${Date.now()}`,
      kind,
      dept,
      levelTerm,
      subject,
      title: finalTitle,
      sourceType,
      link: link.trim(),
      campus: campusLabel,
      session: kind === 'ct' ? session : undefined,
      ctNumber: kind === 'ct' ? ctNumber : undefined,
      uploader: publishedBy.trim() || 'Admin',
      targets: resolvedTargets,
      status: 'approved',
      views: 0,
      stars: 0,
      createdAt: new Date().toISOString().slice(0, 10),
    });

    setLink('');
    setTitle('');
    setSuccessMsg(`Published "${finalTitle}" to the live hub!`);
    setTimeout(() => setSuccessMsg(''), 5000);
  };

  return (
    <div className="card">
      <div className="card-header">
        <h2 className="card-title">
          {kind === 'note' ? 'Upload Note' : 'Upload CT Question'}
        </h2>
        <p className="card-subtitle">
          {kind === 'note'
            ? 'Select Department, Level-Term, and Subject to publish a note.'
            : 'Select Department, Level-Term, Subject, Campus, and Session to publish a CT question.'}
        </p>
      </div>

      {successMsg && (
        <div className="alert-success">
          <CheckCircle2 size={18} />
          <span>{successMsg}</span>
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="form-grid">
          <div className="form-group">
            <label>Department</label>
            <select
              className="form-control"
              value={dept}
              onChange={(e) => setDept(e.target.value)}
            >
              {DEPARTMENTS.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.short} — {d.name}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label>Level &amp; Term</label>
            <select
              className="form-control"
              value={levelTerm}
              onChange={(e) => setLevelTerm(e.target.value)}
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
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
            >
              {availableSubjects.map((sub) => (
                <option key={sub} value={sub}>
                  {sub === 'All Subjects'
                    ? 'All Subjects (সব সাবজেক্ট একসাথে)'
                    : formatSubjectLabel(sub)}
                </option>
              ))}
            </select>
          </div>
        </div>

        {occurrences.length === 1 && (
          <div
            className="helper-note"
            style={{ marginTop: -8, marginBottom: 16, color: '#16a34a', fontWeight: 500 }}
          >
            ✓ Auto-selected:{' '}
            {DEPARTMENTS.find((d) => d.id === occurrences[0].dept)?.name || occurrences[0].dept}{' '}
            ({occurrences[0].dept} &bull; {occurrences[0].levelTerm})
          </div>
        )}

        {/* Smart Shared-Subject Target Checkboxes */}
        {occurrences.length > 1 && (
          <div className="shared-box">
            <div className="shared-box-header">
              <h4>
                <Layers size={16} color="#2563eb" />
                {kind === 'note'
                  ? 'Applicable Departments & Terms:'
                  : `Same-term (${levelTerm}) departments with same CT question:`}
              </h4>
            </div>
            <div className="checkbox-list">
              <label className="checkbox-row">
                <input
                  type="checkbox"
                  checked={occurrences.every((o) =>
                    selectedTargets.includes(targetKey(o))
                  )}
                  onChange={handleSelectAllTargets}
                />
                <span>Select All (সবার জন্য)</span>
              </label>
              {occurrences.map((occ) => {
                const key = targetKey(occ);
                const checked = selectedTargets.includes(key);
                const deptObj = DEPARTMENTS.find((d) => d.id === occ.dept);
                return (
                  <label key={key} className="checkbox-row">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleTarget(occ)}
                    />
                    <span>
                      {deptObj?.name || occ.dept} ({occ.dept} &bull; {occ.levelTerm})
                    </span>
                  </label>
                );
              })}
            </div>
          </div>
        )}

        <div className="form-grid">
          <div className="form-group">
            <label>Campus</label>
            {kind === 'ct' && (
              <label className="checkbox-row" style={{ padding: '4px 2px', marginBottom: 4 }}>
                <input
                  type="checkbox"
                  checked={isAllTec}
                  onChange={(e) => setIsAllTec(e.target.checked)}
                />
                <span>All TEC (সব ক্যাম্পাস একসাথে)</span>
              </label>
            )}
            <select
              className="form-control"
              value={campusId}
              disabled={kind === 'ct' && isAllTec}
              onChange={(e) => setCampusId(e.target.value)}
            >
              {CAMPUSES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          {kind === 'ct' ? (
            <>
              <div className="form-group">
                <label>Session</label>
                <select
                  className="form-control"
                  value={session}
                  onChange={(e) => setSession(e.target.value)}
                >
                  {availableSessions.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label>CT Number</label>
                <select
                  className="form-control"
                  value={ctNumber}
                  onChange={(e) => setCtNumber(e.target.value)}
                >
                  <option value="CT-1">CT-1</option>
                  <option value="CT-2">CT-2</option>
                  <option value="CT-1 & CT-2">CT-1 &amp; CT-2 (Combined)</option>
                </select>
              </div>
            </>
          ) : (
            <div className="form-group">
              <label>Title</label>
              <input
                type="text"
                className="form-control"
                placeholder={`e.g. ${subject} Chapter 1-3 Handnote`}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>
          )}
        </div>

        {/* Link Source */}
        <div className="form-group" style={{ marginBottom: 18 }}>
          <label>Resource Link Source</label>
          <div className="source-tabs">
            <button
              type="button"
              className={`source-tab ${sourceType === 'telegram' ? 'active' : ''}`}
              onClick={() => setSourceType('telegram')}
            >
              <Send size={14} />
              Telegram Bot Link
            </button>
            <button
              type="button"
              className={`source-tab ${sourceType === 'drive' ? 'active' : ''}`}
              onClick={() => setSourceType('drive')}
            >
              <FolderOpen size={14} />
              Google Drive Link
            </button>
          </div>

          <input
            type="url"
            required
            className="form-control"
            placeholder={
              sourceType === 'telegram'
                ? 'https://t.me/TECNotesArchive/123'
                : 'https://drive.google.com/file/d/...'
            }
            value={link}
            onChange={(e) => setLink(e.target.value)}
          />

          {sourceType === 'telegram' ? (
            <div className="bot-row">
              <a
                href={telegramDeepLink}
                target="_blank"
                rel="noreferrer"
                className="btn btn-outline btn-sm"
              >
                <Send size={14} />
                Open Telegram Bot ({dept} {levelTerm})
                <ExternalLink size={12} />
              </a>
              <span className="helper-note" style={{ marginTop: 0 }}>
                Send your PDF or PPTX to the bot (or paste a public channel link). Private t.me/c/ links will not work.
              </span>
            </div>
          ) : (
            <div className="helper-note warning">
              Drive লিঙ্ক দেওয়ার আগে অবশ্যই শেয়ারিং সেটিংস &ldquo;Anyone with the link (Viewer)&rdquo; করে দেবেন, নাহলে অন্যরা নোট খুলতে পারবে না।
            </div>
          )}
        </div>

        <div className="form-grid" style={{ alignItems: 'end' }}>
          <div className="form-group">
            <label>Published By</label>
            <input
              type="text"
              className="form-control"
              value={publishedBy}
              onChange={(e) => setPublishedBy(e.target.value)}
              placeholder="Admin name"
            />
          </div>

          <div>
            <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
              <Upload size={16} />
              Publish Now
            </button>
          </div>
        </div>
      </form>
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
      if (item.subject !== selectedSubject) return false;
      if (item.kind !== resourceTab) return false;

      if (resourceTab === 'note') {
        return item.targets?.some(
          (t) => t.dept === dept && t.levelTerm === levelTerm
        );
      }

      // CT Questions: match subject (or All Subjects) AND same-term target (or legacy dept+lt)
      const matchesSubject =
        item.subject === selectedSubject || item.subject === 'All Subjects';
      if (!matchesSubject) return false;

      const matchesTarget = item.targets?.length
        ? item.targets.some((t) => t.dept === dept && t.levelTerm === levelTerm)
        : item.dept === dept && item.levelTerm === levelTerm;
      if (!matchesTarget) return false;

      if (campusFilter !== 'ALL' && item.campus !== campusFilter && item.campus !== 'All TEC') return false;
      if (sessionFilter !== 'ALL' && item.session !== sessionFilter) return false;
      if (ctFilter !== 'ALL' && item.ctNumber !== ctFilter && item.ctNumber !== 'CT-1 & CT-2') return false;
      return true;
    });

    // Sort by stars (highest first), then by opens/views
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
    <div>
      <div className="card" style={{ marginBottom: 20 }}>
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
            const noteCount = items.filter(
              (i) =>
                i.kind === 'note' &&
                i.subject === sub &&
                i.targets?.some((t) => t.dept === dept && t.levelTerm === levelTerm)
            ).length;
            const ctCount = items.filter(
              (i) =>
                i.kind === 'ct' &&
                (i.subject === sub || i.subject === 'All Subjects') &&
                (i.targets?.length
                  ? i.targets.some((t) => t.dept === dept && t.levelTerm === levelTerm)
                  : i.dept === dept && i.levelTerm === levelTerm)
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
                  <span>{noteCount} Notes</span>
                  <span>&bull;</span>
                  <span>{ctCount} CT Questions</span>
                </div>
              </button>
            );
          })}
        </div>

        <div className="filter-bar" style={{ justifyContent: 'space-between' }}>
          <div className="source-tabs" style={{ marginBottom: 0 }}>
            <button
              type="button"
              className={`source-tab ${resourceTab === 'note' ? 'active' : ''}`}
              onClick={() => setResourceTab('note')}
            >
              <FileText size={15} />
              Notes
            </button>
            <button
              type="button"
              className={`source-tab ${resourceTab === 'ct' ? 'active' : ''}`}
              onClick={() => setResourceTab('ct')}
            >
              <HelpCircle size={15} />
              CT Questions (CT-1 &amp; CT-2)
            </button>
          </div>

          {resourceTab === 'ct' && (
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
            </div>
          )}
        </div>

        {subjectItems.length === 0 ? (
          <div className="empty-state">
            No {resourceTab === 'note' ? 'notes' : 'CT questions'} found for{' '}
            <strong>{selectedSubject}</strong> yet.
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
                      {item.kind === 'ct' && (
                        <span className="tag tag-amber">
                          {item.ctNumber} &bull; {item.session}
                        </span>
                      )}
                      {isSharedEverywhere && (
                        <span className="tag">
                          Shared ({item.targets.map((t) => `${t.dept} ${t.levelTerm}`).join(', ')})
                        </span>
                      )}
                      {isViewed && (
                        <span className="tag tag-green">
                          ✓ Viewed
                        </span>
                      )}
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
    </div>
  );
}

function ManagePanel({ items, onUpdateStatus, onDelete }) {
  const [editedTitles, setEditedTitles] = useState({});

  return (
    <div className="card">
      <div className="card-header">
        <h2 className="card-title">Admin Moderation Queue</h2>
        <p className="card-subtitle">
          Review student submissions, edit note title or coverage if needed, and approve or delete.
        </p>
      </div>

      {items.length === 0 ? (
        <div className="empty-state">No uploads yet.</div>
      ) : (
        <div className="resource-list">
          {items.map((item) => {
            const currentTitle = editedTitles[item.id] ?? item.title;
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
                      {item.kind === 'ct' ? `${item.ctNumber} (${item.session})` : 'Note'}
                    </span>
                  </h4>
                  <div className="resource-sub">
                    {item.dept} &bull; {item.levelTerm} &bull; {item.subject} &bull; Campus: {item.campus} &bull; By {item.uploader}
                  </div>
                  {item.kind === 'note' && item.status !== 'approved' && (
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
                      placeholder="Edit note title / coverage before approving..."
                    />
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
