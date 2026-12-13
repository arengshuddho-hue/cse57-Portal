const { PORTAL_INFO } = require('../knowledge-base.js');
const { getClientIp, checkRateLimit, fetchWithTimeout } = require('../lib/security.js');

const RTDB_URL = 'https://cse-57-portal-default-rtdb.firebaseio.com/portalData.json';
const SYNCED_EVENTS_URL = 'https://cse-57-portal-default-rtdb.firebaseio.com/portalConfig/syncedEvents.json';
const MAX_MESSAGE_CHARS = 1000;
const MAX_HISTORY_TURNS = 8;
const MAX_HISTORY_ITEM_CHARS = 600;

const CATEGORY_LABELS = {
  DSA2: 'DSA 2',
  SE: 'Software Engg',
  MATH: 'Complex Variables',
  NUM: 'Numerical Methods',
  DCOM: 'Data Communication',
  IPLAB: 'Internet Prog. Lab',
  LINKS: 'Reference Links',
  COURSES: 'Upcoming Courses',
  FACULTY: 'Faculty List',
  CLASSROOM: 'Classroom Code',
  GC_DSA_LAB: 'DSA Lab (Google Classroom)',
  GC_DSA_THEORY: 'DSA II Theory (Google Classroom)',
  GC_SE_THEORY: 'SE Theory (Google Classroom)',
  GC_SE_LAB: 'SE Lab (Google Classroom)',
  GC_DCOM_THEORY: 'Data Comm Theory (Google Classroom)',
  GC_IPLAB: 'IP Lab (Google Classroom)',
  CLSROUTINE: 'Class Routine',
  HACKATHON: 'Upcoming Hackathon',
  CP: 'Upcoming CP',
  CTF: 'Upcoming CTF',
  PQS: 'PQ Solutions',
  ROUTINE: 'Exam Routine',
  NOTES: 'Notes',
  SUG: 'Suggestions',
  BOOKS: 'Books',
};

function buildResourceListing(portalData, syncedEvents) {
  const lines = [];

  if (portalData && typeof portalData === 'object') {
    for (const [catKey, items] of Object.entries(portalData)) {
      // Never expose TICKER notices as links or leak private SECRETC data to the public chatbot
      if (catKey === 'TICKER' || catKey === 'SECRETC' || !Array.isArray(items)) continue;
      const label = CATEGORY_LABELS[catKey] || catKey;

      items.forEach((item) => {
        if (!item) return;

        if (typeof item === 'string') {
          lines.push(`- [${label}] ${label} -> ${item}`);
          return;
        }

        const title = item.title || item.label || item.name || label;
        const type = item.type || 'link';
        const value = item.content || item.file || item.link || item.code || '';
        if (!value || type === 'text') return;

        lines.push(`- [${label}] ${title} -> ${value}`);
      });
    }
  }

  if (syncedEvents && typeof syncedEvents === 'object') {
    for (const key of ['CP', 'HACKATHON', 'CTF']) {
      const list = Array.isArray(syncedEvents[key]) ? syncedEvents[key].slice(0, 4) : [];
      const label = CATEGORY_LABELS[key] || key;
      list.forEach((ev) => {
        if (!ev || !ev.content) return;
        const whenPart = ev.when ? ` (${ev.when})` : '';
        lines.push(`- [${label} (${ev.platform || 'Live'})] ${ev.title || 'Event'}${whenPart} -> ${ev.content}`);
      });
    }
  }

  return lines.length ? lines.join('\n') : '(No live resource data available right now.)';
}

function sanitizeHistory(rawHistory) {
  if (!Array.isArray(rawHistory)) return [];
  return rawHistory
    .filter((item) => item && (item.role === 'user' || item.role === 'assistant') && typeof item.content === 'string')
    .slice(-MAX_HISTORY_TURNS)
    .map((item) => ({
      role: item.role,
      content: item.content.trim().slice(0, MAX_HISTORY_ITEM_CHARS)
    }))
    .filter((item) => item.content.length > 0);
}

