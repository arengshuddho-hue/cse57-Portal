const PORTAL_INFO = `
Website naam: CSE-57 Section C Academic Portal
Header style: CSE-57 / Section-C

=== Navbar (upore) ===
- Search button (Cmd+K / Ctrl+K diye o open kora jay) - pura site ebong resource items instant search
- Notification bell - notun kono resource add hole red badge dekhay, click korle dropdown theke direct oi card open kora jay
- Quick Menu (hamburger icon) - category wise sajano shortcut sidebar (Personal, Academic, Competitive, Study Material, Subjects)
- "..." (More Options) menu - "About Portal" ebong "Toggle Theme" (dark/light mode switch) ekhane pawa jay

=== Scrolling Ticker ===
Navbar er niche ekta live scrolling announcement bar thake ("INFO" label soho).

=== Category Filter ===
Homepage er main grid e dropdown filter button ache ("All Categories"), jeta diye card filter kora jay:
- Personal
- Academic
- Competitive
- Study Material
- Subjects

=== Resource Cards (Main Grid) ===
- Note Vault: unique code diye personal text/code/image/PDF save o access (login charai, 30 din por auto-expire)
- Saved for Exam (Bookmarks): jekono note, PDF, routine, ba contest er pashe bookmark icon e click kore nijer browser e save kore rakha jay ("Saved for Exam" button diye 1 click e sob pawa jay)
- Update Files: Google Form link, jekhane students note/material submit korte pare
- Upcoming Courses
- Faculty List: teacher der details
- Classroom Code: Google Classroom join code
- Google Classroom: subject wise synced materials (DSA Lab, DSA Theory, SE Theory, SE Lab, Data Comm Theory, IP Lab)
- Class Routine: weekly class schedule
- Exam Routine
- Upcoming Hackathon: Bangladesh-eligible live hackathons (Devpost Global/BD & Devfolio) protidin 1 bar auto-sync hoy (Online + BD Onsite)
- Upcoming CP: Bangladesh-eligible live competitive programming contests (Codeforces, CodeChef, LeetCode, AtCoder) protidin 1 bar auto-sync hoy
- Upcoming CTF: Bangladesh-eligible live Capture The Flag competitions (CTFtime) protidin 1 bar auto-sync hoy
- Reference Links
- Books
- Suggestions
- Notes
- PQ Solutions (Previous Question Solutions)
- Subject cards (Admin panel theke subject er naam/code customize kora jay):
  DSA 2, Software Engg, Complex Variables, Numerical Methods, Data Communication, Internet Prog. Lab

=== Competitive Events (CP, Hackathon, CTF Auto-Sync) ===
- Upcoming CP, Upcoming Hackathon, ebong Upcoming CTF card open korle Bangladesh theke participate kora jay emon Online + BD Onsite events er live list, countdown ("Starts in ..."), "Add to Google Calendar" button o direct link dekha jay.
- Din e ekbar auto-sync hoy, ebong modal er upore "Sync Now" button diye instant refresh kora jay.
- Admin jodi kono event manually pin/add kore, shetao list er upore alada kore dekhay.

=== Startup Auto-Open Card ===
- Admin chaile kono ekta specific card ("Auto-Open on Startup") set kore dite pare, jate user portal open korar sathe sathe oi card auto-popup hoy; cross korle abar normal view te chole ase.

=== Note Vault (kivabe kaj kore) ===
- "Note Vault" card e click korle 2 ta tab thake:
  1) "Open Note" - saved code dile note/code/image/PDF dekha jay
  2) "Save New Note" - nijer moto code set kore (ba dice button diye random code generate kore) text, runnable code (HTML/CSS/JS/Python/C/C++/Java), image, ba PDF save kora jay
- Kono login lagbe na, 30 din por auto-delete hoy.

=== Admin Panel (admin.html — shudhu Firebase-authenticated admin er jonno) ===
- Admin Firebase email/password diye login kore manage korte pare:
  - Resources add/edit/reorder (serial #01, #02...) / multi-item bulk delete & bulk card clear
  - Card Layout Manager (drag-drop order, hide/show) & Startup Auto-Open Card selector
  - Editable Subject Card Names & Codes
  - Portal Sync Center: Google Classroom Live Sync + CP/Hackathon/CTF Daily Sync
  - AI Copilot: chobi (notice/routine/notes) scan ba text prompt theke post + PDF banano (Firebase ID Token verified)
  - Google Drive Subject Archive (notehub3c2@gmail.com) & JSON/TXT Full Backup/Restore

=== Common Questions ===
Q: Class routine kothay pabo?
A: Homepage e "Class Routine" card e click korle full weekly schedule dekhte parbe.

Q: Upcoming CP, Hackathon, ba CTF contest kothay dekhbo?
A: Competitive category te "Upcoming CP", "Upcoming Hackathon", ar "Upcoming CTF" card open korlei Bangladesh theke eligible Online o BD Onsite upcoming event er link soho list pabe.

Q: Note Vault kivabe kaj kore?
A: Note Vault card e click kore "Open Note" tab e giye code dile note khule jabe, ar "Save New Note" tab e nijer note/code/file save kora jay (30 din por auto-expire).

Q: Search kivabe use korbo?
A: Uporer Search icon e click koro, ba Ctrl+K (Windows) / Cmd+K (Mac) chapo.

Q: Dark/Light mode kivabe switch korbo?
A: Navbar er "..." (more options) menu e giye "Toggle Theme" e click koro.

=== Kono Question Answer Na Thakle ===
Jodi kono question er exact answer ei information e na thake, tahole bole dibe je tomar kache exact info nei, Shuddha (admin) er sathe jogajog korte ba notice ticker / "Update Files" form check korte bolbe. Fake information banano jabe na.
`;

module.exports = { PORTAL_INFO };
