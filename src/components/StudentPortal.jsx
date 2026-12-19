import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronRight,
  ExternalLink,
  Plus,
  Search,
  Star,
} from 'lucide-react';
import {
  CAMPUSES,
  CURRICULUM,
  DEPARTMENTS,
  LEVEL_TERMS,
  formatSubjectLabel,
} from '../data/curriculum';
import ResourceForm, { RESOURCE_CATEGORIES } from './ResourceForm';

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

export function itemMatchesSlot(item, kind, dept, levelTerm, subject) {
  if (item.kind !== kind) return false;

  const matchesSubject =
    item.subject === subject ||
    (kind === 'ct' && item.subject === 'All Subjects');
  if (!matchesSubject) return false;

  if (item.targets?.length) {
    return item.targets.some((t) => t.dept === dept && t.levelTerm === levelTerm);
  }
  return item.dept === dept && item.levelTerm === levelTerm;
}

export function itemMatchesDeptTerm(item, kind, dept, levelTerm) {
  if (item.kind !== kind) return false;
  if (item.targets?.length) {
    return item.targets.some((t) => t.dept === dept && t.levelTerm === levelTerm);
  }
  return item.dept === dept && item.levelTerm === levelTerm;
}

export function itemMatchesDept(item, kind, dept) {
  if (item.kind !== kind) return false;
  if (item.targets?.length) {
    return item.targets.some((t) => t.dept === dept);
  }
  return item.dept === dept;
}

function readPortalFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const cat = RESOURCE_CATEGORIES.some((c) => c.id === params.get('cat'))
    ? params.get('cat')
    : null;
  const dept = DEPARTMENTS.some((d) => d.id === params.get('dept'))
    ? params.get('dept')
    : null;
  const lt = LEVEL_TERMS.includes(params.get('lt')) ? params.get('lt') : null;
  const sub = params.get('sub') || null;
  const share = params.get('share') === '1' || Boolean(params.get('link'));
  const shareTab = RESOURCE_CATEGORIES.some((c) => c.id === params.get('tab'))
    ? params.get('tab')
    : null;
  return { cat, dept, lt, sub, share, shareTab };
}

