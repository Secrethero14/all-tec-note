export const DEPARTMENTS = [
  { id: 'YE', name: 'Yarn Engineering', short: 'YE' },
  { id: 'FE', name: 'Fabric Engineering', short: 'FE' },
  { id: 'WPE', name: 'Wet Process Engineering', short: 'WPE' },
  { id: 'AE', name: 'Apparel Engineering', short: 'AE' },
];

export const LEVEL_TERMS = [
  'L1-T1',
  'L1-T2',
  'L2-T1',
  'L2-T2',
  'L3-T1',
  'L3-T2',
  'L4-T1',
  'L4-T2',
];

const SENIOR_SESSIONS = ['21-22', '22-23', '23-24', '24-25', '25-26'];
const NEW_CAMPUS_SESSIONS = ['24-25', '25-26'];

export const CAMPUSES = [
  { id: 'PTEC', name: 'PTEC', sessions: SENIOR_SESSIONS },
  { id: 'CTEC', name: 'CTEC', sessions: SENIOR_SESSIONS },
  { id: 'TECN', name: 'TECN', sessions: SENIOR_SESSIONS },
  { id: 'BTEC', name: 'BTEC', sessions: SENIOR_SESSIONS },
  { id: 'TEC_JHENAIDAH', name: 'TEC, JHENAIDAH', sessions: SENIOR_SESSIONS },
  { id: 'RTEC', name: 'RTEC', sessions: SENIOR_SESSIONS },
  { id: 'GTEC', name: 'GTEC', sessions: SENIOR_SESSIONS },
  { id: 'TEC_JAMALPUR', name: 'TEC, JAMALPUR', sessions: SENIOR_SESSIONS },
  { id: 'STEC', name: 'STEC', sessions: NEW_CAMPUS_SESSIONS, isNew: true },
  { id: 'MTEC', name: 'MTEC', sessions: NEW_CAMPUS_SESSIONS, isNew: true },
];

