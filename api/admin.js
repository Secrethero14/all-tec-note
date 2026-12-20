import crypto from 'node:crypto';
import { createClient } from '@supabase/supabase-js';

function safeCompare(a, b) {
  const bufA = Buffer.from(String(a || ''), 'utf8');
  const bufB = Buffer.from(String(b || ''), 'utf8');
  if (bufA.length !== bufB.length || bufA.length === 0) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function isValidHttpUrl(url) {
  return /^https?:\/\//i.test((url || '').trim());
}

function normalizeSupabaseUrl(raw) {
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

function getServiceClient() {
  const url = normalizeSupabaseUrl(
    process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL
  );
  const serviceKey = String(process.env.SUPABASE_SERVICE_ROLE_KEY || '')
    .trim()
    .replace(/^['"]|['"]$/g, '');
  if (!url || !serviceKey) return { client: null, error: 'Missing VITE_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY on server' };
  if (serviceKey.startsWith('sb_publishable_')) {
    return {
      client: null,
      error: 'SUPABASE_SERVICE_ROLE_KEY is set to a Publishable key (sb_publishable_...). Please replace it in Vercel with your Supabase Secret key (sb_secret_...) or service_role key.',
    };
  }
  return {
    client: createClient(url, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    }),
    error: null,
  };
}

async function verifyAdmin(supabase, email, passcode) {
  const expectedPasscode = process.env.ADMIN_PASSCODE || '';
  if (!safeCompare(passcode, expectedPasscode)) {
    return { ok: false, error: 'Invalid passcode' };
  }

  const cleanEmail = (email || '').trim().toLowerCase();
  if (!cleanEmail) {
    return { ok: false, error: 'Admin Gmail is required' };
  }

  const envEmails = (process.env.ADMIN_EMAILS || '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);

  if (envEmails.includes(cleanEmail)) {
    return { ok: true, email: cleanEmail, isMaster: true };
  }

  const { data } = await supabase
    .from('admin_users')
    .select('email')
    .eq('email', cleanEmail)
    .maybeSingle();

  if (data?.email) {
    return { ok: true, email: cleanEmail, isMaster: false };
  }

  return { ok: false, error: 'This Gmail is not authorized for Admin Panel' };
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { client: supabase, error: clientError } = getServiceClient();
  if (!supabase) {
    return res.status(500).json({
      error: clientError || 'Missing VITE_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY on server',
    });
  }

  try {
    const { action, email, passcode, payload } = req.body || {};
    const auth = await verifyAdmin(supabase, email, passcode);
    if (!auth.ok) {
      return res.status(401).json({ error: auth.error });
    }

    if (action === 'login') {
      return res.status(200).json({ ok: true, email: auth.email, isMaster: auth.isMaster });
    }

    if (action === 'list') {
      const [resourcesRes, campusesRes, adminsRes] = await Promise.all([
        supabase
          .from('resources')
          .select('*')
          .order('created_at', { ascending: false }),
        supabase
          .from('campus_sessions')
          .select('*')
          .order('sort_order', { ascending: true }),
        supabase
          .from('admin_users')
          .select('*')
          .order('created_at', { ascending: false }),
      ]);

      if (resourcesRes.error) {
        const msg = resourcesRes.error.message || 'Failed to read resources';
        const hint = /permission denied/i.test(msg)
          ? ' — Run the GRANT SQL from supabase-security-patch.sql in Supabase SQL Editor and ensure SUPABASE_SERVICE_ROLE_KEY uses the Secret / service_role key.'
          : '';
        return res.status(500).json({ error: `${msg}${hint}` });
      }

      return res.status(200).json({
        ok: true,
        resources: resourcesRes.data || [],
        campuses: campusesRes.data || [],
        admins: adminsRes.data || [],
      });
    }

    if (action === 'create') {
      const p = payload || {};
      if (!isValidHttpUrl(p.link)) {
        return res.status(400).json({ error: 'Link must start with http:// or https://' });
      }
      const row = {
        id: p.id,
        kind: p.kind,
        dept: p.dept,
        level_term: p.level_term,
        subject: p.subject,
        targets: Array.isArray(p.targets) ? p.targets : [],
        title: String(p.title || '').slice(0, 300),
        source_type: p.source_type,
        link: String(p.link || '').trim(),
        campus: p.campus || null,
        session: p.session || null,
        ct_number: p.ct_number || null,
        note_scope: p.note_scope || null,
        solve_format: p.solve_format || null,
        solved_up_to: p.solved_up_to || null,
        author_name: p.author_name || null,
        student_id: p.student_id || null,
        author_campus: p.author_campus || null,
        uploader: String(p.uploader || 'Admin').slice(0, 120),
        status: 'approved',
        views: 0,
        stars: 0,
      };
      const { data, error } = await supabase
        .from('resources')
        .insert(row)
        .select('*')
        .single();

      if (error) {
        return res.status(400).json({ error: error.message });
      }
      return res.status(200).json({ ok: true, item: data });
    }

    if (action === 'approve' || action === 'update') {
      const p = payload || {};
      const { id } = p;
      if (!id) {
        return res.status(400).json({ error: 'Resource ID is required' });
      }

      const updates = {};
      if (action === 'approve') {
        updates.status = 'approved';
      } else if (p.status === 'pending' || p.status === 'approved') {
        updates.status = p.status;
      }

      if (p.link !== undefined) {
        if (!isValidHttpUrl(p.link)) {
          return res.status(400).json({ error: 'Link must start with http:// or https://' });
        }
        updates.link = String(p.link).trim();
      }
      if (p.title !== undefined) updates.title = String(p.title || '').slice(0, 300);
      if (p.kind !== undefined) updates.kind = p.kind;
      if (p.dept !== undefined) updates.dept = p.dept;
      if (p.level_term !== undefined) updates.level_term = p.level_term;
      if (p.subject !== undefined) updates.subject = p.subject;
      if (Array.isArray(p.targets)) updates.targets = p.targets;
      if (p.source_type !== undefined) updates.source_type = p.source_type;
      if (p.campus !== undefined) updates.campus = p.campus || null;
      if (p.session !== undefined) updates.session = p.session || null;
      if (p.ct_number !== undefined) updates.ct_number = p.ct_number || null;
      if (p.note_scope !== undefined) updates.note_scope = p.note_scope || null;
      if (p.solve_format !== undefined) updates.solve_format = p.solve_format || null;
      if (p.solved_up_to !== undefined) updates.solved_up_to = p.solved_up_to || null;
      if (p.uploader !== undefined) updates.uploader = String(p.uploader || 'Student').slice(0, 120);

      const { data, error } = await supabase
        .from('resources')
        .update(updates)
        .eq('id', id)
        .select('*')
        .single();

      if (error) {
        return res.status(400).json({ error: error.message });
      }
      return res.status(200).json({ ok: true, item: data });
    }

    if (action === 'delete') {
      const { id } = payload || {};
      const { error } = await supabase.from('resources').delete().eq('id', id);
      if (error) {
        return res.status(400).json({ error: error.message });
      }
      return res.status(200).json({ ok: true });
    }

    if (action === 'add_session') {
      if (!auth.isMaster) {
        return res.status(403).json({ error: 'Only Master Admin can manage sessions' });
      }
      const { sessionName, campusIds } = payload || {};
      const cleanSession = (sessionName || '').trim();
      if (!cleanSession) {
        return res.status(400).json({ error: 'Session name is required' });
      }

      const { data: rows, error: fetchErr } = await supabase
        .from('campus_sessions')
        .select('*');
      if (fetchErr) {
        return res.status(400).json({ error: fetchErr.message });
      }

      const targetIds = Array.isArray(campusIds) && campusIds.length > 0
        ? campusIds
        : (rows || []).map((r) => r.campus_id);

      for (const row of rows || []) {
        if (!targetIds.includes(row.campus_id)) continue;
        const current = Array.isArray(row.sessions) ? row.sessions : [];
        if (!current.includes(cleanSession)) {
          await supabase
            .from('campus_sessions')
            .update({ sessions: [...current, cleanSession] })
            .eq('campus_id', row.campus_id);
        }
      }

      const { data: updated } = await supabase
        .from('campus_sessions')
        .select('*')
        .order('sort_order', { ascending: true });
      return res.status(200).json({ ok: true, campuses: updated || [] });
    }

    if (action === 'add_admin') {
      if (!auth.isMaster) {
        return res.status(403).json({ error: 'Only Master Admin can add admins' });
      }
      const newEmail = (payload?.email || '').trim().toLowerCase();
      if (!newEmail || !newEmail.includes('@')) {
        return res.status(400).json({ error: 'Valid Gmail is required' });
      }
      const { data, error } = await supabase
        .from('admin_users')
        .upsert({ email: newEmail, added_by: auth.email })
        .select('*')
        .single();
      if (error) {
        return res.status(400).json({ error: error.message });
      }
      return res.status(200).json({ ok: true, admin: data });
    }

    if (action === 'remove_admin') {
      if (!auth.isMaster) {
        return res.status(403).json({ error: 'Only Master Admin can remove admins' });
      }
      const targetEmail = (payload?.email || '').trim().toLowerCase();
      const { error } = await supabase
        .from('admin_users')
        .delete()
        .eq('email', targetEmail);
      if (error) {
        return res.status(400).json({ error: error.message });
      }
      return res.status(200).json({ ok: true });
    }

    return res.status(400).json({ error: 'Unknown action' });
  } catch (err) {
    console.error('Admin API error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}