function buildPortalUrl({ cat, dept, lt, sub, share, shareTab }) {
  const params = new URLSearchParams();
  if (cat) params.set('cat', cat);
  if (dept) params.set('dept', dept);
  if (lt) params.set('lt', lt);
  if (sub) params.set('sub', sub);
  if (share) {
    params.set('share', '1');
    if (shareTab) params.set('tab', shareTab);
  }
  const qs = params.toString();
  return qs ? `${window.location.pathname}?${qs}` : window.location.pathname;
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

  // Step-by-step Card-inside-Card state (synced with browser history for mobile Back button)
  const initialRoute = useMemo(() => readPortalFromUrl(), []);
  const [selectedCategory, setSelectedCategory] = useState(
    initialSubmitLink ? null : initialRoute.cat
  );
  const [selectedDept, setSelectedDept] = useState(
    initialSubmitLink ? null : initialRoute.dept
  );
  const [selectedLT, setSelectedLT] = useState(
    initialSubmitLink ? null : initialRoute.lt
  );
  const [selectedSubject, setSelectedSubject] = useState(
    initialSubmitLink ? null : initialRoute.sub
  );

  // Filters inside Subject view
  const [campusFilter, setCampusFilter] = useState('ALL');
  const [sessionFilter, setSessionFilter] = useState('ALL');
  const [ctFilter, setCtFilter] = useState('ALL');
  const [solveFormatFilter, setSolveFormatFilter] = useState('ALL');

  const [showSubmitModal, setShowSubmitModal] = useState(
    Boolean(initialSubmitLink) || initialRoute.share
  );
  const [shareTab, setShareTab] = useState(
    initialRoute.shareTab || initialRoute.cat || 'note'
  );
  const [submitSuccess, setSubmitSuccess] = useState('');

  const resetFilters = useCallback(() => {
    setCampusFilter('ALL');
    setSessionFilter('ALL');
    setCtFilter('ALL');
    setSolveFormatFilter('ALL');
  }, []);

  const navigateTo = useCallback(
    (next) => {
      const state = {
        cat: next.cat ?? null,
        dept: next.dept ?? null,
        lt: next.lt ?? null,
        sub: next.sub ?? null,
        share: Boolean(next.share),
        shareTab: next.shareTab ?? (next.share ? next.cat || 'note' : null),
        isPortalStep: true,
      };
      window.history.pushState(state, '', buildPortalUrl(state));
      setSelectedCategory(state.cat);
      setSelectedDept(state.dept);
      setSelectedLT(state.lt);
      setSelectedSubject(state.sub);
      setShowSubmitModal(state.share);
      if (state.shareTab) setShareTab(state.shareTab);
      resetFilters();
    },
    [resetFilters]
  );

  // Handle mobile hardware/gesture Back button & browser Back/Forward
  useEffect(() => {
    const onPopState = () => {
      const params = new URLSearchParams(window.location.search);
      if (params.get('admin') === '1') return;
      const route = readPortalFromUrl();
      setSelectedCategory(route.cat);
      setSelectedDept(route.dept);
      setSelectedLT(route.lt);
      setSelectedSubject(route.sub);
      setShowSubmitModal(route.share);
      if (route.shareTab) setShareTab(route.shareTab);
      resetFilters();
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [resetFilters]);

  // Live Subject Search across all 4 departments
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
    navigateTo({
      cat: selectedCategory || 'note',
      dept: res.dept,
      lt: res.levelTerm,
      sub: res.subject,
      share: false,
    });
    setSearchQuery('');
  };

  const activeCategoryObj = useMemo(
    () => RESOURCE_CATEGORIES.find((c) => c.id === selectedCategory) || null,
    [selectedCategory]
  );

  const activeDeptObj = useMemo(
    () => DEPARTMENTS.find((d) => d.id === selectedDept) || null,
    [selectedDept]
  );

  const subjectItems = useMemo(() => {
    if (!selectedCategory || !selectedDept || !selectedLT || !selectedSubject) {
      return [];
    }
    const filtered = items.filter((item) => {
      if (
        !itemMatchesSlot(
          item,
          selectedCategory,
          selectedDept,
          selectedLT,
          selectedSubject
        )
      ) {
        return false;
      }

      if (
        (selectedCategory === 'ct' ||
          selectedCategory === 'ct_solve' ||
          selectedCategory === 'slide' ||
          selectedCategory === 'suggestion') &&
        campusFilter !== 'ALL' &&
        item.campus !== campusFilter &&
        item.campus !== 'All TEC'
      ) {
        return false;
      }

      if (
        (selectedCategory === 'ct' ||
          selectedCategory === 'ct_solve' ||
          selectedCategory === 'suggestion') &&
        sessionFilter !== 'ALL' &&
        item.session !== sessionFilter
      ) {
        return false;
      }

      if (
        (selectedCategory === 'ct' || selectedCategory === 'ct_solve') &&
        ctFilter !== 'ALL' &&
        item.ctNumber !== ctFilter &&
        item.ctNumber !== 'CT-1 & CT-2'
      ) {
        return false;
      }

      if (
        selectedCategory === 'pyq_solve' &&
        solveFormatFilter !== 'ALL' &&
        item.solveFormat !== solveFormatFilter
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
    selectedCategory,
    selectedDept,
    selectedLT,
    selectedSubject,
    campusFilter,
    sessionFilter,
    ctFilter,
    solveFormatFilter,
  ]);

  const handleBackOneStep = () => {
    if (window.history.state?.isPortalStep) {
      window.history.back();
      return;
    }
    if (selectedSubject) {
      navigateTo({ cat: selectedCategory, dept: selectedDept, lt: selectedLT });
    } else if (selectedLT) {
      navigateTo({ cat: selectedCategory, dept: selectedDept });
    } else if (selectedDept) {
      navigateTo({ cat: selectedCategory });
    } else if (selectedCategory) {
      navigateTo({});
    }
  };

  const closeSubmitModal = () => {
    if (window.history.state?.isPortalStep && window.history.state?.share) {
      window.history.back();
      return;
    }
    const clean = {
      cat: selectedCategory,
      dept: selectedDept,
      lt: selectedLT,
      sub: selectedSubject,
      share: false,
    };
    window.history.replaceState(clean, '', buildPortalUrl(clean));
    setShowSubmitModal(false);
  };

  // Dedicated full-page "Share Your Resources" view
  if (showSubmitModal) {
    return (
      <section className="card">
        <div className="breadcrumb-bar">
          <div className="breadcrumb-trail">
            <button
              type="button"
              className="breadcrumb-link"
              onClick={() => navigateTo({})}
            >
              Home
            </button>
            <ChevronRight size={14} />
            <span className="breadcrumb-current">Share Your Resources</span>
          </div>

          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={closeSubmitModal}
          >
            <ArrowLeft size={14} />
            Back
          </button>
        </div>

        <div className="card-header">
          <h2 className="card-title">Share Your Resources</h2>
          <p className="card-subtitle">
            Choose what you want to share — your submission appears after Admin review.
          </p>
        </div>

        <ResourceForm
          isAdmin={false}
          initialKind={shareTab}
          defaultDept={initialSubmitLink ? initialSubmitDept || '' : ''}
          defaultLT={initialSubmitLink ? initialSubmitLT || '' : ''}
          defaultSubject=""
          defaultLink={initialSubmitLink || ''}
          onKindChange={(newKind) => {
            setShareTab(newKind);
            const updated = {
              cat: selectedCategory,
              dept: selectedDept,
              lt: selectedLT,
              sub: selectedSubject,
              share: true,
              shareTab: newKind,
              isPortalStep: true,
            };
            window.history.replaceState(updated, '', buildPortalUrl(updated));
          }}
          onSubmitItem={(newItem) => {
            onSubmitPending(newItem);
            closeSubmitModal();
            setSubmitSuccess(
              `Thanks! "${newItem.title}" has been sent to the Admin queue for review.`
            );
            setTimeout(() => setSubmitSuccess(''), 6000);
          }}
        />
      </section>
    );
  }

  return (
    <div>
      {/* Hero + Direct Subject Search */}
      <section className="hero-banner">
        <div className="hero-top">
          <div>
            <h2>TEC Academic Resources</h2>
            <p>
              Notes, CT Questions, PYQ Solves, CT Solves, Teacher&apos;s Slides &amp; Suggestions across 10 TEC Campuses.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() =>
              navigateTo({
                cat: selectedCategory,
                dept: selectedDept,
                lt: selectedLT,
                sub: selectedSubject,
                share: true,
              })
            }
          >
            <Plus size={16} />
            Share Your Resources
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
            placeholder="Search any subject directly (e.g. NTF, Spinning, ACYM, Math-1)..."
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

      {/* Step 1: 6 Category Cards */}
      {!selectedCategory && (
        <section className="category-grid">
          {RESOURCE_CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            const count = items.filter((i) => i.kind === cat.id).length;
            return (
              <button
                key={cat.id}
                type="button"
                className="category-card"
                onClick={() => {
                  navigateTo({ cat: cat.id });
                }}
              >
                <div className="category-icon">
                  <Icon size={22} />
                </div>
                <div>
                  <h3>{cat.label}</h3>
                  <p>{cat.shortDesc}</p>
                  <span className="category-count">{count} Available</span>
                </div>
              </button>
            );
          })}
        </section>
      )}

      {/* Steps 2 to 5: Inside Selected Category */}
      {selectedCategory && (
        <section className="card">
          {/* Breadcrumb & Back */}
          <div className="breadcrumb-bar">
            <div className="breadcrumb-trail">
              <button
                type="button"
                className="breadcrumb-link"
                onClick={() => navigateTo({})}
              >
                Home
              </button>
              <ChevronRight size={14} />
              <button
                type="button"
                className={selectedDept ? 'breadcrumb-link' : 'breadcrumb-current'}
                style={
                  !selectedDept
                    ? { border: 'none', background: 'transparent' }
                    : undefined
                }
                onClick={() => navigateTo({ cat: selectedCategory })}
              >
                {activeCategoryObj?.label}
              </button>
              {activeDeptObj && (
                <>
                  <ChevronRight size={14} />
                  <button
                    type="button"
                    className={selectedLT ? 'breadcrumb-link' : 'breadcrumb-current'}
                    style={
                      !selectedLT
                        ? { border: 'none', background: 'transparent' }
                        : undefined
                    }
                    onClick={() =>
                      navigateTo({ cat: selectedCategory, dept: selectedDept })
                    }
                  >
                    {activeDeptObj.short}
                  </button>
                </>
              )}
              {selectedLT && (
                <>
                  <ChevronRight size={14} />
                  <button
                    type="button"
                    className={selectedSubject ? 'breadcrumb-link' : 'breadcrumb-current'}
                    style={
                      !selectedSubject
                        ? { border: 'none', background: 'transparent' }
                        : undefined
                    }
                    onClick={() =>
                      navigateTo({
                        cat: selectedCategory,
                        dept: selectedDept,
                        lt: selectedLT,
                      })
                    }
                  >
                    {selectedLT}
                  </button>
                </>
              )}
              {selectedSubject && (
                <>
                  <ChevronRight size={14} />
                  <span className="breadcrumb-current">
                    {formatSubjectLabel(selectedSubject)}
                  </span>
                </>
              )}
            </div>

            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={handleBackOneStep}
            >
              <ArrowLeft size={14} />
              Back
            </button>
          </div>

          {/* Step 2: Department Cards */}
          {!selectedDept && (
            <div>
              <h3 className="card-title" style={{ marginBottom: 4 }}>
                Select Department ({activeCategoryObj?.label})
              </h3>
              <p className="card-subtitle" style={{ marginBottom: 16 }}>
                Choose your department to browse {activeCategoryObj?.label}.
              </p>
              <div className="dept-cards" style={{ marginBottom: 0 }}>
                {DEPARTMENTS.map((d) => {
                  const count = items.filter((i) =>
                    itemMatchesDept(i, selectedCategory, d.id)
                  ).length;
                  return (
                    <button
                      key={d.id}
                      type="button"
                      className="dept-card"
                      onClick={() =>
                        navigateTo({ cat: selectedCategory, dept: d.id })
                      }
                    >
                      <div className="dept-card-code">{d.short}</div>
                      <div className="dept-card-name">{d.name}</div>
                      <div className="subject-meta" style={{ marginTop: 6 }}>
                        <span>{count} {activeCategoryObj?.label}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Step 3: Level & Term Cards */}
          {selectedDept && !selectedLT && (
            <div>
              <h3 className="card-title" style={{ marginBottom: 4 }}>
                Select Level &amp; Term ({activeDeptObj?.short})
              </h3>
              <p className="card-subtitle" style={{ marginBottom: 16 }}>
                Choose a semester to see subjects for {activeCategoryObj?.label}.
              </p>
              <div className="lt-grid">
                {LEVEL_TERMS.map((lt) => {
                  const subCount = (CURRICULUM[selectedDept]?.[lt] || []).length;
                  const itemCount = items.filter((i) =>
                    itemMatchesDeptTerm(i, selectedCategory, selectedDept, lt)
                  ).length;
                  return (
                    <button
                      key={lt}
                      type="button"
                      className="lt-card"
                      onClick={() =>
                        navigateTo({
                          cat: selectedCategory,
                          dept: selectedDept,
                          lt,
                        })
                      }
                    >
                      <h4>{lt}</h4>
                      <span>
                        {subCount} Subjects &bull; {itemCount} Items
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Step 4: Subject Cards */}
          {selectedDept && selectedLT && !selectedSubject && (
            <div>
              <h3 className="card-title" style={{ marginBottom: 4 }}>
                Select Subject ({activeDeptObj?.short} &bull; {selectedLT})
              </h3>
              <p className="card-subtitle" style={{ marginBottom: 16 }}>
                Showing {activeCategoryObj?.label} count for each subject.
              </p>
              <div className="subject-grid" style={{ marginBottom: 0 }}>
                {(CURRICULUM[selectedDept]?.[selectedLT] || []).map((sub) => {
                  const count = items.filter((i) =>
                    itemMatchesSlot(
                      i,
                      selectedCategory,
                      selectedDept,
                      selectedLT,
                      sub
                    )
                  ).length;

                  return (
                    <button
                      key={sub}
                      type="button"
                      className="subject-card"
                      onClick={() =>
                        navigateTo({
                          cat: selectedCategory,
                          dept: selectedDept,
                          lt: selectedLT,
                          sub,
                        })
                      }
                    >
                      <h4>{formatSubjectLabel(sub)}</h4>
                      <div className="subject-meta">
                        <span>
                          {count} {activeCategoryObj?.label}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Step 5: Subject Resource List + Category Switcher + Filters */}
          {selectedDept && selectedLT && selectedSubject && (
            <div>
              <div
                className="source-tabs"
                style={{ marginBottom: 16, flexWrap: 'wrap' }}
              >
                {RESOURCE_CATEGORIES.map((cat) => {
                  const Icon = cat.icon;
                  const count = items.filter((i) =>
                    itemMatchesSlot(
                      i,
                      cat.id,
                      selectedDept,
                      selectedLT,
                      selectedSubject
                    )
                  ).length;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      className={`source-tab ${
                        selectedCategory === cat.id ? 'active' : ''
                      }`}
                      onClick={() => {
                        navigateTo({
                          cat: cat.id,
                          dept: selectedDept,
                          lt: selectedLT,
                          sub: selectedSubject,
                        });
                      }}
                    >
                      <Icon size={14} />
                      {cat.label} ({count})
                    </button>
                  );
                })}
              </div>

              {/* Category-specific Filters */}
              {(selectedCategory === 'ct' ||
                selectedCategory === 'ct_solve' ||
                selectedCategory === 'slide' ||
                selectedCategory === 'suggestion' ||
                selectedCategory === 'pyq_solve') && (
                <div className="filter-bar">
                  {(selectedCategory === 'ct' ||
                    selectedCategory === 'ct_solve' ||
                    selectedCategory === 'slide' ||
                    selectedCategory === 'suggestion') && (
                    <select
                      className="form-control"
                      style={{ width: 'auto', padding: '6px 10px' }}
                      value={campusFilter}
                      onChange={(e) => setCampusFilter(e.target.value)}
                    >
                      <option value="ALL">All Campuses</option>
                      {(selectedCategory === 'ct' ||
                        selectedCategory === 'ct_solve') && (
                        <option value="All TEC">All TEC (Combined)</option>
                      )}
                      {CAMPUSES.map((c) => (
                        <option key={c.id} value={c.name}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  )}

                  {(selectedCategory === 'ct' ||
                    selectedCategory === 'ct_solve' ||
                    selectedCategory === 'suggestion') && (
                    <select
                      className="form-control"
                      style={{ width: 'auto', padding: '6px 10px' }}
                      value={sessionFilter}
                      onChange={(e) => setSessionFilter(e.target.value)}
                    >
                      <option value="ALL">All Sessions</option>
                      {['21-22', '22-23', '23-24', '24-25', '25-26'].map(
                        (s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        )
                      )}
                    </select>
                  )}

                  {(selectedCategory === 'ct' ||
                    selectedCategory === 'ct_solve') && (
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

                  {selectedCategory === 'pyq_solve' && (
                    <select
                      className="form-control"
                      style={{ width: 'auto', padding: '6px 10px' }}
                      value={solveFormatFilter}
                      onChange={(e) => setSolveFormatFilter(e.target.value)}
                    >
                      <option value="ALL">All Solve Types</option>
                      <option value="Year-wise Solve">Year-wise Solve</option>
                      <option value="Chapter-wise Solve">
                        Chapter-wise Solve
                      </option>
                      <option value="Topic-wise / Other">
                        Topic-wise / Other
                      </option>
                    </select>
                  )}
                </div>
              )}

              {subjectItems.length === 0 ? (
                <div className="empty-state">
                  No {activeCategoryObj?.label.toLowerCase()} found for{' '}
                  <strong>{formatSubjectLabel(selectedSubject)}</strong> yet. Have
                  one? Click <strong>Share Your Resources</strong> above!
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
                              {item.sourceType === 'telegram'
                                ? 'Telegram'
                                : 'Google Drive'}
                            </span>
                            {item.subject === 'All Subjects' && (
                              <span className="tag tag-purple">
                                All Subjects Pack
                              </span>
                            )}
                            {(item.kind === 'ct' || item.kind === 'ct_solve') && (
                              <span className="tag tag-amber">
                                {item.ctNumber} &bull; {item.session}
                              </span>
                            )}
                            {item.kind === 'suggestion' && item.session && (
                              <span className="tag tag-amber">
                                Session {item.session}
                              </span>
                            )}
                            {item.kind === 'pyq_solve' && item.solveFormat && (
                              <span className="tag tag-teal">
                                {item.solveFormat}
                                {item.solvedUpTo ? ` • ${item.solvedUpTo}` : ''}
                              </span>
                            )}
                            {isSharedEverywhere && (
                              <span className="tag">
                                Shared (
                                {item.targets
                                  .map((t) => `${t.dept} ${t.levelTerm}`)
                                  .join(', ')}
                                )
                              </span>
                            )}
                            {isViewed && (
                              <span className="tag tag-green">✓ Viewed</span>
                            )}
                          </h4>
                          <div className="resource-sub">
                            Campus: {item.campus} &bull; By {item.uploader} &bull;{' '}
                            {item.createdAt}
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
                            Open{' '}
                            {item.sourceType === 'telegram'
                              ? 'Telegram'
                              : 'Drive'}
                            <ExternalLink size={14} />
                          </a>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
