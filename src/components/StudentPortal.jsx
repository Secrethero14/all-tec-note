import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Award,
  Building2,
  CheckCircle2,
  ChevronRight,
  ExternalLink,
  Plus,
  Search,
  Star,
  User,
} from 'lucide-react';
import {
  CAMPUSES,
  CURRICULUM,
  DEPARTMENTS,
  LEVEL_TERMS,
  formatSubjectLabel,
} from '../data/curriculum';
import { safeHref } from '../lib/supabase';
import ResourceForm, { RESOURCE_CATEGORIES } from './ResourceForm';
import UserManualPage from './UserManualPage';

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

function getAuthorName(item) {
  if (item.authorName) return item.authorName;
  const raw = item.uploader || 'Student';
  return raw.split('(')[0].trim() || 'Student';
}

function getContributorKey(item) {
  const campus = item.authorCampus || item.campus || '';
  if (item.studentId && campus) {
    return `${campus}::${item.studentId}`;
  }
  return `name::${getAuthorName(item)}`;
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
  const author = params.get('author') || null;
  const campus = params.get('campus') || null;
  const leaderboard = params.get('leaderboard') === '1';
  const guide = params.get('guide') === '1';
  const share = params.get('share') === '1' || Boolean(params.get('link'));
  const shareTab = RESOURCE_CATEGORIES.some((c) => c.id === params.get('tab'))
    ? params.get('tab')
    : null;
  return { cat, dept, lt, sub, author, campus, leaderboard, guide, share, shareTab };
}

function buildPortalUrl({
  cat,
  dept,
  lt,
  sub,
  author,
  campus,
  leaderboard,
  guide,
  share,
  shareTab,
}) {
  const params = new URLSearchParams();
  if (author) {
    params.set('author', author);
  } else if (campus) {
    params.set('campus', campus);
  } else if (leaderboard) {
    params.set('leaderboard', '1');
  } else if (guide) {
    params.set('guide', '1');
  } else if (share) {
    params.set('share', '1');
    if (shareTab) params.set('tab', shareTab);
  } else {
    if (cat) params.set('cat', cat);
    if (dept) params.set('dept', dept);
    if (lt) params.set('lt', lt);
    if (sub) params.set('sub', sub);
  }
  const qs = params.toString();
  return qs ? `${window.location.pathname}?${qs}` : window.location.pathname;
}

