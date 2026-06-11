// Admin panel at /admin — login, view leads, export to Excel, delete.
// Credentials are in config.js (or ADMIN_USER / ADMIN_PASS env vars).
import crypto from 'crypto';
import { getLeads, deleteLead } from '../../lib/store';

const { ADMIN_USER, ADMIN_PASS, SECRET, SESSION_HOURS } = require('../../config');

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/* ---------- auth helpers (signed cookie, no extra packages) ---------- */
const sign = (exp) => crypto.createHmac('sha256', SECRET).update(String(exp)).digest('hex');

function makeToken() {
  const exp = Date.now() + SESSION_HOURS * 3600 * 1000;
  return `${exp}.${sign(exp)}`;
}

function isAuthed(req) {
  const cookie = req.headers.get('cookie') || '';
  const m = cookie.match(/emlf_admin=([^;]+)/);
  if (!m) return false;
  const [exp, sig] = m[1].split('.');
  if (!exp || !sig) return false;
  if (Number(exp) < Date.now()) return false;
  try {
    return crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(sign(exp)));
  } catch (e) {
    return false;
  }
}

const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const html = (body, status = 200, extraHeaders = {}) =>
  new Response(body, {
    status,
    headers: { 'Content-Type': 'text/html; charset=utf-8', ...extraHeaders },
  });

/* ---------- shared styles (same look as the website) ---------- */
const CSS = `
*{margin:0;padding:0;box-sizing:border-box}
body{font-family:'Manrope',sans-serif;background:#F6F0F8;color:#0A0918;min-height:100vh}
h1,h2{font-family:'Sora',sans-serif}
.topbar{background:linear-gradient(100deg,#FF5A1F,#E94612);color:#fff;padding:16px 28px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px}
.topbar h1{font-size:19px}
.topbar .actions{display:flex;gap:10px;flex-wrap:wrap}
.btn{display:inline-block;font-family:'Sora',sans-serif;font-weight:600;font-size:14px;padding:9px 18px;border-radius:10px;cursor:pointer;border:none;text-decoration:none;transition:.2s}
.btn-white{background:#fff;color:#E94612}
.btn-white:hover{transform:translateY(-1px)}
.btn-ghost{background:transparent;color:#fff;border:1.5px solid rgba(255,255,255,.6)}
.wrap{max-width:1240px;margin:26px auto;padding:0 20px}
.stat{background:#fff;border-radius:14px;padding:16px 22px;display:inline-block;margin-bottom:18px;box-shadow:0 8px 24px -14px rgba(20,16,43,.25)}
.stat b{font-family:'Sora',sans-serif;font-size:26px;color:#E94612}
.stat span{font-size:13px;color:#54545F;display:block}
.tablebox{background:#fff;border-radius:14px;overflow:auto;box-shadow:0 8px 24px -14px rgba(20,16,43,.25)}
table{width:100%;border-collapse:collapse;font-size:14px;min-width:900px}
th{background:#FDEDE6;font-family:'Sora',sans-serif;font-size:12px;letter-spacing:.05em;text-transform:uppercase;color:#7a2d00;text-align:left;padding:12px 14px;white-space:nowrap}
td{padding:12px 14px;border-top:1px solid rgba(20,16,43,.07);vertical-align:top}
tr:hover td{background:#FFF8F4}
td.msg{max-width:260px;color:#54545F}
.del{background:none;border:1px solid rgba(20,16,43,.15);color:#c62828;border-radius:8px;padding:4px 10px;font-size:12px;cursor:pointer}
.del:hover{background:#c62828;color:#fff;border-color:#c62828}
.empty{padding:50px;text-align:center;color:#8A8A96}
.loginbox{max-width:380px;margin:90px auto;background:#fff;border-radius:18px;padding:34px 30px;box-shadow:0 30px 70px -25px rgba(20,16,43,.35)}
.loginbox h2{font-size:22px;margin-bottom:4px}
.loginbox p{font-size:13px;color:#54545F;margin-bottom:20px}
.loginbox label{display:block;font-family:'Sora',sans-serif;font-weight:600;font-size:13px;margin-bottom:6px}
.loginbox input{width:100%;padding:11px 13px;border:1.5px solid rgba(20,16,43,.16);border-radius:10px;font-size:15px;margin-bottom:14px;outline:none}
.loginbox input:focus{border-color:#FF5A1F}
.loginbox .btn-login{width:100%;background:linear-gradient(100deg,#FF5A1F,#E94612);color:#fff;padding:13px;border-radius:11px;font-size:15px}
.err{background:#fdecea;color:#c62828;font-size:13px;padding:10px 12px;border-radius:9px;margin-bottom:14px}`;