async function fetchLiveResources() {
  try {
    const [dataRes, eventsRes] = await Promise.allSettled([
      fetchWithTimeout(RTDB_URL, {}, 5000),
      fetchWithTimeout(SYNCED_EVENTS_URL, {}, 4000)
    ]);
    const portalData = dataRes.status === 'fulfilled' && dataRes.value.ok
      ? await dataRes.value.json().catch(() => null)
      : null;
    const syncedEvents = eventsRes.status === 'fulfilled' && eventsRes.value.ok
      ? await eventsRes.value.json().catch(() => null)
      : null;
    return { portalData, syncedEvents };
  } catch (err) {
    console.error('Failed to fetch live portal data:', err);
    return { portalData: null, syncedEvents: null };
  }
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const rate = checkRateLimit('chat', getClientIp(req), 20, 60_000);
  if (!rate.allowed) {
    res.setHeader?.('Retry-After', String(rate.retryAfterSec));
    return res.status(429).json({ error: `Onek beshi request hoyeche. ${rate.retryAfterSec}s por abar try koro.` });
  }

  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const rawMessage = body.message;
  if (typeof rawMessage !== 'string' || !rawMessage.trim()) {
    return res.status(400).json({ error: 'Message required' });
  }
  const message = rawMessage.trim();
  if (message.length > MAX_MESSAGE_CHARS) {
    return res.status(400).json({ error: `Message too long (max ${MAX_MESSAGE_CHARS} characters)` });
  }

  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'AI service not configured' });
  }

  const { portalData, syncedEvents } = await fetchLiveResources();
  const resourceListing = buildResourceListing(portalData, syncedEvents);

  const systemPrompt = `Tumi CSE-57 Section C Academic Portal er official assistant.
Tomar kaj holo website er feature, navigation, ebong "kivabe use korte hoy"
shongkranto question er answer deya.

Niche website er shob information deya ache. Shudhu ei information use kore
answer dibe. Kono kichu na jana thakle bole dibe je tumi nishchit na, admin er
sathe jogajog korte bolbe.

Bangla ebong English mixed kore (jevabe Bangladeshi students kotha bole) reply
dibe, shudhu jodi user Bangla te question na kore. Answer choto o clear rakhba.

Jodi user kono note, PQ solution, boi, link, ba onno kono resource chay,
tahole "RESOURCE LINKS" list theke matching item khuje ora direct link ta
shorasori diye dibe (ekdom URL soho). Kokhono bolba na "card e giye dekho" —
jodi list e link thake, seta shorasori paste kore dibe. Jodi kono matching
resource na paw, tahole bole dibe je ekhono eta available na, ebong "Update
Files" form ba admin er kache jogajog korte bolba.

=== WEBSITE INFORMATION ===
${PORTAL_INFO}

=== RESOURCE LINKS (live, up-to-date) ===
${resourceListing}
`;

  // Groq OpenAI-compatible format (only verified user/assistant roles kept)
  const messages = [
    { role: 'system', content: systemPrompt },
    ...sanitizeHistory(body.history),
    { role: 'user', content: message },
  ];

  try {
    const response = await fetchWithTimeout('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'openai/gpt-oss-120b',
        messages: messages,
        max_tokens: 500,
      }),
    }, 15000);

    if (!response.ok) {
      const errText = await response.text();
      console.error('Groq API error:', errText);
      return res.status(500).json({ error: 'AI response failed' });
    }

    const data = await response.json();
    const reply =
      data.choices && data.choices[0] && data.choices[0].message
        ? data.choices[0].message.content
        : 'Answer generate kora jayni.';

    return res.status(200).json({ reply });
  } catch (err) {
    console.error('Server error:', err);
    return res.status(500).json({ error: 'Something went wrong' });
  }
};