// Vercel Serverless Function: Daily Auto-Synced Upcoming CP, Hackathon & CTF Events (Bangladesh-Accessible)
const { getClientIp, checkRateLimit } = require('../lib/security.js');

const BD_LOCATION_RE = /(bangladesh|dhaka|chittagong|chattogram|sylhet|rajshahi|khulna|barishal|barisal|rangpur|mymensingh|comilla|cumilla|gazipur|savar|narayanganj|buet|kuet|ruet|cuet|duet|sust|nsu|brac|aiub|uits|diu|ewu|iut|aust)/i;
const ONLINE_LOCATION_RE = /^(online|global|worldwide|remote|anywhere|virtual|everywhere)$/i;

function isBangladeshLocation(text) {
  return BD_LOCATION_RE.test(String(text || ''));
}

function formatDhakaTime(ms) {
  try {
    return new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Dhaka',
      day: '2-digit',
      month: 'short',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    }).format(new Date(ms)) + ' BD';
  } catch (e) {
    return new Date(ms).toUTCString();
  }
}

function formatDurationSeconds(sec) {
  const s = Number(sec || 0);
  if (!s || s <= 0) return '';
  const mins = Math.round(s / 60);
  const days = Math.floor(mins / 1440);
  const hrs = Math.floor((mins % 1440) / 60);
  const rem = mins % 60;
  const parts = [];
  if (days) parts.push(`${days}d`);
  if (hrs) parts.push(`${hrs}h`);
  if (rem) parts.push(`${rem}m`);
  return parts.join(' ');
}

function getTodayDhakaKey() {
  try {
    return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Dhaka' }).format(new Date());
  } catch (e) {
    return new Date().toISOString().slice(0, 10);
  }
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 7000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      ...options,
      signal: controller.signal,
      headers: {
        'User-Agent': 'CSE57-Portal/1.0 (+https://github.com/arengshuddho-hue/cse57-Portal)',
        ...(options.headers || {})
      }
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchCodeforces() {
  const res = await fetchWithTimeout('https://codeforces.com/api/contest.list?gym=false');
  const data = await res.json();
  if (data.status !== 'OK' || !Array.isArray(data.result)) return [];
  const now = Date.now();
  return data.result
    .filter(c => c && c.phase === 'BEFORE' && c.startTimeSeconds && (c.startTimeSeconds * 1000) >= now - 3600000)
    .map(c => {
      const startMs = c.startTimeSeconds * 1000;
      return {
        type: 'event',
        platform: 'Codeforces',
        title: c.name,
        content: `https://codeforces.com/contests/${c.id}`,
        when: formatDhakaTime(startMs),
        duration: formatDurationSeconds(c.durationSeconds),
        mode: 'Online',
        startMs
      };
    });
}

async function fetchCodeChef() {
  const res = await fetchWithTimeout('https://www.codechef.com/api/list/contests/all');
  const data = await res.json();
  const list = Array.isArray(data.future_contests) ? data.future_contests : [];
  return list
    .filter(c => c && c.contest_code && c.contest_name)
    .map(c => {
      const startMs = Date.parse(c.contest_start_date_iso || c.contest_start_date || '') || 0;
      const durMin = Number(c.contest_duration || 0);
      return {
        type: 'event',
        platform: 'CodeChef',
        title: c.contest_name,
        content: `https://www.codechef.com/${c.contest_code}`,
        when: startMs ? formatDhakaTime(startMs) : (c.contest_start_date || ''),
        duration: durMin ? formatDurationSeconds(durMin * 60) : '',
        mode: 'Online',
        startMs
      };
    });
}

async function fetchLeetCode() {
  const res = await fetchWithTimeout('https://leetcode.com/graphql', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      query: '{ topTwoContests { title startTime duration titleSlug } }'
    })
  });
  const data = await res.json();
  const list = data?.data?.topTwoContests || [];
  const now = Date.now();
  return list
    .filter(c => c && c.titleSlug && c.startTime && (c.startTime * 1000) >= now - 3600000)
    .map(c => {
      const startMs = c.startTime * 1000;
      return {
        type: 'event',
        platform: 'LeetCode',
        title: c.title,
        content: `https://leetcode.com/contest/${c.titleSlug}`,
        when: formatDhakaTime(startMs),
        duration: formatDurationSeconds(c.duration),
        mode: 'Online',
        startMs
      };
    });
}