const HEAD = (title) => `<!DOCTYPE html><html lang="en"><head>
<meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${title}</title>
<link href="https://fonts.googleapis.com/css2?family=Sora:wght@600;700;800&family=Manrope:wght@400;500;600;700&display=swap" rel="stylesheet">
<style>${CSS}</style></head><body>`;

function loginPage(error = '') {
  return html(`${HEAD('Lead Admin Login — Extramarks IFP')}
  <div class="loginbox">
    <h2>Lead Admin Login</h2>
    <p>Extramarks IFP — Book a Demo submissions</p>
    ${error ? `<div class="err">${esc(error)}</div>` : ''}
    <form method="post" autocomplete="off">
      <label>User ID</label>
      <input type="text" name="login_user" required>
      <label>Password</label>
      <input type="password" name="login_pass" required>
      <button class="btn btn-login" type="submit">Login</button>
    </form>
  </div></body></html>`);
}

function panelPage(leads) {
  const rows = leads
    .map(
      (L) => `<tr>
      <td>${esc(L.id)}</td>
      <td style="white-space:nowrap">${esc(L.created_at)}</td>
      <td><b>${esc(L.name)}</b></td>
      <td>${esc(L.mobile)}</td>
      <td>${esc(L.role)}</td>
      <td>${esc(L.institute)}</td>
      <td>${esc(L.city)}</td>
      <td class="msg">${esc(L.message)}</td>
      <td><form method="post" onsubmit="return confirm('Delete this lead?');">
        <input type="hidden" name="delete_id" value="${esc(L.id)}">
        <button class="del" type="submit">Delete</button>
      </form></td>
    </tr>`
    )
    .join('');

  const table = leads.length
    ? `<table><thead><tr><th>#</th><th>Date &amp; Time</th><th>Name</th><th>Mobile</th><th>Role</th><th>Institute / School</th><th>City</th><th>Message</th><th></th></tr></thead><tbody>${rows}</tbody></table>`
    : `<div class="empty">No submissions yet. Leads will appear here as soon as the form is filled on the website.</div>`;

  return html(`${HEAD('Lead Admin — Extramarks IFP')}
  <div class="topbar">
    <h1>Book a Demo — Leads</h1>
    <div class="actions">
      <a class="btn btn-white" href="admin?export=excel">&#11015; Export to Excel</a>
      <a class="btn btn-ghost" href="admin?logout=1">Logout</a>
    </div>
  </div>
  <div class="wrap">
    <div class="stat"><b>${leads.length}</b><span>Total submissions</span></div>
    <div class="tablebox">${table}</div>
  </div></body></html>`);
}

/* ---------- routes ---------- */
export async function GET(req) {
  const url = new URL(req.url);

  if (url.searchParams.has('logout')) {
    return html('', 302, {
      Location: url.pathname,
      'Set-Cookie': 'emlf_admin=; Path=/; HttpOnly; Max-Age=0',
    });
  }

  if (!isAuthed(req)) return loginPage();

  if (url.searchParams.get('export') === 'excel') {
    const leads = getLeads();
    const cell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const lines = [
      ['ID', 'Date & Time', 'Name', 'Mobile Number', 'Role', 'Institute/School', 'City', 'Message', 'IP'].map(cell).join(','),
      ...leads.map((L) =>
        [L.id, L.created_at, L.name, L.mobile, L.role, L.institute, L.city, L.message, L.ip].map(cell).join(',')
      ),
    ];
    const csv = '\uFEFF' + lines.join('\r\n'); // BOM so Excel reads Hindi/UTF-8 correctly
    const d = new Date();
    const p = (n) => String(n).padStart(2, '0');
    return new Response(csv, {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="extramarks_leads_${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}.csv"`,
      },
    });
  }

  return panelPage(getLeads());
}

export async function POST(req) {
  const url = new URL(req.url);
  let form;
  try {
    form = await req.formData();
  } catch (e) {
    return loginPage('Invalid request.');
  }

  // Login attempt
  if (form.has('login_user')) {
    const u = String(form.get('login_user') || '');
    const p = String(form.get('login_pass') || '');
    if (u === ADMIN_USER && p === ADMIN_PASS) {
      return html('', 302, {
        Location: url.pathname,
        'Set-Cookie': `emlf_admin=${makeToken()}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_HOURS * 3600}`,
      });
    }
    return loginPage('Invalid user ID or password.');
  }

  // Delete a lead (must be logged in)
  if (isAuthed(req) && form.has('delete_id')) {
    deleteLead(form.get('delete_id'));
    return html('', 302, { Location: url.pathname });
  }

  return loginPage();
}
