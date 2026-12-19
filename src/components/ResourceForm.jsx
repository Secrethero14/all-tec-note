import { useEffect, useMemo, useState } from 'react';
import {
  BookCheck,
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
];

const SOLVE_FORMATS = [
  'Year-wise Solve',
  'Chapter-wise Solve',
  'Topic-wise / Other',
];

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

export default function ResourceForm({
  isAdmin = false,
  initialKind = 'note',
  lockKind = false,
  defaultDept = 'YE',
  defaultLT = 'L1-T1',
  defaultSubject = '',
  defaultLink = '',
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
    if (isDeptFirst) {
      return ['All Subjects', ...(CURRICULUM[dept]?.[levelTerm] || [])];
    }
    return getSubjectsByLevelTerm(levelTerm);
  }, [isDeptFirst, dept, levelTerm]);

  const [subject, setSubject] = useState(() =>
    availableSubjects.includes(defaultSubject)
      ? defaultSubject
      : availableSubjects[0] || ''
  );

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
    if (kind === 'ct') {
      return all.filter((o) => o.levelTerm === levelTerm);
    }
    return all;
  }, [subject, kind, dept, levelTerm]);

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
  const [solveFormat, setSolveFormat] = useState(SOLVE_FORMATS[0]);
  const [solvedUpTo, setSolvedUpTo] = useState('');

  const [sourceType, setSourceType] = useState(
    defaultLink.includes('drive.google.com') ? 'drive' : 'telegram'
  );
  const [link, setLink] = useState(defaultLink);
  const [title, setTitle] = useState('');

  const [uploaderName, setUploaderName] = useState(isAdmin ? 'Admin' : '');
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
      if (kind === 'ct') {
        setSelectedTargets([`${dept}::${levelTerm}`]);
      } else {
        const matching = occurrences
          .filter((o) => o.levelTerm === levelTerm)
          .map(targetKey);
        setSelectedTargets(
          matching.length > 0 ? matching : [targetKey(occurrences[0])]
        );
      }
    } else {
      setSelectedTargets(allKeys);
    }
  };

  const botUsername = (
    import.meta.env.VITE_BOT_USERNAME || 'TECNotesArchiveBot'
  ).replace(/^@/, '');
  const botStartParam = isDeptFirst
    ? `${dept}_${levelTerm.replace('-', '_')}`
    : `${occurrences[0]?.dept || 'YE'}_${levelTerm.replace('-', '_')}`;
  const telegramDeepLink = `https://t.me/${botUsername}?start=${botStartParam}`;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!link.trim() || privateLinkDetected) return;

    const usesAllTecCheckbox = kind === 'ct' || kind === 'ct_solve';
    const resourceCampus =
      usesAllTecCheckbox && isAllTec ? 'All TEC' : selectedCampus.name;

    const resolvedTargets = selectedTargets.map((key) => {
      const [d, lt] = key.split('::');
      return { dept: d, levelTerm: lt };
    });

    const primaryDept = isDeptFirst ? dept : resolvedTargets[0]?.dept || 'YE';
    const primaryLT = isDeptFirst
      ? levelTerm
      : resolvedTargets[0]?.levelTerm || levelTerm;

    const defaultTitleMap = {
      note: `${subject} Note`,
      ct: `${subject} • ${ctNumber} (${session})`,
      pyq_solve: `${subject} PYQ Solve`,
      ct_solve: `${subject} ${ctNumber} Solve (${session})`,
      slide: `${subject} Lecture Slides`,
      suggestion: `${subject} Suggestion (${session})`,
    };

    const finalTitle =
      kind === 'ct'
        ? defaultTitleMap.ct
        : title.trim() || defaultTitleMap[kind];

    const uploaderExtra =
      kind === 'ct'
        ? [uploaderCampus].filter(Boolean).join(' • ')
        : [uploaderSession, uploaderLT].filter(Boolean).join(' • ');

    const baseName = uploaderName.trim() || (isAdmin ? 'Admin' : 'Student');
    const finalUploader = uploaderExtra
      ? `${baseName} (${uploaderExtra})`
      : baseName;

    onSubmitItem({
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
        kind === 'ct' || kind === 'ct_solve' || kind === 'suggestion'
          ? session
          : undefined,
      ctNumber: kind === 'ct' || kind === 'ct_solve' ? ctNumber : undefined,
      solveFormat: kind === 'pyq_solve' ? solveFormat : undefined,
      solvedUpTo:
        kind === 'pyq_solve' && solvedUpTo.trim()
          ? solvedUpTo.trim()
          : undefined,
      uploader: finalUploader,
      targets: resolvedTargets,
      status: isAdmin ? 'approved' : 'pending',
      views: 0,
      stars: 0,
      createdAt: new Date().toISOString().slice(0, 10),
    });

    setLink('');
    setTitle('');
    setSolvedUpTo('');
  };

  const handleKindChange = (newKind) => {
    setKind(newKind);
    setDept(defaultDept);
    setLevelTerm(defaultLT);
    setSubject('');
    setTitle('');
    setLink('');
    setSolvedUpTo('');
    setIsAllTec(false);
    setCtNumber('CT-1');
    setSolveFormat(SOLVE_FORMATS[0]);
    setSourceType('telegram');
  };

  return (
    <form onSubmit={handleSubmit}>
      {!lockKind && (
        <div className="source-tabs" style={{ marginBottom: 16, flexWrap: 'wrap' }}>
          {RESOURCE_CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            return (
              <button
                key={cat.id}
                type="button"
                className={`source-tab ${kind === cat.id ? 'active' : ''}`}
                onClick={() => handleKindChange(cat.id)}
              >
                <Icon size={14} />
                {cat.label}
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
            : 'Select Subject & Target'}
        </div>

        <div className="form-grid">
          {isDeptFirst && (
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
            {DEPARTMENTS.find((d) => d.id === occurrences[0].dept)?.name ||
              occurrences[0].dept}{' '}
            ({occurrences[0].dept} &bull; {occurrences[0].levelTerm})
          </div>
        )}

        {occurrences.length > 1 && (
          <div className="shared-box" style={{ marginBottom: 14 }}>
            <div className="shared-box-header">
              <h4>
                <Layers size={15} color="#2563eb" />
                {kind === 'ct'
                  ? `একই টার্মের (${levelTerm}) অন্য ডিপার্টমেন্টেও সেম প্রশ্ন হলে টিক দিন:`
                  : 'এটি কোন কোন ডিপার্টমেন্ট ও টার্মের জন্য উপযোগী?'}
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

            {kind === 'ct_solve' && (
              <div className="form-group">
                <label>Title (কী সলভ করা হয়েছে?)</label>
                <input
                  type="text"
                  required
                  className="form-control"
                  placeholder={`e.g. ${subject} CT Math Solve`}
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
              <label>Solve Type</label>
              <select
                className="form-control"
                value={solveFormat}
                onChange={(e) => setSolveFormat(e.target.value)}
              >
                {SOLVE_FORMATS.map((fmt) => (
                  <option key={fmt} value={fmt}>
                    {fmt}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>Solved Up To (কত সাল/সেশন পর্যন্ত সলভ আছে?)</label>
              <input
                type="text"
                required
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
                placeholder={`e.g. ${subject} Full PYQ Solve`}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>
          </div>
        )}

        {kind === 'slide' && (
          <div className="form-grid" style={{ marginBottom: 0 }}>
            <div className="form-group">
              <label>Campus (কোন ক্যাম্পাসের স্যারের স্লাইড?)</label>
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
              <label>Title (স্যারের নাম / টপিক)</label>
              <input
                type="text"
                required
                className="form-control"
                placeholder={`e.g. ${subject} Lecture 1-5 Slides`}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>
          </div>
        )}

        {kind === 'suggestion' && (
          <div className="form-grid" style={{ marginBottom: 0 }}>
            <div className="form-group">
              <label>Suggestion Campus</label>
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
              <label>Session</label>
              <select
                className="form-control"
                value={session}
                onChange={(e) => setSession(e.target.value)}
              >
                {selectedCampus.sessions.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>Title (কীসের সাজেশন?)</label>
              <input
                type="text"
                required
                className="form-control"
                placeholder={`e.g. ${subject} Final Suggestion`}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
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
              আপনার ফাইলটি কোনো পাবলিক টেলিগ্রাম চ্যানেল বা গ্রুপে থাকলে তার লিংক কপি করে নিচে পেস্ট করুন। অথবা আমাদের বটে <strong>PDF বা PPTX</strong> ফাইল পাঠিয়ে/ফরওয়ার্ড করে পাওয়া লিংকটি এখানে বসান। (সরাসরি ছবি নয়, ছবিগুলোকে PDF বানিয়ে আপলোড করুন।)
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
      </div>

      {/* Section 3: Uploader Identity */}
      <div className="form-section" style={{ marginBottom: 16 }}>
        <div className="form-section-title">
          3. {isAdmin ? 'Published By' : 'Your Info'}
        </div>

        <div className="form-grid" style={{ marginBottom: 0 }}>
          <div className="form-group">
            <label>{isAdmin ? 'Published By' : 'Your Name (Optional)'}</label>
            <input
              type="text"
              className="form-control"
              value={uploaderName}
              onChange={(e) => setUploaderName(e.target.value)}
              placeholder={isAdmin ? 'Admin name' : 'e.g. Rahim'}
            />
          </div>

          {!isAdmin && kind === 'ct' && (
            <div className="form-group">
              <label>Your Campus (Optional)</label>
              <select
                className="form-control"
                value={uploaderCampus}
                onChange={(e) => setUploaderCampus(e.target.value)}
              >
                <option value="">Select Campus</option>
                {CAMPUSES.map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {!isAdmin && kind !== 'ct' && (
            <>
              {(kind === 'note' || kind === 'pyq_solve') && (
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
              )}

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
        <Upload size={16} />
        {isAdmin ? 'Publish Now' : 'Submit for Review'}
      </button>
    </form>
  );
}
