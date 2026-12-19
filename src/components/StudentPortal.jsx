import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  FileText,
  FolderOpen,
  HelpCircle,
  Layers,
  Plus,
  Search,
  Send,
  Star,
  X,
} from 'lucide-react';
import {
  CAMPUSES,
  CURRICULUM,
  DEPARTMENTS,
  LEVEL_TERMS,
  formatSubjectLabel,
  getSubjectOccurrences,
  getSubjectsByLevelTerm,
} from '../data/curriculum';

function TwoEyesIcon({ size = 17 }) {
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

function targetKey(t) {
  return `${t.dept}::${t.levelTerm}`;
}

export default function StudentPortal({
  items,
  viewedIds,
  starredIds,
  onMarkViewed,
  onToggleStar,
  onSubmitPending,
  initialSubmitLink,
  initialSubmitDept,
  initialSubmitLT,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [dept, setDept] = useState('YE');
  const [levelTerm, setLevelTerm] = useState('L1-T1');

  const subjects = useMemo(
    () => CURRICULUM[dept]?.[levelTerm] || [],
    [dept, levelTerm]
  );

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

  const [showSubmitModal, setShowSubmitModal] = useState(Boolean(initialSubmitLink));
  const [submitSuccess, setSubmitSuccess] = useState('');

  // Search across all 174 department-term-subject entries
  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (q.length < 2) return [];
    const matches = [];
    for (const d of DEPARTMENTS) {
      for (const lt of LEVEL_TERMS) {
        for (const sub of CURRICULUM[d.id][lt]) {
          if (formatSubjectLabel(sub).toLowerCase().includes(q)) {
            matches.push({ dept: d.id, deptName: d.name, levelTerm: lt, subject: sub });
          }
        }
      }
    }
    return matches.slice(0, 12);
  }, [searchQuery]);

  const handleSelectSearchResult = (res) => {
    setDept(res.dept);
    setLevelTerm(res.levelTerm);
    setSelectedSubject(res.subject);
    setSearchQuery('');
  };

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
      {/* Hero + Search */}
      <section className="hero-banner">
        <div className="hero-top">
          <div>
            <h2>Find Notes &amp; CT Questions</h2>
            <p>
              Browse notes, handouts, and CT-1 &amp; CT-2 questions across all 10 TEC campuses.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setShowSubmitModal(true)}
          >
            <Plus size={16} />
            Share a Note or CT
          </button>
        </div>

        {submitSuccess && (
          <div className="alert-success" style={{ marginBottom: 14 }}>
            <CheckCircle2 size={18} />
            <span>{submitSuccess}</span>
          </div>
        )}

        <div className="search-wrap">
          <Search size={17} className="search-icon" />
          <input
            type="text"
            className="search-input"
            placeholder="Search any subject (e.g. Spinning, Natural Textile Fibres, Mathematics)..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        {searchResults.length > 0 && (
          <div className="search-results">
            {searchResults.map((res) => (
              <button
                key={`${res.dept}-${res.levelTerm}-${res.subject}`}
                type="button"
                className="subject-card"
                onClick={() => handleSelectSearchResult(res)}
              >
                <h4>{formatSubjectLabel(res.subject)}</h4>
                <div className="subject-meta">
                  <span>{res.dept}</span>
                  <span>&bull;</span>
                  <span>{res.levelTerm}</span>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Department Selector */}
      <section className="dept-cards">
        {DEPARTMENTS.map((d) => (
          <button
            key={d.id}
            type="button"
            className={`dept-card ${dept === d.id ? 'active' : ''}`}
            onClick={() => setDept(d.id)}
          >
            <div className="dept-card-code">{d.short}</div>
            <div className="dept-card-name">{d.name}</div>
          </button>
        ))}
      </section>

      {/* Level-Term & Subject Explorer */}
      <section className="card">
        <div className="filter-bar">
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
              CT Questions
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
            No {resourceTab === 'note' ? 'notes' : 'CT questions'} uploaded for{' '}
            <strong>{formatSubjectLabel(selectedSubject)}</strong> yet. Have one? Click{' '}
            <strong>Share a Note or CT</strong> above!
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
      </section>

      {showSubmitModal && (
        <StudentSubmitModal
          defaultDept={initialSubmitDept || dept}
          defaultLT={initialSubmitLT || levelTerm}
          defaultSubject={selectedSubject}
          defaultLink={initialSubmitLink || ''}
          onClose={() => setShowSubmitModal(false)}
          onSubmit={(item) => {
            onSubmitPending(item);
            setShowSubmitModal(false);
            setSubmitSuccess(
              `Thanks! "${item.title}" has been sent to the Admin queue for review.`
            );
            setTimeout(() => setSubmitSuccess(''), 6000);
          }}
        />
      )}
    </div>
  );
}

