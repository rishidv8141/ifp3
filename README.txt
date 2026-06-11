==========================================================
 EXTRAMARKS IFP — BOOK A DEMO FORM  (Next.js / Node.js)
==========================================================
No separate domain needed — the tech team can run this on the
existing Extramarks infra under any sub-domain or sub-path.
No external database, no third-party service, no API keys.

WHAT'S INSIDE
-------------
content/index.html        -> The IFP webpage. Every "Book a Demo"
                             button opens the popup form (Mobile, Name,
                             Role, Institute/School, City, Message).
app/route.js              -> Serves the webpage at "/"
app/api/save-lead/route.js-> Saves form submissions
app/admin/route.js        -> Admin panel at "/admin" (login, view all
                             leads, Export to Excel, Delete)
lib/store.js              -> Lead storage -> data/leads.json
config.js                 -> Admin login + secret. CHANGE BEFORE LIVE.
data/                     -> leads.json is created here automatically.

ADMIN LOGIN (change in config.js, or set env vars ADMIN_USER/ADMIN_PASS)
------------------------------------------------------------------------
URL      : https://<your-url>/admin
User ID  : admin
Password : Extramarks@2026
Also change SECRET in config.js to any long random string.

RUN LOCALLY (for testing)
-------------------------
Needs Node.js 18+ installed. In this folder:
    npm install
    npm run dev
Then open  http://localhost:3000  (form) and
           http://localhost:3000/admin  (admin panel).

FOR THE TECH TEAM (production)
------------------------------
1.  npm install
2.  npm run build
3.  npm start            (default port 3000; use  PORT=4000 npm start  to change)
    Recommended: keep it alive with PM2 ->  pm2 start npm --name ifp -- start

4.  Put it behind the existing domain with Nginx, either:
    a) Sub-domain (ifp.extramarks.com):
         location / { proxy_pass http://127.0.0.1:3000; }
    b) Sub-path (extramarks.com/ifp) — set BASE_PATH before build & start:
         BASE_PATH=/ifp npm run build
         BASE_PATH=/ifp npm start
         location /ifp { proxy_pass http://127.0.0.1:3000; }

5.  DATA: leads are stored in  data/leads.json  in this folder.
    - Keep the folder writable by the Node process.
    - Back it up like any file. It survives restarts and redeploys
      as long as the folder is kept.
    - Do NOT deploy on serverless platforms (e.g. Vercel free tier)
      — files don't persist there. Use a normal Node server / VM,
      which is the standard Extramarks setup.

NOTES
-----
- "Export to Excel" downloads a UTF-8 .csv that opens directly in
  Excel with all columns (Hindi text also works).
- Form has validation + a hidden honeypot field to silently drop bots.
- Admin session = signed HttpOnly cookie, 12 hours (config.js).
- To change form fields later: edit the form in content/index.html
  (search "BOOK DEMO FORM"), then add the matching field in
  app/api/save-lead/route.js and the table in app/admin/route.js.