// Complete 174 department-level-term entries across 80 unique theory subjects
export const CURRICULUM = {
  YE: {
    'L1-T1': [
      'Mathematics-I',
      'Physics-I',
      'Chemistry-I',
      'Business and Communicative English',
      'Natural Textile Fibres',
    ],
    'L1-T2': [
      'Mathematics-II',
      'Physics-II',
      'Chemistry-II',
      'Polymer Science & Engineering',
      'Engineering Materials',
      'Computer Programming',
    ],
    'L2-T1': [
      'Fibre and Yarn Testing',
      'Man-made Textile Fibres',
      'Short Staple Spinning-I',
      'Fabric Manufacturing-I',
      'Fundamentals of Mechanical Engineering',
      'Statistics',
    ],
    'L2-T2': [
      'Short Staple Spinning-II',
      'Textile Physics',
      'Wet Processing-I',
      'Apparel Manufacturing-I',
      'Fundamentals of Marketing',
      'Fundamentals of Electrical and Electronics Engineering',
    ],
    'L3-T1': [
      'Economics',
      'Long Staple Spinning',
      'Fabric Manufacturing-II',
      'Apparel Manufacturing-II',
      'Wet Processing-II',
      'Industrial Management',
    ],
    'L3-T2': [
      'Application of Computer in Yarn Manufacturing',
      'Process Control in Spinning',
      'Fabric Structure & Design',
      'Utility Machinery',
      'Accounting and Cost Management',
      'Automation & Control Engineering',
    ],
    'L4-T1': [
      'Modern Yarn Manufacturing',
      'Special Yarn Manufacturing',
      'Fabric Testing & Quality Control',
      'Textile & Apparel Merchandizing',
      'Sociology',
    ],
    'L4-T2': [
      'Technical Textile',
      'Environmental Studies',
      'Production Planning & Control',
      'Entrepreneurship & Project Development',
    ],
  },
  FE: {
    'L1-T1': [
      'Mathematics-I',
      'Physics-I',
      'Chemistry-I',
      'Business and Communicative English',
      'Natural Textile Fibres',
    ],
    'L1-T2': [
      'Mathematics-II',
      'Physics-II',
      'Chemistry-II',
      'Polymer Science & Engineering',
      'Engineering Materials',
      'Computer Programming',
    ],
    'L2-T1': [
      'Statistics',
      'Fibre and Yarn Testing',
      'Man-made Textile Fibres',
      'Yarn Manufacturing-I',
      'Weaving Preparatory Process',
      'Fundamentals of Mechanical Engineering',
    ],
    'L2-T2': [
      'Textile Physics',
      'Weaving-I',
      'Wet Processing-I',
      'Apparel Manufacturing-I',
      'Fundamentals of Marketing',
      'Fundamentals of Electrical and Electronics Engineering',
    ],
    'L3-T1': [
      'Economics',
      'Yarn Manufacturing-II',
      'Knitting-I',
      'Wet Processing-II',
      'Apparel Manufacturing-II',
      'Industrial Management',
    ],
    'L3-T2': [
      'Application of Computer in Fabric Manufacturing',
      'Fabric Structure & Design',
      'Weaving-II',
      'Accounting and Cost Management',
      'Automation & Control Engineering',
    ],
    'L4-T1': [
      'Sociology',
      'Fabric Testing & Quality Control',
      'Knitting-II',
      'Special Fabric Production',
      'Textile & Apparel Merchandizing',
    ],
    'L4-T2': [
      'Nonwoven',
      'Technical Textile',
      'Environmental Studies',
      'Production Planning & Control',
    ],
  },
  WPE: {
    'L1-T1': [
      'Mathematics-I',
      'Physics-I',
      'Chemistry-I',
      'Polymer Science & Engineering',
      'Computer Programming',
    ],
    'L1-T2': [
      'Mathematics-II',
      'Physics-II',
      'Chemistry-II',
      'Business and Communicative English',
      'Natural Textile Fibres',
    ],
    'L2-T1': [
      'Wet Preparatory Process',
      'Chemistry of Textile Chemicals & Auxiliaries',
      'Apparel Manufacturing-I',
      'Textile Physics',
      'Fundamentals of Marketing',
      'Fundamentals of Electrical and Electronics Engineering',
    ],
    'L2-T2': [
      'Yarn Manufacturing-I',
      'Fabric Manufacturing-I',
      'Textile Testing and Quality Control',
      'Man-made Textile Fibres',
      'Fundamentals of Mechanical Engineering',
      'Statistics',
    ],
    'L3-T1': [
      'Textile Coloration-I',
      'Application of Computer in Wet Processing',
      'Chemistry of Dyes & Pigments',
      'Theory of Color Physics',
      'Fabric Structure & Design',
      'Accounting and Cost Management',
      'Automation & Control Engineering',
    ],
    'L3-T2': [
      'Wet Processing Machinery',
      'Yarn Manufacturing-II',
      'Fabric Manufacturing-II',
      'Apparel Manufacturing-II',
      'Economics',
      'Industrial Management',
    ],
    'L4-T1': [
      'Textile Coloration-II',
      'Textile Finishing',
      'Technical & Functional Textiles',
      'Environmental Studies',
      'Textile & Apparel Merchandizing',
      'Production Planning & Control',
    ],
    'L4-T2': [
      'Special Wet Processing',
      'Testing and Quality Control of Finished Textiles',
      'Sociology',
    ],
  },
  AE: {
    'L1-T1': [
      'Mathematics-I',
      'Physics-I',
      'Chemistry-I',
      'Polymer Science & Engineering',
      'Computer Programming',
    ],
    'L1-T2': [
      'Mathematics-II',
      'Physics-II',
      'Chemistry-II',
      'Business and Communicative English',
      'Natural Textile Fibres',
      'Introduction to Apparel Engineering',
    ],
    'L2-T1': [
      'Apparel Production-I',
      'Textile Physics',
      'Fundamentals of Marketing',
      'Fundamentals of Electrical and Electronics Engineering',
      'Wet Processing-I',
    ],
    'L2-T2': [
      'Statistics',
      'Yarn Manufacturing-I',
      'Fabric Manufacturing-I',
      'Man-made Textile Fibres',
      'Textile Testing and Quality Control',
      'Fundamentals of Mechanical Engineering',
    ],
    'L3-T1': [
      'Apparel Production-II',
      'Fabric Structure & Design',
      'Quality Management',
      'Accounting and Cost Management',
      'Automation & Control Engineering',
    ],
    'L3-T2': [
      'Apparel Washing, Dyeing & Printing',
      'Yarn Manufacturing-II',
      'Fabric Manufacturing-II',
      'Wet Processing-II',
      'Industrial Management',
      'Economics',
    ],
    'L4-T1': [
      'Apparel Merchandising',
      'Commercial Issues in Apparel Business',
      'Apparel Production, Planning & Control',
      'Application of Computer in Apparel Manufacturing',
      'Clothing Comfort',
      'Environmental Studies',
    ],
    'L4-T2': [
      'Special Apparel Production',
      'Industrial Engineering in Apparel Production',
      'Compliance in Apparel Industry',
      'Sociology',
    ],
  },
};

/**
 * Returns all { dept, levelTerm } occurrences for a given subject name.
 */
export function getSubjectOccurrences(subjectName) {
  const occurrences = [];
  for (const dept of DEPARTMENTS) {
    const terms = CURRICULUM[dept.id];
    for (const lt of LEVEL_TERMS) {
      if (terms[lt]?.includes(subjectName)) {
        occurrences.push({ dept: dept.id, levelTerm: lt });
      }
    }
  }
  return occurrences;
}

/**
 * Returns total unique subjects count across all departments.
 */
