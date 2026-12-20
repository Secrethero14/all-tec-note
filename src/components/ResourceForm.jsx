import { useEffect, useMemo, useState } from 'react';
import {
  BookCheck,
  CheckCircle,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  HelpCircle,
  Layers,
  Lightbulb,
  Presentation,
  Send,
  Upload,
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

export const RESOURCE_CATEGORIES = [
  {
    id: 'note',
    label: 'Notes',
    shortDesc: 'Handnotes & personal study sheets',
    icon: FileText,
  },
  {
    id: 'ct',
    label: 'CT Questions',
    shortDesc: 'CT-1 & CT-2 question papers',
    icon: HelpCircle,
  },
  {
    id: 'pyq_solve',
    label: 'Previous Year Solve',
    shortDesc: 'Year-wise & chapter-wise PYQ solves',
    icon: BookCheck,
  },
  {
    id: 'ct_solve',
    label: 'CT Solve',
    shortDesc: 'Full & math solutions for CTs',
    icon: FileSpreadsheet,
  },
  {
    id: 'slide',
    label: "Teacher's Slides",
    shortDesc: 'Campus lecture slides, PPTX & PDFs',
    icon: Presentation,
  },
  {
    id: 'suggestion',
    label: 'Suggestions',
    shortDesc: 'Campus & session exam suggestions',
    icon: Lightbulb,
  },
  {
    id: 'suggestion_solve',
    label: 'Suggestion Solve',
    shortDesc: 'Solutions for exam suggestions',
    icon: CheckCircle,
  },
];

const UPLOAD_TAB_ORDER = [
  'note',
  'pyq_solve',
  'ct',
  'ct_solve',
  'suggestion',
  'suggestion_solve',
  'slide',
];

const SOLVE_FORMATS = [
  'Year-wise Solve',
  'Chapter-wise Solve',
  'Topic-wise / Other',
];

const MY_PROFILE_KEY = 'tec_notes_my_profile_v1';

function loadSavedProfile() {
  try {
    const raw = localStorage.getItem(MY_PROFILE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore
  }
  return null;
}

function targetKey(t) {
  return `${t.dept}::${t.levelTerm}`;
}

export function isPrivateTelegramLink(url) {
  const lower = url.trim().toLowerCase();
  return (
    lower.includes('t.me/c/') ||
    lower.includes('telegram.me/c/') ||
    lower.includes('t.me/+') ||
    lower.includes('telegram.me/+')
  );
}

export function normalizeLink(url) {
  return url.trim().replace(/\/+$/, '').toLowerCase();
}

export default function ResourceForm({
  isAdmin = false,
  initialKind = 'note',
  lockKind = false,
  defaultDept = '',
  defaultLT = '',
  defaultSubject = '',
  defaultLink = '',
  campuses = CAMPUSES,
  existingLinks = [],
  contributorProfiles = [],
  onKindChange,
  onSubmitItem,
}) {
  const [kind, setKind] = useState(initialKind);
  useEffect(() => {
    setKind(initialKind);
  }, [initialKind]);

  const [dept, setDept] = useState(defaultDept);
  const [levelTerm, setLevelTerm] = useState(defaultLT);

  // CT Questions pick Dept first (with All Subjects option).
  // Notes, PYQ Solve, CT Solve, Teacher Slides, Suggestions pick Level-Term first across all 4 depts.
  const isDeptFirst = kind === 'ct';

  const availableSubjects = useMemo(() => {
    if (!levelTerm) return [];
    if (isDeptFirst) {
      if (!dept) return [];
      return ['All Subjects', ...(CURRICULUM[dept]?.[levelTerm] || [])];
    }
    return getSubjectsByLevelTerm(levelTerm);
  }, [isDeptFirst, dept, levelTerm]);

  const [subject, setSubject] = useState(defaultSubject);

  useEffect(() => {
    if (subject && !availableSubjects.includes(subject)) {
      setSubject('');
    }
  }, [availableSubjects, subject]);

  const occurrences = useMemo(() => {
    if (!subject) return [];
    if (kind === 'ct' && subject === 'All Subjects') {
      if (!dept || !levelTerm) return [];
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

  // Core subjects (only 1 occurrence) auto-select; shared subjects (> 1) start UNCHECKED!
  const [selectedTargets, setSelectedTargets] = useState([]);

  useEffect(() => {
    if (occurrences.length === 1) {
      setSelectedTargets([targetKey(occurrences[0])]);
    } else {
      setSelectedTargets([]);
    }
  }, [occurrences]);

  const allKnownSessions = useMemo(() => {
    const set = new Set();
    for (const c of campuses) {
      for (const s of c.sessions || []) set.add(s);
    }
    return Array.from(set);
  }, [campuses]);

  const [campusId, setCampusId] = useState('');
  const [isAllTec, setIsAllTec] = useState(false);
  const selectedCampus = useMemo(
    () => campuses.find((c) => c.id === campusId) || null,
    [campuses, campusId]
  );

  const availableSessions = useMemo(() => {
    if (isAllTec) return allKnownSessions;
    return selectedCampus ? selectedCampus.sessions : [];
  }, [isAllTec, selectedCampus, allKnownSessions]);

  const [session, setSession] = useState('');
  useEffect(() => {
    if (session && !availableSessions.includes(session)) {
      setSession('');
    }
  }, [availableSessions, session]);

  const [ctNumber, setCtNumber] = useState('');
  const [noteScope, setNoteScope] = useState('');
  const [solveFormat, setSolveFormat] = useState('');
  const [solvedUpTo, setSolvedUpTo] = useState('');

  const [sourceType, setSourceType] = useState(
    defaultLink.includes('drive.google.com') ? 'drive' : 'telegram'
  );
  const [link, setLink] = useState(defaultLink);
  const [title, setTitle] = useState('');

  const savedProfile = useMemo(() => (isAdmin ? null : loadSavedProfile()), [isAdmin]);

  const [uploaderName, setUploaderName] = useState(
    isAdmin ? 'Admin' : savedProfile?.name || ''
  );
  const [uploaderCampus, setUploaderCampus] = useState(
    isAdmin ? '' : savedProfile?.campusId || ''
  );
  const [studentId, setStudentId] = useState(
    isAdmin ? '' : savedProfile?.studentId || ''
  );
  const [uploaderSession, setUploaderSession] = useState(
    isAdmin ? '' : savedProfile?.session || ''
  );
  const [uploaderLT, setUploaderLT] = useState(
    isAdmin ? '' : savedProfile?.levelTerm || ''
  );
  const [profileAutoFilled, setProfileAutoFilled] = useState(Boolean(savedProfile));
  const [validationError, setValidationError] = useState('');

  const uploaderSelectedCampus = useMemo(
    () => campuses.find((c) => c.id === uploaderCampus) || null,
    [campuses, uploaderCampus]
  );

  // Auto-fill contributor info when Campus + Student ID matches a known profile
  useEffect(() => {
    if (isAdmin) return;
    const cleanId = studentId.trim().toLowerCase();
    if (!uploaderSelectedCampus || !cleanId) return;

    const match = contributorProfiles.find(
      (p) =>
        p.campus?.toLowerCase() === uploaderSelectedCampus.name.toLowerCase() &&
        p.studentId?.toLowerCase() === cleanId
    );
    if (match) {
      if (match.name) setUploaderName(match.name);
      if (match.session) setUploaderSession(match.session);
      if (match.levelTerm) setUploaderLT(match.levelTerm);
      setProfileAutoFilled(true);
    }
  }, [isAdmin, uploaderSelectedCampus, studentId, contributorProfiles]);

  const handleClearSavedProfile = () => {
    try {
      localStorage.removeItem(MY_PROFILE_KEY);
    } catch {
      // ignore
    }
    setUploaderCampus('');
    setStudentId('');
    setUploaderName('');
    setUploaderSession('');
    setUploaderLT('');
    setProfileAutoFilled(false);
  };

  const privateLinkDetected =
    sourceType === 'telegram' && isPrivateTelegramLink(link);

  const duplicateLinkDetected = useMemo(() => {
    const norm = normalizeLink(link);
    if (!norm) return false;
    return existingLinks.some((l) => normalizeLink(l) === norm);
  }, [link, existingLinks]);

  const toggleTarget = (occ) => {
    const key = targetKey(occ);
    setSelectedTargets((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
    setValidationError('');
  };

  const handleSelectAllTargets = () => {
    const allKeys = occurrences.map(targetKey);
    const allSelected = allKeys.every((k) => selectedTargets.includes(k));
    setSelectedTargets(allSelected ? [] : allKeys);
    setValidationError('');
  };

  const botUsername = (
    import.meta.env.VITE_BOT_USERNAME || 'TECNotesArchiveBot'
  ).replace(/^@/, '');
  const botStartParam =
    dept && levelTerm
      ? `${dept}_${levelTerm.replace('-', '_')}`
      : levelTerm
      ? `${occurrences[0]?.dept || 'YE'}_${levelTerm.replace('-', '_')}`
      : '';
  const telegramDeepLink = botStartParam
    ? `https://t.me/${botUsername}?start=${botStartParam}`
    : `https://t.me/${botUsername}`;

  const handleKindChange = (newKind) => {
    setKind(newKind);
    setDept('');
    setLevelTerm('');
    setSubject('');
    setSelectedTargets([]);
    setCampusId('');
    setIsAllTec(false);
    setSession('');
    setCtNumber('');
    setNoteScope('');
    setSolveFormat('');
    setSolvedUpTo('');
    setTitle('');
    setLink('');
    if (!isAdmin && savedProfile) {
      setUploaderCampus(savedProfile.campusId || '');
      setStudentId(savedProfile.studentId || '');
      setUploaderName(savedProfile.name || '');
      setUploaderSession(savedProfile.session || '');
      setUploaderLT(savedProfile.levelTerm || '');
    } else if (!isAdmin) {
      setUploaderCampus('');
      setStudentId('');
      setUploaderName('');
      setUploaderSession('');
      setUploaderLT('');
    }
    setSourceType('telegram');
    setValidationError('');
    if (onKindChange) onKindChange(newKind);
  };

  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setValidationError('');

    if (isDeptFirst && !dept) {
      setValidationError('দয়া করে Department সিলেক্ট করুন।');
      return;
    }
    if (!levelTerm) {
      setValidationError('দয়া করে Level & Term সিলেক্ট করুন।');
      return;
    }
    if (!subject) {
      setValidationError('দয়া করে Subject সিলেক্ট করুন।');
      return;
    }
    if (occurrences.length > 1 && selectedTargets.length === 0) {
      setValidationError(
        'দয়া করে কমপক্ষে একটি Department ও Term-এর চেকবক্সে টিক দিন!'
      );
      return;
    }

    const usesAllTecCheckbox = kind === 'ct' || kind === 'ct_solve';
    if (!isAdmin) {
      if (
        (kind === 'ct' ||
          kind === 'ct_solve' ||
          kind === 'slide' ||
          kind === 'suggestion' ||
          kind === 'suggestion_solve') &&
        !(usesAllTecCheckbox && isAllTec) &&
        !campusId
      ) {
        setValidationError('দয়া করে Campus সিলেক্ট করুন।');
        return;
      }
      if (
        (kind === 'ct' ||
          kind === 'ct_solve' ||
          kind === 'suggestion' ||
          kind === 'suggestion_solve') &&
        !session
      ) {
        setValidationError('দয়া করে Session সিলেক্ট করুন।');
        return;
      }
      if ((kind === 'ct' || kind === 'ct_solve') && !ctNumber) {
        setValidationError('দয়া করে CT Number সিলেক্ট করুন।');
        return;
      }
      if (kind === 'note' && !noteScope) {
        setValidationError('দয়া করে Note Type (Full Subject নাকি Chapter / Topic) সিলেক্ট করুন।');
        return;
      }
      if (kind === 'pyq_solve' && !solveFormat) {
        setValidationError('দয়া করে Solve Type সিলেক্ট করুন।');
        return;
      }
      if (!uploaderCampus) {
        setValidationError('Section 3-এ আপনার Campus সিলেক্ট করুন।');
        return;
      }
      if (!studentId.trim()) {
        setValidationError('Section 3-এ আপনার Student ID / Roll লিখুন।');
        return;
      }
      if (!uploaderName.trim()) {
        setValidationError('Section 3-এ আপনার Name লিখুন।');
        return;
      }
    }
    if (!link.trim() || privateLinkDetected || duplicateLinkDetected) return;

    const resourceCampus =
      usesAllTecCheckbox && isAllTec
        ? 'All TEC'
        : selectedCampus?.name ||
          uploaderSelectedCampus?.name ||
          (isAdmin ? 'Admin Archive' : 'Not specified');

    const resolvedTargets = selectedTargets.map((key) => {
      const [d, lt] = key.split('::');
      return { dept: d, levelTerm: lt };
    });

    const primaryDept = isDeptFirst ? dept : resolvedTargets[0]?.dept || 'YE';
    const primaryLT = isDeptFirst
      ? levelTerm
      : resolvedTargets[0]?.levelTerm || levelTerm;

    const ctMeta = [ctNumber, session].filter(Boolean).join(' • ');
    const defaultTitleMap = {
      note: `${subject} Note`,
      ct: ctMeta ? `${subject} • ${ctMeta}` : `${subject} CT Question`,
      pyq_solve: `${subject} PYQ Solve`,
      ct_solve: ctMeta ? `${subject} CT Solve (${ctMeta})` : `${subject} CT Solve`,
      slide: `${subject} Lecture Slides`,
      suggestion: session ? `${subject} Suggestion (${session})` : `${subject} Suggestion`,
      suggestion_solve: session
        ? `${subject} Suggestion Solve (${session})`
        : `${subject} Suggestion Solve`,
    };

    const finalTitle =
      kind === 'ct' ? defaultTitleMap.ct : title.trim() || defaultTitleMap[kind];

    const cleanStudentId = studentId.trim();
    const uploaderCampusName = uploaderSelectedCampus?.name || '';
    const uploaderExtra = [
      uploaderCampusName,
      cleanStudentId ? `ID: ${cleanStudentId}` : '',
      uploaderSession,
      uploaderLT,
    ]
      .filter(Boolean)
      .join(' • ');

    const baseName = uploaderName.trim() || (isAdmin ? 'Admin' : 'Student');
    const finalUploader =
      !isAdmin && uploaderExtra ? `${baseName} (${uploaderExtra})` : baseName;

    // Save student's info on this device for instant auto-fill next time
    if (!isAdmin && uploaderCampus && cleanStudentId && uploaderName.trim()) {
      try {
        localStorage.setItem(
          MY_PROFILE_KEY,
          JSON.stringify({
            campusId: uploaderCampus,
            campus: uploaderCampusName,
            studentId: cleanStudentId,
            name: baseName,
            session: uploaderSession,
            levelTerm: uploaderLT,
          })
        );
      } catch {
        // ignore
      }
    }

    setSubmitting(true);
    try {
      const result = await onSubmitItem({
        id: `item-${Date.now()}`,
        kind,
        dept: primaryDept,
        levelTerm: primaryLT,
        subject,
        title: finalTitle,
        sourceType,
        link: link.trim(),
        campus: resourceCampus,
        session:
          (kind === 'ct' ||
            kind === 'ct_solve' ||
            kind === 'suggestion' ||
            kind === 'suggestion_solve') &&
          session
            ? session
            : undefined,
        ctNumber:
          (kind === 'ct' || kind === 'ct_solve') && ctNumber
            ? ctNumber
            : undefined,
        noteScope: kind === 'note' && noteScope ? noteScope : undefined,
        solveFormat: kind === 'pyq_solve' && solveFormat ? solveFormat : undefined,
        solvedUpTo:
          kind === 'pyq_solve' && solvedUpTo.trim()
            ? solvedUpTo.trim()
            : undefined,
        authorName: baseName,
        studentId: !isAdmin ? cleanStudentId : undefined,
        authorCampus: !isAdmin ? uploaderCampusName : undefined,
        authorSession: !isAdmin && uploaderSession ? uploaderSession : undefined,
        authorLT: !isAdmin && uploaderLT ? uploaderLT : undefined,
        uploader: finalUploader,
        targets: resolvedTargets,
        status: isAdmin ? 'approved' : 'pending',
        views: 0,
        stars: 0,
        createdAt: new Date().toISOString().slice(0, 10),
      });

      if (result && result.error) {
        setValidationError(result.error);
        return;
      }

      handleKindChange(kind);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      {!lockKind && (
        <div className="upload-category-grid">
          {UPLOAD_TAB_ORDER.map((catId) => {
            const cat = RESOURCE_CATEGORIES.find((c) => c.id === catId);
            if (!cat) return null;
            const Icon = cat.icon;
            return (
              <button
                key={cat.id}
                type="button"
                className={`source-tab ${kind === cat.id ? 'active' : ''} ${
                  cat.id === 'slide' ? 'source-tab-full' : ''
                }`}
                onClick={() => handleKindChange(cat.id)}
              >
                <Icon size={14} />
                <span>{cat.label}</span>
              </button>
            );
          })}
        </div>
      )}

      {kind === 'note' && (
        <div className="helper-note warning" style={{ marginTop: 0, marginBottom: 14 }}>
          <span>
            <strong>গুরুত্বপূর্ণ:</strong> এখানে শুধুমাত্র আপনার বানানো বা সংগ্রহ করা <strong>নোট</strong> আপলোড করুন। এখানে কোনো প্রশ্ন সলভ (Previous Year Solve বা CT Solve) আপলোড করা যাবে না—সলভের জন্য আলাদা অপশন ব্যবহার করুন।
          </span>
        </div>
      )}

      {/* Section 1: Subject & Category Details */}
      <div className="form-section">
        <div className="form-section-title">
          1.{' '}
          {kind === 'ct'
            ? 'Question Details'
            : kind === 'pyq_solve'
            ? 'Previous Year Solve Details'
            : kind === 'ct_solve'
            ? 'CT Solve Details'
            : kind === 'slide'
            ? "Teacher's Slide Details"
            : kind === 'suggestion'
            ? 'Suggestion Details'
            : kind === 'suggestion_solve'
            ? 'Suggestion Solve Details'
            : 'Select Subject & Target'}
        </div>

        <div className="form-grid">
          {isDeptFirst && (
            <div className="form-group">
              <label>Department</label>
              <select
                required
                className="form-control"
                value={dept}
                onChange={(e) => setDept(e.target.value)}
              >
                <option value="">Tap to select Department</option>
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
              required
              className="form-control"
              value={levelTerm}
              onChange={(e) => setLevelTerm(e.target.value)}
            >
              <option value="">Tap to select Level &amp; Term</option>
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
              required
              className="form-control"
              value={subject}
              disabled={availableSubjects.length === 0}
              onChange={(e) => setSubject(e.target.value)}
            >
              <option value="">
                {availableSubjects.length === 0
                  ? isDeptFirst
                    ? 'Select Department & Level-Term first'
                    : 'Select Level & Term first'
                  : 'Tap to select Subject'}
              </option>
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
            style={{ marginTop: 0, marginBottom: 14, color: 'var(--success)', fontWeight: 600 }}
          >
            ✓ Auto-selected:{' '}
            {DEPARTMENTS.find((d) => d.id === occurrences[0].dept)?.name ||
              occurrences[0].dept}{' '}
            ({occurrences[0].dept} &bull; {occurrences[0].levelTerm})
          </div>
        )}

        {occurrences.length > 1 && (
          <div className="shared-box" style={{ marginBottom: 14 }}>
            <div className="shared-box-header">
              <h4>
                <Layers size={15} style={{ color: 'var(--primary)' }} />
                {kind === 'ct'
                  ? `একই টার্মের (${levelTerm}) কোন কোন ডিপার্টমেন্টের জন্য? (কমপক্ষে ১টি টিক দিন)`
                  : 'এটি কোন কোন ডিপার্টমেন্ট ও টার্মের জন্য উপযোগী? (কমপক্ষে ১টি টিক দিন)'}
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

        {/* Category-specific fields */}
        {kind === 'note' && (
          <div className="form-grid" style={{ marginBottom: 0 }}>
            <div className="form-group">
              <label>Note Type {isAdmin ? '(Optional)' : ''}</label>
              <select
                required={!isAdmin}
                className="form-control"
                value={noteScope}
                onChange={(e) => setNoteScope(e.target.value)}
              >
                <option value="">
                  {isAdmin ? 'Optional' : 'Tap to select Note Type'}
                </option>
                <option value="Full Subject Note">Full Subject Note</option>
                <option value="Chapter / Topic Note">Chapter / Topic Note</option>
              </select>
            </div>

            <div className="form-group">
              <label>
                Title ({noteScope === 'Chapter / Topic Note' ? 'কোন চ্যাপ্টার বা টপিক?' : 'নোটটি কতটুকু কভার করেছে?'})
              </label>
              <input
                type="text"
                required
                className="form-control"
                placeholder={
                  noteScope === 'Chapter / Topic Note'
                    ? 'e.g. Chapter 2: Demand & Supply'
                    : 'e.g. Full Syllabus Handnote'
                }
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>
          </div>
        )}

        {(kind === 'ct' || kind === 'ct_solve') && (
          <div className="form-grid" style={{ marginBottom: 0 }}>
            <div className="form-group">
              <label>{kind === 'ct' ? 'Question Campus' : 'CT Campus'}</label>
              <label className="checkbox-row" style={{ padding: '4px 2px', marginBottom: 4 }}>
                <input
                  type="checkbox"
                  checked={isAllTec}
                  onChange={(e) => setIsAllTec(e.target.checked)}
                />
                <span>All TEC (সব ক্যাম্পাস একসাথে)</span>
              </label>
              <select
                required={!isAdmin && !isAllTec}
                className="form-control"
                value={campusId}
                disabled={isAllTec}
                onChange={(e) => setCampusId(e.target.value)}
              >
                <option value="">
                  {isAdmin ? 'Optional (Archive / Unknown)' : 'Tap to select Campus'}
                </option>
                {campuses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>Session {isAdmin ? '(Optional)' : ''}</label>
              <select
                required={!isAdmin}
                className="form-control"
                value={session}
                disabled={!isAdmin && availableSessions.length === 0}
                onChange={(e) => setSession(e.target.value)}
              >
                <option value="">
                  {isAdmin
                    ? 'Optional (Archive / Unknown)'
                    : availableSessions.length === 0
                    ? 'Select Campus first'
                    : 'Tap to select Session'}
                </option>
                {(availableSessions.length > 0
                  ? availableSessions
                  : allKnownSessions
                ).map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>CT Number {isAdmin ? '(Optional)' : ''}</label>
              <select
                required={!isAdmin}
                className="form-control"
                value={ctNumber}
                onChange={(e) => setCtNumber(e.target.value)}
              >
                <option value="">Tap to select CT</option>
                <option value="CT-1">CT-1</option>
                <option value="CT-2">CT-2</option>
                <option value="CT-1 & CT-2">CT-1 &amp; CT-2 (Combined)</option>
              </select>
            </div>

            {kind === 'ct_solve' && (
              <div className="form-group">
                <label>Title (কী সলভ করা হয়েছে?)</label>
                <input
                  type="text"
                  required
                  className="form-control"
                  placeholder="e.g. CT Math Solve"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>
            )}
          </div>
        )}

        {kind === 'pyq_solve' && (
          <div className="form-grid" style={{ marginBottom: 0 }}>
            <div className="form-group">
              <label>Solve Type {isAdmin ? '(Optional)' : ''}</label>
              <select
                required={!isAdmin}
                className="form-control"
                value={solveFormat}
                onChange={(e) => setSolveFormat(e.target.value)}
              >
                <option value="">Tap to select Solve Type</option>
                {SOLVE_FORMATS.map((fmt) => (
                  <option key={fmt} value={fmt}>
                    {fmt}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>
                Solved Up To {isAdmin ? '(Optional)' : '(কত সাল/সেশন পর্যন্ত সলভ আছে?)'}
              </label>
              <input
                type="text"
                required={!isAdmin}
                className="form-control"
                placeholder="e.g. Up to 22-23 Session (2018-2023)"
                value={solvedUpTo}
                onChange={(e) => setSolvedUpTo(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label>Title / Coverage Details</label>
              <input
                type="text"
                required
                className="form-control"
                placeholder="e.g. Full PYQ Solve"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>
          </div>
        )}

        {kind === 'slide' && (
          <div className="form-grid" style={{ marginBottom: 0 }}>
            <div className="form-group">
              <label>Campus {isAdmin ? '(Optional)' : '(কোন ক্যাম্পাসের স্যারের স্লাইড?)'}</label>
              <select
                required={!isAdmin}
                className="form-control"
                value={campusId}
                onChange={(e) => setCampusId(e.target.value)}
              >
                <option value="">
                  {isAdmin ? 'Optional (Archive / Unknown)' : 'Tap to select Campus'}
                </option>
                {campuses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>Title (স্যারের নাম / টপিক)</label>
              <input
                type="text"
                required
                className="form-control"
                placeholder="e.g. Lecture 1-5 Slides"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>
          </div>
        )}

        {(kind === 'suggestion' || kind === 'suggestion_solve') && (
          <div className="form-grid" style={{ marginBottom: 0 }}>
            <div className="form-group">
              <label>
                {kind === 'suggestion_solve'
                  ? 'Suggestion Campus'
                  : 'Suggestion Campus'}{' '}
                {isAdmin ? '(Optional)' : ''}
              </label>
              <select
                required={!isAdmin}
                className="form-control"
                value={campusId}
                onChange={(e) => setCampusId(e.target.value)}
              >
                <option value="">
                  {isAdmin ? 'Optional (Archive / Unknown)' : 'Tap to select Campus'}
                </option>
                {campuses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>Session {isAdmin ? '(Optional)' : ''}</label>
              <select
                required={!isAdmin}
                className="form-control"
                value={session}
                disabled={!isAdmin && availableSessions.length === 0}
                onChange={(e) => setSession(e.target.value)}
              >
                <option value="">
                  {isAdmin
                    ? 'Optional (Archive / Unknown)'
                    : availableSessions.length === 0
                    ? 'Select Campus first'
                    : 'Tap to select Session'}
                </option>
                {(availableSessions.length > 0
                  ? availableSessions
                  : allKnownSessions
                ).map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>
                {kind === 'suggestion_solve'
                  ? 'Title (কোন সাজেশনের সলভ / কতটুকু কভার করেছে?)'
                  : 'Title (কীসের সাজেশন?)'}
              </label>
              <input
                type="text"
                required
                className="form-control"
                placeholder={
                  kind === 'suggestion_solve'
                    ? 'e.g. Final Suggestion Solve'
                    : 'e.g. Final Exam Suggestion'
                }
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>
          </div>
        )}
      </div>

      {/* Section 2: File Link & Instructions */}
      <div className="form-section">
        <div className="form-section-title">2. File Link</div>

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
          <div style={{ marginBottom: 12 }}>
            <p className="helper-note" style={{ marginTop: 0, marginBottom: 10 }}>
              <strong>১.</strong> ফাইলটি আগে থেকেই কোনো পাবলিক টেলিগ্রাম চ্যানেল বা গ্রুপে থাকলে তার লিংক কপি করে নিচে বসান।
              <br />
              <strong>২.</strong> অথবা আমাদের বটে <strong>PDF বা PPTX</strong> ফাইল পাঠিয়ে/ফরওয়ার্ড করে বটের দেওয়া লিংকটি এখানে পেস্ট করুন। <em>(সরাসরি ছবি নয়—ছবিগুলোকে PDF বানিয়ে পাঠান।)</em>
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
            Google Drive-এ ফাইল আপলোড করে &ldquo;Anyone with the link (Viewer)&rdquo; দিয়ে লিংকটি নিচে পেস্ট করুন, নাহলে অন্যরা ফাইলটি খুলতে পারবে না।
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

        {duplicateLinkDetected && (
          <div className="alert-danger">
            এই লিংকটি ইতিমধ্যেই ওয়েবসাইটে সাবমিট করা আছে! একই ফাইল দুইবার আপলোড করার প্রয়োজন নেই।
          </div>
        )}
      </div>

      {/* Section 3: Uploader Identity */}
      <div className="form-section" style={{ marginBottom: 16 }}>
        <div
          className="form-section-title"
          style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}
        >
          <span>3. {isAdmin ? 'Published By' : 'Your Info (Unique Campus + Student ID)'}</span>
          {!isAdmin && (uploaderCampus || studentId || uploaderName) && (
            <button
              type="button"
              className="btn btn-outline btn-sm"
              style={{ fontSize: '0.72rem', padding: '3px 8px' }}
              onClick={handleClearSavedProfile}
            >
              Clear Info
            </button>
          )}
        </div>

        {!isAdmin && profileAutoFilled && (
          <div
            className="helper-note"
            style={{ marginTop: 0, marginBottom: 10, color: 'var(--success)', fontWeight: 600 }}
          >
            ✓ আপনার প্রোফাইল অটো-ফিল হয়েছে (অন্য কেউ আপলোড করলে Clear Info চাপুন)।
          </div>
        )}

        <div className="form-grid" style={{ marginBottom: 0 }}>
          {!isAdmin && (
            <>
              <div className="form-group">
                <label>Your Campus</label>
                <select
                  required
                  className="form-control"
                  value={uploaderCampus}
                  onChange={(e) => {
                    setUploaderCampus(e.target.value);
                    setUploaderSession('');
                    setProfileAutoFilled(false);
                  }}
                >
                  <option value="">Tap to select Campus</option>
                  {CAMPUSES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label>Student ID / Roll</label>
                <input
                  type="text"
                  required
                  className="form-control"
                  value={studentId}
                  onChange={(e) => {
                    setStudentId(e.target.value);
                    setProfileAutoFilled(false);
                  }}
                  placeholder="e.g. 220115"
                />
              </div>
            </>
          )}

          <div className="form-group">
            <label>{isAdmin ? 'Published By' : 'Your Name'}</label>
            <input
              type="text"
              required={!isAdmin}
              className="form-control"
              value={uploaderName}
              onChange={(e) => setUploaderName(e.target.value)}
              placeholder={isAdmin ? 'Admin name' : 'e.g. Your Name'}
            />
          </div>

          {!isAdmin && (
            <>
              <div className="form-group">
                <label>Your Session / Batch (Optional)</label>
                <select
                  className="form-control"
                  value={uploaderSession}
                  onChange={(e) => setUploaderSession(e.target.value)}
                >
                  <option value="">Tap to select Session</option>
                  {(
                    uploaderSelectedCampus?.sessions ||
                    selectedCampus?.sessions ||
                    allKnownSessions
                  ).map((s) => (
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
                  <option value="">Tap to select Level &amp; Term</option>
                  {LEVEL_TERMS.map((lt) => (
                    <option key={lt} value={lt}>
                      {lt}
                    </option>
                  ))}
                </select>
              </div>
            </>
          )}
        </div>
      </div>

      {validationError && (
        <div className="alert-danger" style={{ marginTop: 0, marginBottom: 14 }}>
          {validationError}
        </div>
      )}

      <button
        type="submit"
        disabled={submitting || privateLinkDetected || duplicateLinkDetected}
        className="btn btn-primary"
        style={{
          width: '100%',
          opacity:
            submitting || privateLinkDetected || duplicateLinkDetected ? 0.5 : 1,
          cursor:
            submitting || privateLinkDetected || duplicateLinkDetected
              ? 'not-allowed'
              : 'pointer',
        }}
      >
        <Upload size={16} />
        {submitting
          ? 'Saving...'
          : isAdmin
          ? 'Publish Now'
          : 'Submit for Review'}
      </button>
    </form>
  );
}
