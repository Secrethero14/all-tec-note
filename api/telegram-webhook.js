// Vercel Serverless Function: /api/telegram-webhook
// Environment Variables required in Vercel:
// 1. TELEGRAM_BOT_TOKEN        -> Bot token from @BotFather
// 2. TELEGRAM_CHANNEL_ID       -> Public channel username, e.g. @TECNotesArchive
// 3. SITE_URL                  -> Optional, defaults to https://all-tec-note.vercel.app
// 4. VITE_SUPABASE_URL         -> Optional, enables duplicate file_unique_id detection
// 5. SUPABASE_SERVICE_ROLE_KEY -> Optional, enables duplicate file_unique_id detection

import { createClient } from '@supabase/supabase-js';

const userContextCache = new Map();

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

function getSupabase() {
  const url = normalizeSupabaseUrl(
    process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL
  );
  const key = String(process.env.SUPABASE_SERVICE_ROLE_KEY || '')
    .trim()
    .replace(/^['"]|['"]$/g, '');
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false } });
}

async function tgCall(token, method, payload) {
  const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return res.json();
}

function parseStartParam(param) {
  // Expected format: YE_L3_T1 -> { dept: 'YE', lt: 'L3-T1' }
  if (!param) return null;
  const parts = param.split('_');
  if (parts.length !== 3) return null;
  const dept = parts[0];
  const lt = `${parts[1]}-${parts[2]}`;
  if (!['YE', 'FE', 'WPE', 'AE'].includes(dept)) return null;
  if (!/^L[1-4]-T[1-2]$/.test(lt)) return null;
  return { dept, lt };
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(200).send('TEC Notes Telegram Bot Webhook is active.');
  }

  const webhookSecret = process.env.TELEGRAM_WEBHOOK_SECRET;
  if (webhookSecret) {
    const incomingSecret = req.headers['x-telegram-bot-api-secret-token'];
    if (incomingSecret !== webhookSecret) {
      return res.status(403).json({ error: 'Invalid webhook secret' });
    }
  }

  const token = process.env.TELEGRAM_BOT_TOKEN;
  const channelId = process.env.TELEGRAM_CHANNEL_ID;
  const siteUrl = (process.env.SITE_URL || 'https://all-tec-note.vercel.app').replace(/\/$/, '');

  if (!token || !channelId) {
    return res.status(500).json({ error: 'Missing TELEGRAM_BOT_TOKEN or TELEGRAM_CHANNEL_ID' });
  }

  try {
    const update = req.body;
    const message = update?.message;
    if (!message) {
      return res.status(200).json({ ok: true });
    }

    const chatId = message.chat.id;
    const text = message.text || '';

    // 1. Handle /start command (with optional deep-link context like /start YE_L3_T1)
    if (text.startsWith('/start')) {
      const startParam = text.split(' ')[1] || '';
      const ctx = parseStartParam(startParam);
      if (ctx) {
        userContextCache.set(chatId, ctx);
      }

      const contextText = ctx
        ? `\n\nSelected: *${ctx.dept} (${ctx.lt})*`
        : '';

      await tgCall(token, 'sendMessage', {
        chat_id: chatId,
        parse_mode: 'Markdown',
        text:
          `স্বাগতম! আপনার নোট বা CT প্রশ্নের *PDF* অথবা *PPTX / ডকুমেন্ট* ফাইল এই চ্যাটে পাঠিয়ে দিন।` +
          contextText +
          `\n\n*(নোট: সরাসরি ছবি নয়, ছবিগুলোকে PDF বানিয়ে পাঠান।)*` +
          `\n\nফাইল পাঠানোর সাথে সাথেই আমি পাবলিক লিঙ্ক দিয়ে দেব।`,
      });
      return res.status(200).json({ ok: true });
    }

    // 2. Reject raw photos (order breaks & 10-photo limit)
    if (message.photo) {
      await tgCall(token, 'sendMessage', {
        chat_id: chatId,
        text:
          'দুঃখিত, সরাসরি ছবি (Photo) আপলোড করা যাবে না—কারণ ১০টির বেশি ছবি একসাথে দেওয়া যায় না এবং সিরিয়াল নষ্ট হয়ে যায়।\n\nদয়া করে ছবিগুলোকে PDF বানিয়ে (অথবা PPTX/ডকুমেন্ট ফাইল হিসেবে) পাঠান।',
      });
      return res.status(200).json({ ok: true });
    }

    // 3. Handle uploaded document (PDF, PPTX, DOCX, etc.)
    if (!message.document) {
      await tgCall(token, 'sendMessage', {
        chat_id: chatId,
        text: 'দয়া করে একটি PDF, PPTX বা ডকুমেন্ট ফাইল পাঠান।',
      });
      return res.status(200).json({ ok: true });
    }

    const fileUniqueId = message.document.file_unique_id;
    const sb = getSupabase();
    if (sb && fileUniqueId) {
      const { data: existing } = await sb
        .from('resources')
        .select('link, title')
        .eq('file_unique_id', fileUniqueId)
        .limit(1)
        .maybeSingle();

      if (existing?.link) {
        await tgCall(token, 'sendMessage', {
          chat_id: chatId,
          disable_web_page_preview: true,
          text:
            `এই ফাইলটি ইতিমধ্যেই আমাদের আর্কাইভে রয়েছে (${existing.title})!\n\n` +
            `${existing.link}`,
          reply_markup: {
            inline_keyboard: [
              [
                {
                  text: '📋 Copy Link',
                  copy_text: { text: existing.link },
                },
              ],
            ],
          },
        });
        return res.status(200).json({ ok: true });
      }
    }

    // Copy message cleanly into the public channel
    const copyResult = await tgCall(token, 'copyMessage', {
      chat_id: channelId,
      from_chat_id: chatId,
      message_id: message.message_id,
    });

    if (!copyResult.ok) {
      await tgCall(token, 'sendMessage', {
        chat_id: chatId,
        text: 'চ্যানেলে আপলোড করতে সমস্যা হয়েছে। বটটি চ্যানেলের Admin কি না চেক করুন।',
      });
      return res.status(200).json({ ok: true });
    }

    const channelSlug = channelId.replace(/^@/, '');
    const liveLink = `https://t.me/${channelSlug}/${copyResult.result.message_id}`;

    const ctx = userContextCache.get(chatId);
    const returnUrl = new URL(siteUrl);
    if (ctx) {
      returnUrl.searchParams.set('dept', ctx.dept);
      returnUrl.searchParams.set('lt', ctx.lt);
    }
    returnUrl.searchParams.set('link', liveLink);

    await tgCall(token, 'sendMessage', {
      chat_id: chatId,
      disable_web_page_preview: true,
      text:
        `আপনার পাঠানো ফাইলটির পাবলিক লিংক ক্রিয়েট করা হয়েছে।\n` +
        `নিচের লিংকটি কপি করুন অথবা Return to Website বাটনে ক্লিক করুন:\n\n` +
        `${liveLink}`,
      reply_markup: {
        inline_keyboard: [
          [
            {
              text: '📋 Copy Link',
              copy_text: { text: liveLink },
            },
            {
              text: '🌐 Return to Website',
              url: returnUrl.toString(),
            },
          ],
        ],
      },
    });

    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error('Webhook error:', err);
    return res.status(200).json({ ok: true });
  }
}
