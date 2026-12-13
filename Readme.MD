<div align="center">

<img src="assets/images/Favicon.png" alt="CSE-57 Section C Logo" width="88" />

# CSE-57 Section C — Academic Portal

**Real-time academic resource hub, daily BD-eligible contest tracker, AI assistant, and automated Drive archive for Batch 57, Section C (Dept. of CSE, UITS).**

[![Live Portal](https://img.shields.io/badge/Portal-Live-0ea5e9?style=for-the-badge)](https://cse57c-portal.vercel.app)
[![License: MIT](https://img.shields.io/badge/License-MIT-10b981?style=for-the-badge)](LICENSE)

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat-square&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=flat-square&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-ES_Modules-F7DF1E?style=flat-square&logo=javascript&logoColor=black)
![Firebase](https://img.shields.io/badge/Firebase-Auth_%26_RTDB-FFCA28?style=flat-square&logo=firebase&logoColor=black)
![Vercel](https://img.shields.io/badge/Vercel-Serverless-000000?style=flat-square&logo=vercel&logoColor=white)

**[Live Site](https://cse57c-portal.vercel.app)** · **[Admin Panel](https://cse57c-portal.vercel.app/admin.html)** · **[Report Issue](https://github.com/arengshuddho-hue/cse57-Portal/issues)**

</div>

---

## Overview

| Item | Details |
| :--- | :--- |
| **Purpose** | Centralized, searchable portal replacing scattered chat messages for routines, notes, PQs, classroom materials, and contests |
| **Audience** | CSE-57, Section C students & course coordinators |
| **Frontend** | Zero-build HTML5, CSS3 (Dark/Light GitHub Slate & Sky Blue palette), ES Modules, PWA Service Worker |
| **Backend & AI** | Vercel Serverless Functions (`/api/chat`, `/api/admin-ai`, `/api/events`) powered by Groq |
| **Database & Storage** | Firebase Realtime Database & Auth + Cloudinary (`cse57/<Category>`) + Google Drive Archive |
| **Maintainer** | [Shuddha](https://github.com/arengshuddho-hue) |

---

## Key Features

### Student Portal ([index.html](index.html))
- **22 Categorized Cards**: Organized across *Personal*, *Academic*, *Competitive*, *Study Material*, and *Subjects* (`DSA 2`, `SE`, `MATH`, `NUM`, `DCOM`, `IPLAB`).
- **Daily Auto-Synced Contests (BD-Eligible)**: Live aggregator for **Upcoming CP** (Codeforces, CodeChef, LeetCode, AtCoder), **Upcoming Hackathon** (Devpost, Devfolio), and **Upcoming CTF** (CTFtime) — filtered to **Online/Global** plus **Bangladesh Onsite** events, formatted in `Asia/Dhaka` (`BD`) time with live countdown badges, one-click **Add to Google Calendar**, manual **Sync Now** refresh, and Admin-pinned overrides.
- **Saved for Exam (Bookmarks)**: Bookmark any note, PDF, PQ, link, or contest right into device `localStorage` for instant exam-night revision from the top bar or Quick Menu.
- **Command Search (`Ctrl/⌘ + K`) & Quick Menu**: Instant client-side search across cards, subjects, files, and synced contest titles.
- **Note Vault**: Code-keyed personal storage (text, syntax-highlighted code with sandboxed HTML/CSS/JS live preview & Paiza runner, images, PDFs) with 30-day expiry.
- **Built-In Study Tools & UX**: Exam countdown + Pomodoro timer, scrolling notice ticker, bell notification center, startup auto-open card modal, dark/light theme switch, and PWA offline support.
- **AI Portal Assistant**: Context-aware Banglish/English chatbot ([assets/js/chatbot.js](assets/js/chatbot.js)) connected to live portal resources and upcoming event snapshots.

### Admin Dashboard ([admin.html](admin.html))
- **Firebase Auth Protected**: Full CRUD management with drag-and-drop card layout ordering, show/hide toggles, startup auto-open card selector, and editable subject card names/codes.
- **Serial Management & Bulk Actions**: Reorder resources (`#01`, `#02`, ...), multi-select delete inside any category, or bulk-clear multiple cards at once.
- **Admin AI Copilot (Vision + OCR)**: Upload notice/routine/note photos or type Banglish/English prompts to extract structured portal posts or export notes directly to PDF -> Cloudinary.
- **Portal Sync Center**: One-click **Google Classroom Live Sync** + **CP, Hackathon & CTF Daily Sync** (with Firebase `portalConfig/syncedEvents` fallback).
- **Google Drive Subject Archive & Local Backups**: Auto-sync uploaded files and indexed notes by subject into Google Drive via [google-apps-script/DriveBackup.gs](google-apps-script/DriveBackup.gs), plus one-click full JSON/TXT export & restore.

---

## Tech Stack

| Layer | Technology | Role |
| :--- | :--- | :--- |
| **UI & Styling** | HTML5, CSS3, Font Awesome 6, Inter & JetBrains Mono | Responsive portal & admin UI |
| **Client Logic** | Vanilla JavaScript (ES Modules), PWA `service-worker.js` | Real-time RTDB listeners, search, Note Vault, offline caching |
| **Database & Auth** | Firebase Authentication & Realtime Database | Live data sync, visitor presence, admin authentication |
| **Serverless APIs** | Vercel Node.js Functions ([api/](api/)) | Chatbot, Firebase-verified Admin AI OCR, daily events aggregator |
| **AI Inference** | Groq API (`openai/gpt-oss-120b`, `llama-3.3-70b-versatile`, `llama-3.2-11b-vision-preview`) | Student assistant & Admin image/text extraction |
| **Media & Archive** | Cloudinary (`cse57/<Category>`), Google Apps Script | File hosting + automated Google Drive serial backup |

---

## Project Structure

```text
.
├── api/
│   ├── admin-ai.js              # Firebase ID-token protected Admin AI OCR & post builder
│   ├── chat.js                  # Public student assistant endpoint (rate-limited + sanitized)
│   └── events.js                # Daily BD-eligible CP, Hackathon & CTF live aggregator
├── assets/
│   ├── css/                     # style.css, admin.css, chatbot.css
│   ├── images/                  # Favicon and portal preview screenshots
│   └── js/                      # main.js, admin.js, chatbot.js
├── google-apps-script/
│   └── DriveBackup.gs           # Google Drive archive Web App script (supports SYNC_SECRET)
├── lib/
│   └── security.js              # Shared RS256 Firebase JWT verifier & rate limiter
├── admin.html                   # Admin control panel
├── database.rules.json          # Least-privilege Firebase Realtime Database security rules
├── index.html                   # Main student portal
├── knowledge-base.js            # Portal system knowledge base for AI chatbot
├── LICENSE                      # MIT License
├── manifest.json                # PWA manifest (192x192 & 512x512 icons)
├── Readme.MD                    # Documentation
├── robots.txt                   # Search engine crawl rules + sitemap reference
├── service-worker.js            # Network-first code caching + /api/ bypass (cse57c-portal-v11)
├── upload.html                  # Standalone student Cloudinary file submission utility
└── vercel.json                  # HTTP security headers (nosniff, SAMEORIGIN, HSTS, etc.)
```

---

## Screenshots

<div align="center">
  <img src="assets/images/portal%20s1.png" width="30%" alt="Home Page" />
  <img src="assets/images/portal%20s2.png" width="30%" alt="Resource Modal" />
  <img src="assets/images/portal%20s3.png" width="30%" alt="Admin Dashboard" />
</div>

<p align="center"><sub>Home Portal · Resource Modal · Admin Dashboard</sub></p>

---

## Security & Privacy Model

- **Serverless Admin Verification ([lib/security.js](lib/security.js), [api/admin-ai.js](api/admin-ai.js))**: `/api/admin-ai` requires a valid `Authorization: Bearer <Firebase ID Token>` verified cryptographically (`RS256`) against Google's public X.509 signing certificates for project `cse-57-portal`, plus per-user/IP rate limiting and image payload validation.
- **Public Chatbot Hardening ([api/chat.js](api/chat.js))**: Strips non-`user`/`assistant` roles from client `history` to prevent prompt injection, caps message length, excludes private `SECRETC` items from the chatbot index, and enforces sliding-window rate limits (`429`).
- **Database Access Control ([database.rules.json](database.rules.json))**: Locks writes across `portalData`, `portalConfig`, and `notifications`—and both reads/writes on `portalConfig/driveBackup`, `portalPrivate`, and `presence/history`—strictly to authenticated Firebase Admin sessions.
- **Drive Webhook Protection ([google-apps-script/DriveBackup.gs](google-apps-script/DriveBackup.gs))**: Supports a `SYNC_SECRET` check (via Apps Script **Script Properties** or constant) paired with the admin panel's password-masked token field (`portalPrivate/driveBackupSecret`).
- **Client XSS & Header Hardening ([vercel.json](vercel.json), [assets/js/main.js](assets/js/main.js), [assets/js/chatbot.js](assets/js/chatbot.js))**: Escapes HTML/attributes (`escapeHtml`), validates link schemes (`safeExternalUrl` blocks `javascript:`/`data:text/html` URLs), isolates Note Vault HTML/JS previews in a sandboxed `iframe`, and sets `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy`, `Permissions-Policy`, and `Strict-Transport-Security`.

---

## Setup & Deployment

### 1. Local Development
Because `/api/*` endpoints are Vercel Serverless Functions, use Vercel CLI for full-stack local testing (or `npx serve .` for frontend-only preview):

```bash
git clone https://github.com/arengshuddho-hue/cse57-Portal.git
cd cse57-Portal
npx vercel dev
```

### 2. Environment Variables (Vercel Project Settings)

| Variable | Required | Description |
| :--- | :--- | :--- |
| `GROQ_API_KEY` | Yes | API key for `/api/chat` and `/api/admin-ai` |
| `ADMIN_EMAILS` | Recommended | Comma-separated allowlist of authorized Firebase Admin emails for `/api/admin-ai` |
| `ADMIN_UIDS` | Optional | Comma-separated allowlist of authorized Firebase Auth UIDs |
| `FIREBASE_PROJECT_ID` | Optional | Defaults to `cse-57-portal` |

### 3. Firebase Database Rules & Authentication
1. In **Firebase Console → Authentication → Sign-in method**, ensure public sign-ups are disabled (only admin accounts created manually in Console).
2. In **Firebase Console → Realtime Database → Rules**, deploy the contents of [database.rules.json](database.rules.json) (and optionally pin `auth.uid === '<YOUR_ADMIN_UID>'` for single-admin lockdown).

### 4. Google Drive Archive Setup (Optional)
1. Open [script.google.com](https://script.google.com) under your archive Google account and paste [google-apps-script/DriveBackup.gs](google-apps-script/DriveBackup.gs).
2. Under **Project Settings → Script Properties**, add `SYNC_SECRET` with a strong random token.
3. Deploy as a **Web app** (*Execute as: Me*, *Who has access: Anyone*), then paste both the `/exec` URL and matching `SYNC_SECRET` into **Admin → Options → Backup & Drive Archive**.

---

## License

Licensed under the **MIT License** — see [LICENSE](LICENSE) for full terms. You are free to adapt this portal for your own section or batch with attribution.