export default function StudentPortal({
  items,
  campuses = CAMPUSES,
  remoteContributors = [],
  existingLinks = [],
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
  const [selectedAuthor, setSelectedAuthor] = useState(
    initialSubmitLink ? null : initialRoute.author
  );
  const [selectedCampusView, setSelectedCampusView] = useState(
    initialSubmitLink ? null : initialRoute.campus
  );
  const [showLeaderboard, setShowLeaderboard] = useState(
    initialSubmitLink ? false : initialRoute.leaderboard
  );
  const [showGuide, setShowGuide] = useState(
    initialSubmitLink ? false : initialRoute.guide
  );
  const [leaderboardTab, setLeaderboardTab] = useState('personal');

  // Filters inside Subject view
  const [campusFilter, setCampusFilter] = useState('ALL');
  const [sessionFilter, setSessionFilter] = useState('ALL');
  const [ctFilter, setCtFilter] = useState('ALL');
  const [noteScopeFilter, setNoteScopeFilter] = useState('ALL');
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
    setNoteScopeFilter('ALL');
    setSolveFormatFilter('ALL');
  }, []);

  const navigateTo = useCallback(
    (next) => {
      const state = {
        cat: next.cat ?? null,
        dept: next.dept ?? null,
        lt: next.lt ?? null,
        sub: next.sub ?? null,
        author: next.author ?? null,
        campus: next.campus ?? null,
        leaderboard: Boolean(next.leaderboard),
        guide: Boolean(next.guide),
        share: Boolean(next.share),
        shareTab: next.shareTab ?? (next.share ? next.cat || 'note' : null),
        isPortalStep: true,
      };
      window.history.pushState(state, '', buildPortalUrl(state));
      setSelectedCategory(state.cat);
      setSelectedDept(state.dept);
      setSelectedLT(state.lt);
      setSelectedSubject(state.sub);
      setSelectedAuthor(state.author);
      setSelectedCampusView(state.campus);
      setShowLeaderboard(state.leaderboard);
      setShowGuide(state.guide);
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
      setSelectedAuthor(route.author);
      setSelectedCampusView(route.campus);
      setShowLeaderboard(route.leaderboard);
      setShowGuide(route.guide);
      setShowSubmitModal(route.share);
      if (route.shareTab) setShareTab(route.shareTab);
      resetFilters();
    };
    const onExternalNav = (e) => {
      navigateTo(e.detail || {});
    };
    window.addEventListener('popstate', onPopState);
    window.addEventListener('tec-portal-nav', onExternalNav);
    return () => {
      window.removeEventListener('popstate', onPopState);
      window.removeEventListener('tec-portal-nav', onExternalNav);
    };
  }, [resetFilters, navigateTo]);

  // Top Contributors aggregation (Personal keyed uniquely by Campus + Student ID, plus Campus)
  const contributors = useMemo(() => {
    const map = new Map();
    for (const item of items) {
      const name = getAuthorName(item);
      if (!name || name === 'Student') continue;
      const key = getContributorKey(item);
      const prev = map.get(key) || {
        key,
        name,
        studentId: item.studentId || '',
        campus: item.authorCampus || (item.studentId ? item.campus : ''),
        count: 0,
        stars: 0,
        views: 0,
      };
      prev.count += 1;
      prev.stars += item.stars || 0;
      prev.views += item.views || 0;
      map.set(key, prev);
    }
    return Array.from(map.values()).sort((a, b) => {
      if (b.count !== a.count) return b.count - a.count;
      return b.stars - a.stars;
    });
  }, [items]);

  const contributorProfiles = useMemo(() => {
    const map = new Map();
    for (const p of remoteContributors) {
      if (!p.campus || !p.studentId) continue;
      map.set(`${p.campus}::${p.studentId}`.toLowerCase(), p);
    }
    for (const item of items) {
      const campus = item.authorCampus || (item.studentId ? item.campus : '');
      if (!campus || !item.studentId) continue;
      const key = `${campus}::${item.studentId}`.toLowerCase();
      if (!map.has(key)) {
        map.set(key, {
          campus,
          studentId: item.studentId,
          name: getAuthorName(item),
          session: item.authorSession || '',
          levelTerm: item.authorLT || '',
        });
      }
    }
    return Array.from(map.values());
  }, [items, remoteContributors]);

  const allKnownSessions = useMemo(() => {
    const set = new Set();
    for (const c of campuses) {
      for (const s of c.sessions || []) set.add(s);
    }
    return Array.from(set);
  }, [campuses]);

  const campusStats = useMemo(() => {
    const validCampusNames = new Set(campuses.map((c) => c.name));
    const map = new Map();
    for (const item of items) {
      // Ignore All TEC, Admin Archive, Not specified in campus-specific leaderboard
      if (!item.campus || !validCampusNames.has(item.campus)) continue;
      const prev = map.get(item.campus) || {
        name: item.campus,
        total: 0,
        notes: 0,
        ct: 0,
        solves: 0,
        slides: 0,
        suggestions: 0,
        stars: 0,
      };
      prev.total += 1;
      prev.stars += item.stars || 0;
      if (item.kind === 'note') prev.notes += 1;
      else if (item.kind === 'ct') prev.ct += 1;
      else if (item.kind === 'slide') prev.slides += 1;
      else if (item.kind === 'suggestion' || item.kind === 'suggestion_solve')
        prev.suggestions += 1;
      else prev.solves += 1;
      map.set(item.campus, prev);
    }
    return Array.from(map.values()).sort((a, b) => {
      if (b.total !== a.total) return b.total - a.total;
      return b.stars - a.stars;
    });
  }, [items]);

  // Live Subject & Contributor Search
  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (q.length < 2) return [];
    const matches = [];
    for (const d of DEPARTMENTS) {
      for (const lt of LEVEL_TERMS) {
        for (const sub of CURRICULUM[d.id][lt]) {
          if (formatSubjectLabel(sub).toLowerCase().includes(q)) {
            matches.push({
              type: 'subject',
              dept: d.id,
              deptName: d.name,
              levelTerm: lt,
              subject: sub,
            });
          }
        }
      }
    }
    const authorMatches = contributors
      .filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          (c.studentId && c.studentId.toLowerCase().includes(q))
      )
      .slice(0, 4)
      .map((c) => ({ type: 'author', ...c }));
    return [...authorMatches, ...matches.slice(0, 10)];
  }, [searchQuery, contributors]);

  const handleSelectSearchResult = (res) => {
    if (res.type === 'author') {
      navigateTo({ author: res.key });
      setSearchQuery('');
      return;
    }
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
          selectedCategory === 'suggestion' ||
          selectedCategory === 'suggestion_solve') &&
        campusFilter !== 'ALL' &&
        item.campus !== campusFilter &&
        item.campus !== 'All TEC'
      ) {
        return false;
      }

      if (
        (selectedCategory === 'ct' ||
          selectedCategory === 'ct_solve' ||
          selectedCategory === 'suggestion' ||
          selectedCategory === 'suggestion_solve') &&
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
        selectedCategory === 'note' &&
        noteScopeFilter !== 'ALL' &&
        item.noteScope !== noteScopeFilter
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
    noteScopeFilter,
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

  // Dedicated Full-Page Bengali User Manual (?guide=1)
  if (showGuide) {
    return (
      <UserManualPage
        onBack={() => {
          if (window.history.state?.isPortalStep) {
            window.history.back();
          } else {
            navigateTo({});
          }
        }}
        onGoHome={() => {
          navigateTo({});
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onGoShare={() => {
          navigateTo({ share: true });
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />
    );
  }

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
            <span className="breadcrumb-current">Upload Your Resources</span>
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
          <h2 className="card-title">Upload Your Resources</h2>
          <p className="card-subtitle">
            Select a category below. Submissions appear once approved by an admin.
          </p>
        </div>

        <ResourceForm
          isAdmin={false}
          initialKind={shareTab}
          defaultDept={initialSubmitLink ? initialSubmitDept || '' : ''}
          defaultLT={initialSubmitLink ? initialSubmitLT || '' : ''}
          defaultSubject=""
          defaultLink={initialSubmitLink || ''}
          campuses={campuses}
          existingLinks={existingLinks}
          contributorProfiles={contributorProfiles}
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
          onSubmitItem={async (newItem) => {
            const res = await onSubmitPending(newItem);
            if (res && res.error) return res;
            closeSubmitModal();
            setSubmitSuccess(
              `"${newItem.title}" submitted for review. It will appear once approved.`
            );
            setTimeout(() => setSubmitSuccess(''), 6000);
            return { ok: true };
          }}
        />
      </section>
    );
  }

  // Dedicated Contributor Profile view (?author=PTEC::220115 or ?author=name::Admin)
  if (selectedAuthor) {
    const authorItems = items
      .filter((i) => {
        const key = getContributorKey(i);
        return (
          key.toLowerCase() === selectedAuthor.toLowerCase() ||
          getAuthorName(i).toLowerCase() === selectedAuthor.toLowerCase()
        );
      })
      .sort((a, b) => (b.stars || 0) - (a.stars || 0));
    const displayAuthor = authorItems[0]
      ? getAuthorName(authorItems[0])
      : selectedAuthor.replace(/^name::/, '');
    const displaySub =
      authorItems[0]?.studentId && authorItems[0]?.authorCampus
        ? `${authorItems[0].authorCampus} • ID: ${authorItems[0].studentId}`
        : '';
    const totalAuthorStars = authorItems.reduce(
      (sum, i) => sum + (i.stars || 0),
      0
    );
    const totalAuthorViews = authorItems.reduce(
      (sum, i) => sum + (i.views || 0),
      0
    );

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
            <span className="breadcrumb-current">
              Contributor: {displayAuthor} {displaySub ? `(${displaySub})` : ''}
            </span>
          </div>

          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => {
              if (window.history.state?.isPortalStep) {
                window.history.back();
              } else {
                navigateTo({});
              }
            }}
          >
            <ArrowLeft size={14} />
            Back
          </button>
        </div>

        <div className="card-header">
          <h2 className="card-title">
            <User size={18} style={{ verticalAlign: 'middle', marginRight: 6 }} />
            All Resources by {displayAuthor}
            {displaySub ? ` — ${displaySub}` : ''}
          </h2>
          <p className="card-subtitle">
            {authorItems.length} Uploads &bull; {totalAuthorStars} Stars &bull;{' '}
            {totalAuthorViews} Opens
          </p>
        </div>

        {authorItems.length === 0 ? (
          <div className="empty-state">
            No published uploads found for <strong>{selectedAuthor}</strong> yet.
          </div>
        ) : (
          <div className="resource-list">
            {authorItems.map((item) => {
              const isViewed = viewedIds.includes(item.id);
              const isStarred = starredIds.includes(item.id);
              const catLabel =
                RESOURCE_CATEGORIES.find((c) => c.id === item.kind)?.label ||
                item.kind;

              return (
                <div key={item.id} className="resource-item">
                  <div className="resource-info">
                    <h4>
                      {item.title}
                      <span className="tag">{catLabel}</span>
                      <span className="tag tag-code">
                        {item.dept} &middot; {item.levelTerm} &middot; {item.subject}
                      </span>
                      {isViewed && <span className="tag tag-green">✓ Viewed</span>}
                    </h4>
                    <div className="resource-sub">
                      Campus:{' '}
                      {campuses.some((c) => c.name === item.campus) ? (
                        <button
                          type="button"
                          className="author-link"
                          onClick={() => navigateTo({ campus: item.campus })}
                        >
                          {item.campus}
                        </button>
                      ) : (
                        item.campus
                      )}{' '}
                      &bull; By {item.uploader} &bull; {item.createdAt}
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
                      Open
                      <ExternalLink size={14} />
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    );
  }

  // Dedicated Campus Profile view (?campus=PTEC)
  if (selectedCampusView) {
    const campusItems = items
      .filter((i) => i.campus === selectedCampusView)
      .sort((a, b) => (b.stars || 0) - (a.stars || 0));
    const totalCampusStars = campusItems.reduce(
      (sum, i) => sum + (i.stars || 0),
      0
    );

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
            <span className="breadcrumb-current">Campus: {selectedCampusView}</span>
          </div>

          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => {
              if (window.history.state?.isPortalStep) {
                window.history.back();
              } else {
                navigateTo({});
              }
            }}
          >
            <ArrowLeft size={14} />
            Back
          </button>
        </div>

        <div className="card-header">
          <h2 className="card-title">
            <Building2 size={18} style={{ verticalAlign: 'middle', marginRight: 6 }} />
            All Resources from {selectedCampusView}
          </h2>
          <p className="card-subtitle">
            {campusItems.length} Uploads &bull; {totalCampusStars} Stars
          </p>
        </div>

        {campusItems.length === 0 ? (
          <div className="empty-state">
            No published resources from <strong>{selectedCampusView}</strong> yet.
          </div>
        ) : (
          <div className="resource-list">
            {campusItems.map((item) => {
              const isViewed = viewedIds.includes(item.id);
              const isStarred = starredIds.includes(item.id);
              const catLabel =
                RESOURCE_CATEGORIES.find((c) => c.id === item.kind)?.label ||
                item.kind;

              return (
                <div key={item.id} className="resource-item">
                  <div className="resource-info">
                    <h4>
                      {item.title}
                      <span className="tag">{catLabel}</span>
                      <span className="tag tag-code">
                        {item.dept} &middot; {item.levelTerm} &middot; {item.subject}
                      </span>
                      {isViewed && <span className="tag tag-green">✓ Viewed</span>}
                    </h4>
                    <div className="resource-sub">
                      By{' '}
                      <button
                        type="button"
                        className="author-link"
                        onClick={() =>
                          navigateTo({ author: getContributorKey(item) })
                        }
                      >
                        {item.uploader}
                      </button>{' '}
                      &bull; {item.createdAt}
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
                      Open
                      <ExternalLink size={14} />
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    );
  }

  // Dedicated Top Contributors Leaderboard view (?leaderboard=1)
  if (showLeaderboard) {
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
            <span className="breadcrumb-current">Top Contributors</span>
          </div>

          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => {
              if (window.history.state?.isPortalStep) {
                window.history.back();
              } else {
                navigateTo({});
              }
            }}
          >
            <ArrowLeft size={14} />
            Back
          </button>
        </div>

        <div className="shared-box-header" style={{ marginBottom: 14 }}>
          <div>
            <h2 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Award size={20} style={{ color: 'var(--primary)' }} />
              Top Contributors
            </h2>
            <p className="card-subtitle">
              Select a person or campus to view their uploaded resources.
            </p>
          </div>
          <div className="source-tabs" style={{ marginBottom: 0 }}>
            <button
              type="button"
              className={`source-tab ${leaderboardTab === 'personal' ? 'active' : ''}`}
              onClick={() => setLeaderboardTab('personal')}
            >
              <User size={14} />
              Personal
            </button>
            <button
              type="button"
              className={`source-tab ${leaderboardTab === 'campus' ? 'active' : ''}`}
              onClick={() => setLeaderboardTab('campus')}
            >
              <Building2 size={14} />
              Campus
            </button>
          </div>
        </div>

        {leaderboardTab === 'personal' ? (
          contributors.length === 0 ? (
            <div className="empty-state">
              আপাতত কেউ কন্ট্রিবিউট করেনি। প্রথম কন্ট্রিবিউটর হতে{' '}
              <strong>Upload Your Resources</strong> থেকে নোট বা প্রশ্ন শেয়ার করুন!
            </div>
          ) : (
            <div className="leaderboard-list">
              {contributors.map((c, idx) => (
                <button
                  key={c.key}
                  type="button"
                  className="leaderboard-item"
                  onClick={() => navigateTo({ author: c.key })}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span className="rank-badge">#{idx + 1}</span>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--text)' }}>
                        {c.name}{' '}
                        {c.studentId ? (
                          <span style={{ fontWeight: 400, fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                            ({c.campus} &middot; {c.studentId})
                          </span>
                        ) : null}
                      </div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                        {c.count} Uploads &middot; {c.stars} Stars
                      </div>
                    </div>
                  </div>
                  <ChevronRight size={15} style={{ color: 'var(--text-muted)' }} />
                </button>
              ))}
            </div>
          )
        ) : campusStats.length === 0 ? (
          <div className="empty-state">
            এখনো কোনো ক্যাম্পাস কন্ট্রিবিউট করেনি।
          </div>
        ) : (
          <div className="leaderboard-list">
            {campusStats.map((c, idx) => (
              <button
                key={c.name}
                type="button"
                className="leaderboard-item"
                onClick={() => navigateTo({ campus: c.name })}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span className="rank-badge">#{idx + 1}</span>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--text)' }}>
                      {c.name} ({c.total})
                    </div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                      Notes: {c.notes} &middot; CT: {c.ct} &middot; Solves: {c.solves} &middot; Sugg: {c.suggestions}
                    </div>
                  </div>
                </div>
                <ChevronRight size={15} style={{ color: 'var(--text-muted)' }} />
              </button>
            ))}
          </div>
        )}
      </section>
    );
  }

  return (
    <div>
      {/* Hero + Direct Subject Search */}
      <section className="hero-banner">
        <div className="hero-top">
          <div>
            <h2>All TEC — Textile Engineering College Notes</h2>
            <p>
              Notes, CT Questions, Previous Year Questions &amp; Solves, Lecture Slides &mdash; find everything you need across our website.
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
            Upload Your Resources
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
            placeholder="Search any subject or contributor (e.g. NTF, ACYM, Math-1, Nefaur)..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        {searchResults.length > 0 && (
          <div className="search-results">
            {searchResults.map((res, idx) =>
              res.type === 'author' ? (
                <button
                  key={`author-${res.key}-${idx}`}
                  type="button"
                  className="subject-card"
                  onClick={() => handleSelectSearchResult(res)}
                >
                  <h4>
                    Contributor: {res.name}
                    {res.studentId ? ` (${res.campus} • ${res.studentId})` : ''}
                  </h4>
                  <div className="subject-meta">
                    <span>{res.count} Uploads</span>
                    <span>&bull;</span>
                    <span>{res.stars} Stars</span>
                  </div>
                </button>
              ) : (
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
              )
            )}
          </div>
        )}
      </section>

      {/* Step 1: Category Cards */}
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
                  <Icon size={21} />
                </div>
                <div className="category-body">
                  <h3>{cat.label}</h3>
                  <p>{cat.shortDesc}</p>
                  <span className={`category-count ${count > 0 ? 'has-items' : ''}`}>
                    <span className="category-dot" aria-hidden="true" />
                    {count} Available
                  </span>
                </div>
                <ChevronRight size={17} className="category-arrow" aria-hidden="true" />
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
              {(selectedCategory === 'note' ||
                selectedCategory === 'ct' ||
                selectedCategory === 'ct_solve' ||
                selectedCategory === 'slide' ||
                selectedCategory === 'suggestion' ||
                selectedCategory === 'suggestion_solve' ||
                selectedCategory === 'pyq_solve') && (
                <div className="filter-bar">
                  {selectedCategory === 'note' && (
                    <select
                      className="form-control"
                      style={{ width: 'auto', padding: '6px 10px' }}
                      value={noteScopeFilter}
                      onChange={(e) => setNoteScopeFilter(e.target.value)}
                    >
                      <option value="ALL">All Notes</option>
                      <option value="Full Subject Note">Full Subject Note</option>
                      <option value="Chapter / Topic Note">
                        Chapter / Topic Note
                      </option>
                    </select>
                  )}
                  {(selectedCategory === 'ct' ||
                    selectedCategory === 'ct_solve' ||
                    selectedCategory === 'slide' ||
                    selectedCategory === 'suggestion' ||
                    selectedCategory === 'suggestion_solve') && (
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
                      {campuses.map((c) => (
                        <option key={c.id} value={c.name}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  )}

                  {(selectedCategory === 'ct' ||
                    selectedCategory === 'ct_solve' ||
                    selectedCategory === 'suggestion' ||
                    selectedCategory === 'suggestion_solve') && (
                    <select
                      className="form-control"
                      style={{ width: 'auto', padding: '6px 10px' }}
                      value={sessionFilter}
                      onChange={(e) => setSessionFilter(e.target.value)}
                    >
                      <option value="ALL">All Sessions</option>
                      {allKnownSessions.map(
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
                  one? Click <strong>Upload Your Resources</strong> above!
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
                              {item.sourceType === 'telegram'
                                ? 'Telegram'
                                : 'Google Drive'}
                            </span>
                            {item.subject === 'All Subjects' && (
                              <span className="tag">
                                All Subjects
                              </span>
                            )}
                            {(item.kind === 'ct' || item.kind === 'ct_solve') && (
                              <span className="tag tag-code">
                                {item.ctNumber} &middot; {item.session}
                              </span>
                            )}
                            {(item.kind === 'suggestion' ||
                              item.kind === 'suggestion_solve') &&
                              item.session && (
                                <span className="tag tag-code">
                                  Session {item.session}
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
                            Campus:{' '}
                            {campuses.some((c) => c.name === item.campus) ? (
                              <button
                                type="button"
                                className="author-link"
                                onClick={() =>
                                  navigateTo({ campus: item.campus })
                                }
                              >
                                {item.campus}
                              </button>
                            ) : (
                              item.campus
                            )}{' '}
                            &bull; By{' '}
                            <button
                              type="button"
                              className="author-link"
                              onClick={() =>
                                navigateTo({ author: getContributorKey(item) })
                              }
                            >
                              {item.uploader}
                            </button>{' '}
                            &bull; {item.createdAt}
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