function isPrivateTelegramLink(url) {
  const lower = url.trim().toLowerCase();
  return (
    lower.includes('t.me/c/') ||
    lower.includes('telegram.me/c/') ||
    lower.includes('t.me/+') ||
    lower.includes('telegram.me/+')
  );
}

function StudentSubmitModal({
  defaultDept,
  defaultLT,
  defaultSubject,
  defaultLink,
  onClose,
  onSubmit,
}) {
  const [kind, setKind] = useState('note');
  const [dept, setDept] = useState(defaultDept);
  const [levelTerm, setLevelTerm] = useState(defaultLT);

  // For Note: subjects in selected Level-Term across all 4 depts
  // For CT: All Subjects + subjects in selected Dept + Level-Term
  const availableSubjects = useMemo(() => {
    if (kind === 'note') {
      return getSubjectsByLevelTerm(levelTerm);
    }
    return ['All Subjects', ...(CURRICULUM[dept]?.[levelTerm] || [])];
  }, [kind, dept, levelTerm]);

  const [subject, setSubject] = useState(
    availableSubjects.includes(defaultSubject)
      ? defaultSubject
      : availableSubjects[0] || ''
  );

  useEffect(() => {
    if (!availableSubjects.includes(subject)) {
      setSubject(availableSubjects[0] || '');
    }
  }, [availableSubjects, subject]);

  // For Note: all occurrences across all terms
  // For CT:
  //   - If All Subjects: only departments that share at least 1 subject with (dept, levelTerm) in the SAME levelTerm
  //   - Otherwise: ONLY occurrences in the EXACT SAME Level-Term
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
    if (kind === 'ct') {
      return all.filter((o) => o.levelTerm === levelTerm);
    }
    return all;
  }, [subject, kind, dept, levelTerm]);

  // Default checked targets: all occurrences that match the selected levelTerm (or first occurrence)
  const [selectedTargets, setSelectedTargets] = useState([]);

  useEffect(() => {
    if (kind === 'ct') {
      setSelectedTargets([`${dept}::${levelTerm}`]);
      return;
    }
    if (occurrences.length === 0) {
      setSelectedTargets([]);
      return;
    }
    const matching = occurrences
      .filter((o) => o.levelTerm === levelTerm)
      .map(targetKey);
    setSelectedTargets(
      matching.length > 0 ? matching : [targetKey(occurrences[0])]
    );
  }, [kind, dept, levelTerm, subject, occurrences]);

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
    defaultLink.includes('drive.google.com') ? 'drive' : 'telegram'
  );
  const [link, setLink] = useState(defaultLink);
  const [title, setTitle] = useState('');
  const [uploaderName, setUploaderName] = useState('');
  const [uploaderCampus, setUploaderCampus] = useState('');
  const [uploaderSession, setUploaderSession] = useState('');
  const [uploaderLT, setUploaderLT] = useState('');

  const privateLinkDetected =
    sourceType === 'telegram' && isPrivateTelegramLink(link);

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
      const matching = occurrences
        .filter((o) => o.levelTerm === levelTerm)
        .map(targetKey);
      setSelectedTargets(
        matching.length > 0 ? matching : [targetKey(occurrences[0])]
      );
    } else {
      setSelectedTargets(allKeys);
    }
  };

  const botUsername = (
    import.meta.env.VITE_BOT_USERNAME || 'TECNotesArchiveBot'
  ).replace(/^@/, '');
  const botStartParam =
    kind === 'note'
      ? `${occurrences[0]?.dept || 'YE'}_${levelTerm.replace('-', '_')}`
      : `${dept}_${levelTerm.replace('-', '_')}`;
  const telegramDeepLink = `https://t.me/${botUsername}?start=${botStartParam}`;

  const handleFormSubmit = (e) => {
    e.preventDefault();
    if (!link.trim() || privateLinkDetected) return;

    const campusLabel =
      kind === 'ct' && isAllTec ? 'All TEC' : selectedCampus.name;
    const finalTitle =
      kind === 'ct'
        ? `${subject} • ${ctNumber} (${session})`
        : title.trim() || `${subject} Note`;

    const resolvedTargets = selectedTargets.map((key) => {
      const [d, lt] = key.split('::');
      return { dept: d, levelTerm: lt };
    });

    const primaryDept =
      kind === 'note' ? resolvedTargets[0]?.dept || 'YE' : dept;
    const primaryLT =
      kind === 'note' ? resolvedTargets[0]?.levelTerm || levelTerm : levelTerm;

    const uploaderExtra =
      kind === 'note'
        ? [uploaderSession, uploaderLT].filter(Boolean).join(' • ')
        : [uploaderCampus].filter(Boolean).join(' • ');
    const finalUploader = uploaderName.trim()
      ? uploaderExtra
        ? `${uploaderName.trim()} (${uploaderExtra})`
        : uploaderName.trim()
      : uploaderExtra
      ? `Student (${uploaderExtra})`
      : 'Student';

    onSubmit({
      id: `item-${Date.now()}`,
      kind,
      dept: primaryDept,
      levelTerm: primaryLT,
      subject,
      title: finalTitle,
      sourceType,
      link: link.trim(),
      campus: campusLabel,
      session: kind === 'ct' ? session : undefined,
      ctNumber: kind === 'ct' ? ctNumber : undefined,
      uploader: finalUploader,
      targets: resolvedTargets,
      status: 'pending',
      views: 0,
      stars: 0,
      createdAt: new Date().toISOString().slice(0, 10),
    });
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h3 className="card-title">Share a Note or CT Question</h3>
            <p className="card-subtitle">
              Your submission will appear after Admin review.
            </p>
          </div>
          <button type="button" className="modal-close" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="source-tabs" style={{ marginBottom: 16 }}>
          <button
            type="button"
            className={`source-tab ${kind === 'note' ? 'active' : ''}`}
            onClick={() => setKind('note')}
          >
            <FileText size={14} />
            Share Note
          </button>
          <button
            type="button"
            className={`source-tab ${kind === 'ct' ? 'active' : ''}`}
            onClick={() => setKind('ct')}
          >
            <HelpCircle size={14} />
            Share CT Question
          </button>
        </div>

        <form onSubmit={handleFormSubmit}>
          {/* Section 1: Subject & Target */}
          <div className="form-section">
            <div className="form-section-title">
              1. {kind === 'note' ? 'Select Subject & Target' : 'Select Question Details'}
            </div>

            <div className="form-grid">
              {kind === 'ct' && (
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
              )}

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
                style={{ marginTop: 0, marginBottom: 14, color: '#16a34a', fontWeight: 500 }}
              >
                ✓ Auto-selected:{' '}
                {DEPARTMENTS.find((d) => d.id === occurrences[0].dept)?.name || occurrences[0].dept}{' '}
                ({occurrences[0].dept} &bull; {occurrences[0].levelTerm})
              </div>
            )}

            {occurrences.length > 1 && (
              <div className="shared-box" style={{ marginBottom: 14 }}>
                <div className="shared-box-header">
                  <h4>
                    <Layers size={15} color="#2563eb" />
                    {kind === 'note'
                      ? 'এই নোটটি কোন কোন ডিপার্টমেন্ট ও টার্মের জন্য উপযোগী?'
                      : `একই টার্মের (${levelTerm}) অন্য ডিপার্টমেন্টেও সেম প্রশ্ন হলে টিক দিন:`}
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
                    <span>Select All (সবার জন্য উপযোগী)</span>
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

            {kind === 'note' ? (
              <div className="form-group">
                <label>Title (নোটটি কতটুকু কভার করেছে?)</label>
                <input
                  type="text"
                  required
                  className="form-control"
                  placeholder={`e.g. ${subject} Chapter 1-3 Handnote`}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>
            ) : (
              <div className="form-grid" style={{ marginBottom: 0 }}>
                <div className="form-group">
                  <label>Question Campus</label>
                  <label className="checkbox-row" style={{ padding: '4px 2px', marginBottom: 4 }}>
                    <input
                      type="checkbox"
                      checked={isAllTec}
                      onChange={(e) => setIsAllTec(e.target.checked)}
                    />
                    <span>All TEC (সব ক্যাম্পাস একসাথে)</span>
                  </label>
                  <select
                    className="form-control"
                    value={campusId}
                    disabled={isAllTec}
                    onChange={(e) => setCampusId(e.target.value)}
                  >
                    {CAMPUSES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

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
              </div>
            )}
          </div>

          {/* Section 2: Resource Link & Instructions */}
          <div className="form-section">
            <div className="form-section-title">2. Add File Link</div>

            <div className="source-tabs">
              <button
                type="button"
                className={`source-tab ${sourceType === 'telegram' ? 'active' : ''}`}
                onClick={() => setSourceType('telegram')}
              >
                <Send size={14} />
                Telegram Link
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

            {sourceType === 'telegram' ? (
              <div style={{ marginBottom: 10 }}>
                <p className="helper-note" style={{ marginTop: 0, marginBottom: 8 }}>
                  আপনি যে নোটটি শেয়ার করতে চাচ্ছেন, সেটি কোনো পাবলিক টেলিগ্রাম চ্যানেল বা গ্রুপে থাকলে তার লিংক কপি করে নিচে পেস্ট করুন। অথবা আমাদের বটে <strong>PDF বা PPTX</strong> ফাইল পাঠিয়ে/ফরওয়ার্ড করে পাওয়া লিংকটি এখানে বসান। (সরাসরি ছবি নয়, ছবিগুলোকে PDF বানিয়ে আপলোড করুন।)
                </p>
                <a
                  href={telegramDeepLink}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-outline btn-sm"
                >
                  <Send size={14} />
                  Open Telegram Bot
                  <ExternalLink size={12} />
                </a>
              </div>
            ) : (
              <div className="helper-note warning" style={{ marginTop: 0, marginBottom: 10 }}>
                Google Drive-এ ফাইল আপলোড করে &ldquo;Anyone with the link (Viewer)&rdquo; দিয়ে লিংকটি নিচে পেস্ট করুন, নাহলে অন্যরা নোট খুলতে পারবে না।
              </div>
            )}

            <input
              type="url"
              required
              className="form-control"
              placeholder={
                sourceType === 'telegram'
                  ? 'লিংক পেস্ট করুন (e.g. https://t.me/alltecnote/12)'
                  : 'Drive লিংক পেস্ট করুন (e.g. https://drive.google.com/...)'
              }
              value={link}
              onChange={(e) => setLink(e.target.value)}
            />

            {privateLinkDetected && (
              <div className="alert-danger">
                লিংকে <code>t.me/c/</code> থাকলে বুঝতে হবে ওটি প্রাইভেট গ্রুপ বা চ্যানেলের লিংক—ওই গ্রুপের মেম্বাররা ছাড়া কেউ এটি দেখতে পারবে না! দয়া করে ওপরে <strong>Open Telegram Bot</strong>-এ গিয়ে ফাইলটি ফরওয়ার্ড বা আপলোড করুন, তারপর বটের দেওয়া পাবলিক লিংকটি এখানে বসান।
              </div>
            )}
          </div>

          {/* Section 3: Uploader Identity */}
          <div className="form-section" style={{ marginBottom: 16 }}>
            <div className="form-section-title">3. Your Info</div>

            <div className="form-grid" style={{ marginBottom: 0 }}>
              <div className="form-group">
                <label>Your Name (Optional)</label>
                <input
                  type="text"
                  className="form-control"
                  value={uploaderName}
                  onChange={(e) => setUploaderName(e.target.value)}
                  placeholder="e.g. Rahim"
                />
              </div>

              {kind === 'note' ? (
                <>
                  <div className="form-group">
                    <label>Your Campus</label>
                    <select
                      className="form-control"
                      value={campusId}
                      onChange={(e) => setCampusId(e.target.value)}
                    >
                      {CAMPUSES.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group">
                    <label>Your Session / Batch (Optional)</label>
                    <select
                      className="form-control"
                      value={uploaderSession}
                      onChange={(e) => setUploaderSession(e.target.value)}
                    >
                      <option value="">Select Session</option>
                      {selectedCampus.sessions.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group">
                    <label>Your Level &amp; Term (Optional)</label>
                    <select
                      className="form-control"
                      value={uploaderLT}
                      onChange={(e) => setUploaderLT(e.target.value)}
                    >
                      <option value="">Select Level-Term</option>
                      {LEVEL_TERMS.map((lt) => (
                        <option key={lt} value={lt}>
                          {lt}
                        </option>
                      ))}
                    </select>
                  </div>
                </>
              ) : (
                <div className="form-group">
                  <label>Your Campus (Optional)</label>
                  <select
                    className="form-control"
                    value={uploaderCampus}
                    onChange={(e) => setUploaderCampus(e.target.value)}
                  >
                    <option value="">Select Campus</option>
                    {CAMPUSES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          </div>

          <button
            type="submit"
            disabled={privateLinkDetected}
            className="btn btn-primary"
            style={{
              width: '100%',
              opacity: privateLinkDetected ? 0.5 : 1,
              cursor: privateLinkDetected ? 'not-allowed' : 'pointer',
            }}
          >
            Submit for Review
          </button>
        </form>
      </div>
    </div>
  );
}