export function getAllUniqueSubjects() {
  const set = new Set();
  for (const dept of DEPARTMENTS) {
    for (const lt of LEVEL_TERMS) {
      for (const sub of CURRICULUM[dept.id][lt]) {
        set.add(sub);
      }
    }
  }
  return Array.from(set).sort();
}

/**
 * Returns all unique subjects taught in a given Level-Term across all 4 departments.
 */
export function getSubjectsByLevelTerm(levelTerm) {
  const set = new Set();
  for (const dept of DEPARTMENTS) {
    for (const sub of CURRICULUM[dept.id]?.[levelTerm] || []) {
      set.add(sub);
    }
  }
  return Array.from(set).sort();
}

export const SUBJECT_SHORT_FORMS = {
  'Accounting and Cost Management': 'ACM',
  'Apparel Manufacturing-I': 'AM-1',
  'Apparel Manufacturing-II': 'AM-2',
  'Apparel Merchandising': 'AM',
  'Apparel Production, Planning & Control': 'APPC',
  'Apparel Production-I': 'AP-1',
  'Apparel Production-II': 'AP-2',
  'Apparel Washing, Dyeing & Printing': 'AWDP',
  'Application of Computer in Apparel Manufacturing': 'ACAM',
  'Application of Computer in Fabric Manufacturing': 'ACFM',
  'Application of Computer in Wet Processing': 'ACWP',
  'Application of Computer in Yarn Manufacturing': 'ACYM',
  'Automation & Control Engineering': 'ACE',
  'Business and Communicative English': 'BCE',
  'Chemistry of Dyes & Pigments': 'CDP',
  'Chemistry of Textile Chemicals & Auxiliaries': 'CTCA',
  'Chemistry-I': 'Chem-1',
  'Chemistry-II': 'Chem-2',
  'Clothing Comfort': 'CC',
  'Commercial Issues in Apparel Business': 'CIAB',
  'Compliance in Apparel Industry': 'CAI',
  'Computer Programming': 'CP',
  'Engineering Materials': 'EM',
  'Entrepreneurship & Project Development': 'EPD',
  'Environmental Studies': 'ES',
  'Fabric Manufacturing-I': 'FM-1',
  'Fabric Manufacturing-II': 'FM-2',
  'Fabric Structure & Design': 'FSD',
  'Fabric Testing & Quality Control': 'FTQC',
  'Fibre and Yarn Testing': 'FYT',
  'Fundamentals of Electrical and Electronics Engineering': 'FEEE',
  'Fundamentals of Marketing': 'FM',
  'Fundamentals of Mechanical Engineering': 'FME',
  'Industrial Engineering in Apparel Production': 'IEAP',
  'Industrial Management': 'IM',
  'Introduction to Apparel Engineering': 'IAE',
  'Knitting-I': 'Knit-1',
  'Knitting-II': 'Knit-2',
  'Long Staple Spinning': 'LSS',
  'Man-made Textile Fibres': 'MMTF',
  'Mathematics-I': 'Math-1',
  'Mathematics-II': 'Math-2',
  'Modern Yarn Manufacturing': 'MYM',
  'Natural Textile Fibres': 'NTF',
  'Physics-I': 'Phy-1',
  'Physics-II': 'Phy-2',
  'Polymer Science & Engineering': 'PSE',
  'Process Control in Spinning': 'PCS',
  'Production Planning & Control': 'PPC',
  'Quality Management': 'QM',
  'Short Staple Spinning-I': 'SSS-1',
  'Short Staple Spinning-II': 'SSS-2',
  'Special Apparel Production': 'SAP',
  'Special Fabric Production': 'SFP',
  'Special Wet Processing': 'SWP',
  'Special Yarn Manufacturing': 'SYM',
  'Technical & Functional Textiles': 'TFT',
  'Technical Textile': 'TT',
  'Testing and Quality Control of Finished Textiles': 'TQCFT',
  'Textile & Apparel Merchandizing': 'TAM',
  'Textile Coloration-I': 'TC-1',
  'Textile Coloration-II': 'TC-2',
  'Textile Finishing': 'TF',
  'Textile Physics': 'TP',
  'Textile Testing and Quality Control': 'TTQC',
  'Theory of Color Physics': 'TCP',
  'Utility Machinery': 'UM',
  'Weaving Preparatory Process': 'WPP',
  'Weaving-I': 'WV-1',
  'Weaving-II': 'WV-2',
  'Wet Preparatory Process': 'WPP',
  'Wet Processing Machinery': 'WPM',
  'Wet Processing-I': 'WP-1',
  'Wet Processing-II': 'WP-2',
  'Yarn Manufacturing-I': 'YM-1',
  'Yarn Manufacturing-II': 'YM-2',
};

export function formatSubjectLabel(subjectName) {
  const short = SUBJECT_SHORT_FORMS[subjectName];
  return short ? `${subjectName} [${short}]` : subjectName;
}