async function fetchAtCoder() {
  const res = await fetchWithTimeout('https://atcoder.jp/contests/');
  const html = await res.text();
  const tbodyMatch = html.match(/id="contest-table-upcoming"[\s\S]*?<tbody>([\s\S]*?)<\/tbody>/);
  if (!tbodyMatch) return [];

  const rows = tbodyMatch[1].match(/<tr>[\s\S]*?<\/tr>/g) || [];
  const items = [];
  for (const row of rows) {
    const timeMatch = row.match(/<time[^>]*>([^<]+)<\/time>/);
    const linkMatch = row.match(/href="(\/contests\/[^"]+)"[^>]*>([^<]+)<\/a>/);
    const tds = [...row.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map(m => m[1].replace(/<[^>]+>/g, '').trim());
    if (!linkMatch) continue;

    const rawTime = timeMatch ? timeMatch[1].trim().replace(' ', 'T') : '';
    const startMs = rawTime ? Date.parse(rawTime) : 0;
    const duration = tds[2] || '';
    items.push({
      type: 'event',
      platform: 'AtCoder',
      title: linkMatch[2].trim(),
      content: `https://atcoder.jp${linkMatch[1]}`,
      when: startMs ? formatDhakaTime(startMs) : rawTime,
      duration,
      mode: 'Online',
      startMs: Number.isFinite(startMs) ? startMs : 0
    });
  }
  return items;
}

function classifyHackathonMode(isOnline, locationText) {
  const loc = String(locationText || '').trim();
  if (isBangladeshLocation(loc)) return 'Onsite (BD)';
  if (isOnline || !loc || ONLINE_LOCATION_RE.test(loc) || /online/i.test(loc)) return 'Online';
  return null;
}

async function fetchDevpost() {
  const urls = [
    'https://devpost.com/api/hackathons?status[]=upcoming&status[]=open',
    'https://devpost.com/api/hackathons?status[]=upcoming&status[]=open&search=Bangladesh'
  ];
  const responses = await Promise.allSettled(urls.map(u => fetchWithTimeout(u).then(r => r.json())));
  const seen = new Set();
  const items = [];

  for (const res of responses) {
    if (res.status !== 'fulfilled' || !Array.isArray(res.value?.hackathons)) continue;
    for (const h of res.value.hackathons) {
      if (!h || !h.id || seen.has(h.id) || h.invite_only) continue;
      seen.add(h.id);

      const loc = h.displayed_location?.location || '';
      const mode = classifyHackathonMode(ONLINE_LOCATION_RE.test(loc) || /online/i.test(loc), loc);
      if (!mode) continue;

      const themes = Array.isArray(h.themes) ? h.themes.map(t => t.name).filter(Boolean).slice(0, 2).join(', ') : '';
      const whenParts = [h.submission_period_dates, h.time_left_to_submission].filter(Boolean);
      items.push({
        type: 'event',
        platform: 'Devpost',
        title: h.title,
        content: h.url,
        when: whenParts.join(' · ') || 'Open',
        duration: themes,
        mode,
        exactStart: false,
        startMs: h.open_state === 'upcoming' ? Date.now() + 86400000 : Date.now()
      });
    }
  }
  return items;
}

async function fetchDevfolio() {
  const res = await fetchWithTimeout('https://api.devfolio.co/api/hackathons?filter=application_open&page=1&limit=30');
  const data = await res.json();
  const list = Array.isArray(data.result) ? data.result : [];
  const items = [];

  for (const h of list) {
    if (!h || !h.slug || !h.name) continue;
    const locStr = [h.location, h.city, h.country].filter(Boolean).join(', ');
    const mode = classifyHackathonMode(!!h.is_online, locStr);
    if (!mode) continue;

    const startMs = h.starts_at ? Date.parse(h.starts_at) : 0;
    const endMs = h.ends_at ? Date.parse(h.ends_at) : 0;
    if (endMs && endMs < Date.now()) continue;

    items.push({
      type: 'event',
      platform: 'Devfolio',
      title: h.name,
      content: `https://${h.slug}.devfolio.co/`,
      when: startMs ? formatDhakaTime(startMs) : 'Applications Open',
      duration: locStr && mode === 'Onsite (BD)' ? locStr.slice(0, 40) : '',
      mode,
      startMs: Number.isFinite(startMs) ? startMs : 0
    });
  }
  return items;
}

