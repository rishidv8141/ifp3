// ================== EXTRAMARKS LEAD FORM CONFIG ==================
// Admin panel login (/admin) — change these before going live.
// Can also be overridden with environment variables on the server.

module.exports = {
  ADMIN_USER: process.env.ADMIN_USER || 'admin',
  ADMIN_PASS: process.env.ADMIN_PASS || 'Extramarks@2026',

  // Used to sign the admin login cookie. Change to any long random string.
  SECRET: process.env.ADMIN_SECRET || 'change-this-to-a-long-random-string-7f2k9x',

  // Admin session length (hours)
  SESSION_HOURS: 12,
};
