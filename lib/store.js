// Simple file-based lead store (data/leads.json) — no database setup needed.
const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(process.cwd(), 'data');
const FILE = path.join(DATA_DIR, 'leads.json');

function readAll() {
  try {
    return JSON.parse(fs.readFileSync(FILE, 'utf8'));
  } catch (e) {
    return [];
  }
}

function writeAll(leads) {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmp = FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(leads, null, 2), 'utf8');
  fs.renameSync(tmp, FILE); // atomic replace, file never half-written
}

function nowStamp() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

function addLead(lead) {
  const leads = readAll();
  const id = leads.length ? leads[leads.length - 1].id + 1 : 1;
  const row = { id, ...lead, created_at: nowStamp() };
  leads.push(row);
  writeAll(leads);
  return row;
}

function getLeads() {
  return readAll().slice().reverse(); // newest first
}

function deleteLead(id) {
  const leads = readAll().filter((l) => l.id !== Number(id));
  writeAll(leads);
}

module.exports = { addLead, getLeads, deleteLead };
