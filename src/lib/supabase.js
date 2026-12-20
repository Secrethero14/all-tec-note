import { createClient } from '@supabase/supabase-js';

export function normalizeSupabaseUrl(raw) {
  const cleaned = String(raw || '').trim().replace(/^['"]|['"]$/g, '');
  if (!cleaned) return '';
  const dashMatch = cleaned.match(/supabase\.com\/dashboard\/project\/([a-z0-9]+)/i);
  if (dashMatch) {
    return `https://${dashMatch[1]}.supabase.co`;
  }
  try {
    return new URL(cleaned).origin;
  } catch {
    return cleaned.replace(/\/+$/, '');
  }
}

const supabaseUrl = normalizeSupabaseUrl(import.meta.env.VITE_SUPABASE_URL);
const supabaseAnonKey = String(import.meta.env.VITE_SUPABASE_ANON_KEY || '')
  .trim()
  .replace(/^['"]|['"]$/g, '');

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export function safeHref(url) {
  const trimmed = String(url || '').trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return '#';
}

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

export function dbRowToItem(row) {
  return {
    id: row.id,
    kind: row.kind,
    dept: row.dept,
    levelTerm: row.level_term,
    subject: row.subject,
    targets: Array.isArray(row.targets) ? row.targets : [],
    title: row.title,
    sourceType: row.source_type,
    link: row.link,
    campus: row.campus || '',
    session: row.session || undefined,
    ctNumber: row.ct_number || undefined,
    noteScope: row.note_scope || undefined,
    solveFormat: row.solve_format || undefined,
    solvedUpTo: row.solved_up_to || undefined,
    authorName: row.author_name || undefined,
    studentId: row.student_id || undefined,
    authorCampus: row.author_campus || undefined,
    uploader: row.uploader || 'Student',
    status: row.status,
    views: row.views || 0,
    stars: row.stars || 0,
    createdAt: row.created_at
      ? String(row.created_at).slice(0, 10)
      : new Date().toISOString().slice(0, 10),
  };
}

export function itemToDbRow(item) {
  return {
    id: item.id,
    kind: item.kind,
    dept: item.dept,
    level_term: item.levelTerm,
    subject: item.subject,
    targets: item.targets || [],
    title: item.title,
    source_type: item.sourceType,
    link: item.link,
    campus: item.campus || null,
    session: item.session || null,
    ct_number: item.ctNumber || null,
    note_scope: item.noteScope || null,
    solve_format: item.solveFormat || null,
    solved_up_to: item.solvedUpTo || null,
    author_name: item.authorName || null,
    student_id: item.studentId || null,
    author_campus: item.authorCampus || null,
    uploader: item.uploader || 'Student',
    status: item.status || 'pending',
    views: item.views || 0,
    stars: item.stars || 0,
  };
}
