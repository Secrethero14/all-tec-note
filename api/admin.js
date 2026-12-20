import { createClient } from '@supabase/supabase-js';

function getServiceClient() {
  const url = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return null;
  return createClient(url, serviceKey, {
    auth: { persistSession: false },
  });
}

async function verifyAdmin(supabase, email, passcode) {
  const expectedPasscode = process.env.ADMIN_PASSCODE || '';
  if (!expectedPasscode || passcode !== expectedPasscode) {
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

  const supabase = getServiceClient();
  if (!supabase) {
    return res.status(500).json({
      error: 'Missing VITE_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY on server',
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
        return res.status(500).json({ error: resourcesRes.error.message });
      }

      return res.status(200).json({
        ok: true,
        resources: resourcesRes.data || [],
        campuses: campusesRes.data || [],
        admins: adminsRes.data || [],
      });
    }

    if (action === 'create') {
      const row = {
        ...payload,
        status: 'approved',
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

    if (action === 'approve') {
      const { id, title } = payload || {};
      const updates = { status: 'approved' };
      if (title) updates.title = title;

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