async function fetchCTFtime() {
  const nowSec = Math.floor(Date.now() / 1000);
  const finishSec = nowSec + 45 * 86400;
  const res = await fetchWithTimeout(`https://ctftime.org/api/v1/events/?limit=40&start=${nowSec}&finish=${finishSec}`);
  const list = await res.json();
  if (!Array.isArray(list)) return [];

  const items = [];
  for (const ev of list) {
    if (!ev || !ev.title) continue;
    const isBdOnsite = isBangladeshLocation(ev.location) || isBangladeshLocation(ev.title);
    if (ev.onsite && !isBdOnsite) continue;
    if (ev.restrictions && !/open|all/i.test(ev.restrictions)) continue;

    const startMs = ev.start ? Date.parse(ev.start) : 0;
    const finishMs = ev.finish ? Date.parse(ev.finish) : 0;
    if (finishMs && finishMs < Date.now()) continue;

    const durDays = Number(ev.duration?.days || 0);
    const durHours = Number(ev.duration?.hours || 0);
    const durParts = [];
    if (durDays) durParts.push(`${durDays}d`);
    if (durHours) durParts.push(`${durHours}h`);

    items.push({
      type: 'event',
      platform: 'CTFtime',
      title: ev.title,
      content: ev.url || ev.ctftime_url,
      when: startMs ? formatDhakaTime(startMs) : '',
      duration: durParts.join(' '),
      mode: ev.onsite ? 'Onsite (BD)' : 'Online',
      startMs: Number.isFinite(startMs) ? startMs : 0
    });
  }
  return items;
}

function dedupeAndSort(items, limit = 25) {
  const seen = new Set();
  return items
    .filter(item => {
      if (!item || !item.content || !item.title) return false;
      const key = `${item.platform}|${item.content}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .sort((a, b) => (a.startMs || Number.MAX_SAFE_INTEGER) - (b.startMs || Number.MAX_SAFE_INTEGER))
    .slice(0, limit);
}

module.exports = async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const isFresh = req.query && (req.query.fresh === '1' || req.query.fresh === 'true');
  if (isFresh) {
    const rate = checkRateLimit('events-fresh', getClientIp(req), 6, 60_000);
    if (!rate.allowed) {
      res.setHeader?.('Retry-After', String(rate.retryAfterSec));
      return res.status(429).json({ error: `Fresh sync rate-limited. Retry in ${rate.retryAfterSec}s.` });
    }
    res.setHeader('Cache-Control', 'no-store');
  } else {
    // Cache at Vercel Edge CDN for 12h + stale-while-revalidate 12h (auto-syncs daily)
    res.setHeader('Cache-Control', 'public, s-maxage=43200, stale-while-revalidate=43200');
  }

  const settled = await Promise.allSettled([
    fetchCodeforces(),
    fetchCodeChef(),
    fetchLeetCode(),
    fetchAtCoder(),
    fetchDevpost(),
    fetchDevfolio(),
    fetchCTFtime()
  ]);

  const pick = (idx) => (settled[idx].status === 'fulfilled' ? settled[idx].value : []);

  const cpEvents = dedupeAndSort([
    ...pick(0),
    ...pick(1),
    ...pick(2),
    ...pick(3)
  ], 25);

  const hackEvents = dedupeAndSort([
    ...pick(4),
    ...pick(5)
  ], 25);

  const ctfEvents = dedupeAndSort(pick(6), 25);

  const sourceNames = ['Codeforces', 'CodeChef', 'LeetCode', 'AtCoder', 'Devpost', 'Devfolio', 'CTFtime'];
  const sources = {};
  sourceNames.forEach((name, idx) => {
    sources[name] = settled[idx].status === 'fulfilled'
      ? { ok: true, count: settled[idx].value.length }
      : { ok: false, error: settled[idx].reason?.message || 'Failed' };
  });

  return res.status(200).json({
    success: true,
    syncDate: getTodayDhakaKey(),
    syncedAt: Date.now(),
    CP: cpEvents,
    HACKATHON: hackEvents,
    CTF: ctfEvents,
    sources
  });
};
