import { useState, useEffect, useCallback, useRef } from "react";
import { supabase } from "./supabaseClient";
import { get, set } from "idb-keyval";
import Tesseract from "tesseract.js";
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell
} from "recharts";

// ─── CSS ─────────────────────────────────────────────────────────────────────
const css = `
  @import url('https://fonts.googleapis.com/css2?family=DM+Serif+Display:ital@0;1&family=IBM+Plex+Mono:wght@400;500;600&family=DM+Sans:wght@300;400;500&display=swap');
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  :root {
    --obsidian: #0d0f12; --surface: #13161b; --panel: #1a1e25;
    --border: #242830; --border-hi: #2e3440;
    --amber: #f5a623; --amber-dim: #a86f10;
    --jade: #2ecc71; --jade-dim: #1a7a44;
    --rose: #e05c5c; --rose-dim: #7a2222;
    --sky: #5ab4d9; --sky-dim: #2a5a6e;
    --text-hi: #f0ece4; --text-mid: #8b8f9a; --text-lo: #484d58;
    --font-serif: 'DM Serif Display', serif;
    --font-mono: 'IBM Plex Mono', monospace;
    --font-sans: 'DM Sans', sans-serif;
  }
  html, body, #root { height: 100%; background: var(--obsidian); color: var(--text-hi); }
  body { font-family: var(--font-sans); font-size: 14px; line-height: 1.5; overflow: hidden; }
  ::-webkit-scrollbar { width: 4px; }
  ::-webkit-scrollbar-track { background: transparent; }
  ::-webkit-scrollbar-thumb { background: var(--border-hi); border-radius: 2px; }
  .app { display: flex; height: 100vh; overflow: hidden; }

  /* Sidebar */
  .sidebar { width: 220px; flex-shrink: 0; background: var(--surface); border-right: 1px solid var(--border); display: flex; flex-direction: column; }
  .sidebar-brand { padding: 24px 20px 20px; border-bottom: 1px solid var(--border); }
  .brand-mark { font-family: var(--font-serif); font-size: 22px; color: var(--text-hi); letter-spacing: -0.5px; display: flex; align-items: center; gap: 8px; }
  .brand-mark span.dot { width: 8px; height: 8px; background: var(--amber); border-radius: 50%; display: inline-block; box-shadow: 0 0 10px var(--amber); }
  .brand-sub { font-family: var(--font-mono); font-size: 9px; color: var(--text-lo); letter-spacing: 2px; text-transform: uppercase; margin-top: 4px; }
  .nav-section { padding: 16px 12px 8px; flex: 1; }
  .nav-label { font-family: var(--font-mono); font-size: 8px; letter-spacing: 2px; text-transform: uppercase; color: var(--text-lo); padding: 0 8px; margin-bottom: 8px; }
  .nav-item { display: flex; align-items: center; gap: 10px; padding: 9px 10px; border-radius: 6px; cursor: pointer; font-size: 13px; color: var(--text-mid); transition: all 0.15s; margin-bottom: 2px; border: 1px solid transparent; }
  .nav-item:hover { background: var(--panel); color: var(--text-hi); }
  .nav-item.active { background: linear-gradient(135deg,rgba(245,166,35,.12),rgba(245,166,35,.05)); color: var(--amber); border-color: rgba(245,166,35,.2); }
  .nav-icon { width: 16px; height: 16px; flex-shrink: 0; }
  .sidebar-footer { padding: 16px 12px; border-top: 1px solid var(--border); }
  .user-chip { display: flex; align-items: center; gap: 10px; padding: 8px 10px; border-radius: 6px; background: var(--panel); }
  .user-avatar { width: 28px; height: 28px; border-radius: 50%; background: linear-gradient(135deg,var(--amber-dim),var(--amber)); display: flex; align-items: center; justify-content: center; font-size: 11px; font-weight: 600; color: var(--obsidian); flex-shrink: 0; }
  .user-info { flex: 1; min-width: 0; }
  .user-name { font-size: 12px; font-weight: 500; color: var(--text-hi); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .user-status { font-family: var(--font-mono); font-size: 9px; color: var(--jade); letter-spacing: 1px; }

  /* Main */
  .main { flex: 1; overflow-y: auto; display: flex; flex-direction: column; }
  .topbar { position: sticky; top: 0; z-index: 10; background: rgba(13,15,18,.9); backdrop-filter: blur(12px); border-bottom: 1px solid var(--border); padding: 14px 28px; display: flex; align-items: center; justify-content: space-between; }
  .page-title { font-family: var(--font-serif); font-size: 20px; letter-spacing: -0.3px; }
  .topbar-actions { display: flex; gap: 8px; align-items: center; }
  .btn { display: flex; align-items: center; gap: 6px; padding: 7px 14px; border-radius: 6px; font-size: 12px; font-weight: 500; cursor: pointer; border: 1px solid; transition: all 0.15s; }
  .btn-primary { background: var(--amber); color: var(--obsidian); border-color: var(--amber); }
  .btn-primary:hover { background: #f7b84a; box-shadow: 0 0 16px rgba(245,166,35,.3); }
  .btn-ghost { background: transparent; color: var(--text-mid); border-color: var(--border); }
  .btn-ghost:hover { border-color: var(--border-hi); color: var(--text-hi); background: var(--panel); }
  .btn-danger { background: transparent; color: var(--rose); border-color: var(--rose-dim); }
  .btn-danger:hover { background: rgba(224,92,92,.08); }
  .page-content { padding: 28px; flex: 1; }

  /* Stats */
  .stats-grid { display: grid; grid-template-columns: repeat(4,1fr); gap: 16px; margin-bottom: 28px; }
  .stat-card { background: var(--surface); border: 1px solid var(--border); border-radius: 10px; padding: 18px 20px; position: relative; overflow: hidden; transition: border-color .2s; }
  .stat-card:hover { border-color: var(--border-hi); }
  .stat-card::before { content:''; position:absolute; top:0; left:0; right:0; height:2px; }
  .stat-card.amber::before { background: linear-gradient(90deg,var(--amber),transparent); }
  .stat-card.jade::before  { background: linear-gradient(90deg,var(--jade),transparent); }
  .stat-card.rose::before  { background: linear-gradient(90deg,var(--rose),transparent); }
  .stat-card.sky::before   { background: linear-gradient(90deg,var(--sky),transparent); }
  .stat-label { font-family: var(--font-mono); font-size: 9px; letter-spacing: 2px; text-transform: uppercase; color: var(--text-lo); margin-bottom: 10px; }
  .stat-value { font-family: var(--font-mono); font-size: 24px; font-weight: 600; letter-spacing: -1px; line-height: 1; }
  .stat-value.amber { color: var(--amber); } .stat-value.jade { color: var(--jade); }
  .stat-value.rose  { color: var(--rose);  } .stat-value.sky  { color: var(--sky);  }
  .stat-delta { font-family: var(--font-mono); font-size: 10px; color: var(--text-lo); margin-top: 8px; }

  /* Charts */
  .charts-row { display: grid; grid-template-columns: 1fr 340px; gap: 16px; margin-bottom: 28px; }
  .chart-card { background: var(--surface); border: 1px solid var(--border); border-radius: 10px; padding: 20px 22px; }
  .card-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; }
  .card-title { font-family: var(--font-serif); font-size: 15px; letter-spacing: -0.2px; }
  .card-meta { font-family: var(--font-mono); font-size: 9px; color: var(--text-lo); letter-spacing: 1.5px; text-transform: uppercase; }

  /* Transactions */
  .tx-list { display: flex; flex-direction: column; gap: 2px; }
  .tx-row { display: flex; align-items: center; gap: 12px; padding: 12px 14px; border-radius: 7px; background: var(--surface); border: 1px solid var(--border); transition: all .15s; }
  .tx-row:hover { border-color: var(--border-hi); background: var(--panel); }
  .tx-icon { width: 36px; height: 36px; border-radius: 8px; display: flex; align-items: center; justify-content: center; font-size: 16px; flex-shrink: 0; }
  .tx-info { flex: 1; min-width: 0; }
  .tx-merchant { font-size: 13px; font-weight: 500; }
  .tx-meta { font-family: var(--font-mono); font-size: 10px; color: var(--text-lo); margin-top: 2px; }
  .tx-amount { font-family: var(--font-mono); font-size: 14px; font-weight: 600; flex-shrink: 0; }
  .tx-amount.debit  { color: var(--rose); }
  .tx-amount.credit { color: var(--jade); }
  .tx-cat { font-family: var(--font-mono); font-size: 9px; letter-spacing: 1px; text-transform: uppercase; padding: 2px 7px; border-radius: 3px; border: 1px solid; flex-shrink: 0; cursor: pointer; }
  .tx-source { font-family: var(--font-mono); font-size: 8px; letter-spacing: 1px; padding: 2px 5px; border-radius: 2px; border: 1px solid var(--border); color: var(--text-lo); flex-shrink: 0; }

  /* Upload */
  .upload-zone { border: 2px dashed var(--border-hi); border-radius: 12px; padding: 60px 40px; text-align: center; background: var(--surface); cursor: pointer; transition: all .2s; }
  .upload-zone:hover, .upload-zone.drag-over { border-color: var(--amber); background: rgba(245,166,35,.04); box-shadow: 0 0 40px rgba(245,166,35,.08); }
  .upload-icon { font-size: 40px; margin-bottom: 16px; opacity: .6; }
  .upload-title { font-family: var(--font-serif); font-size: 20px; margin-bottom: 8px; }
  .upload-sub { font-size: 13px; color: var(--text-mid); }
  .ocr-progress { background: var(--surface); border: 1px solid var(--border); border-radius: 10px; padding: 24px; }
  .progress-bar-wrap { height: 4px; background: var(--panel); border-radius: 2px; overflow: hidden; margin: 12px 0; }
  .progress-bar { height: 100%; background: linear-gradient(90deg,var(--amber-dim),var(--amber)); border-radius: 2px; transition: width .3s; box-shadow: 0 0 8px var(--amber); }
  .ocr-step { font-family: var(--font-mono); font-size: 10px; color: var(--text-mid); letter-spacing: 1px; }
  .parsed-preview { background: var(--panel); border: 1px solid var(--border); border-radius: 10px; padding: 20px; }
  .field-row { display: flex; gap: 12px; align-items: flex-start; padding: 10px 0; border-bottom: 1px solid var(--border); }
  .field-row:last-child { border-bottom: none; }
  .field-key { font-family: var(--font-mono); font-size: 9px; letter-spacing: 2px; text-transform: uppercase; color: var(--text-lo); width: 120px; flex-shrink: 0; padding-top: 2px; }
  .field-edit { background: transparent; border: none; outline: none; font-family: var(--font-mono); font-size: 13px; color: var(--text-hi); width: 100%; border-bottom: 1px solid var(--border-hi); padding: 2px 4px; }
  .field-edit:focus { border-color: var(--amber); }
  .field-edit.err { border-color: var(--rose); background: rgba(224,92,92,.05); }

  /* Confidence warning */
  .conf-warn { background: rgba(245,166,35,.06); border: 1px solid rgba(245,166,35,.25); border-radius: 8px; padding: 12px 16px; margin-bottom: 14px; display: flex; gap: 10px; }
  .conf-warn-text { font-size: 12px; color: var(--amber); line-height: 1.6; }

  /* Analytics */
  .analytics-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 28px; }
  .category-row { display: flex; align-items: center; gap: 12px; padding: 10px 0; border-bottom: 1px solid var(--border); }
  .category-row:last-child { border-bottom: none; }
  .cat-dot { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; }
  .cat-name { flex: 1; font-size: 13px; }
  .cat-bar-wrap { width: 80px; height: 4px; background: var(--panel); border-radius: 2px; }
  .cat-bar { height: 100%; border-radius: 2px; }
  .cat-amount { font-family: var(--font-mono); font-size: 12px; color: var(--text-mid); width: 70px; text-align: right; }

  .custom-tip { background: var(--panel) !important; border: 1px solid var(--border-hi) !important; border-radius: 6px !important; font-family: var(--font-mono); font-size: 11px; }

  @keyframes fadeUp { from { opacity:0; transform:translateY(12px); } to { opacity:1; transform:translateY(0); } }
  @keyframes spin { to { transform: rotate(360deg); } }
  .fade-up { animation: fadeUp .35s ease both; }
  .spinner { width:16px; height:16px; border:2px solid var(--border-hi); border-top-color:var(--amber); border-radius:50%; animation:spin .7s linear infinite; }
  .empty { text-align:center; padding:60px 20px; color:var(--text-lo); font-family:var(--font-serif); font-size:16px; font-style:italic; }

  /* Modal */
  .modal-overlay { position:fixed; inset:0; z-index:100; background:rgba(0,0,0,.75); backdrop-filter:blur(4px); display:flex; align-items:center; justify-content:center; padding:20px; }
  .modal { background:var(--surface); border:1px solid var(--border-hi); border-radius:14px; width:100%; max-width:480px; padding:28px; animation:fadeUp .2s ease; }
  .modal-title { font-family:var(--font-serif); font-size:20px; margin-bottom:20px; }
  .modal-actions { display:flex; justify-content:flex-end; gap:8px; margin-top:24px; }
  .modal-field { margin-bottom:16px; }
  .modal-label { font-family:var(--font-mono); font-size:9px; letter-spacing:2px; text-transform:uppercase; color:var(--text-lo); margin-bottom:6px; }
  .modal-input { width:100%; background:var(--panel); border:1px solid var(--border-hi); border-radius:6px; padding:9px 12px; color:var(--text-hi); font-family:var(--font-sans); font-size:13px; outline:none; transition:border-color .15s; }
  .modal-input:focus { border-color:var(--amber); }
  .modal-input.err { border-color:var(--rose); }
  .modal-row { display:grid; grid-template-columns:1fr 1fr; gap:12px; }
  .type-toggle { display:flex; border-radius:6px; overflow:hidden; border:1px solid var(--border-hi); }
  .type-btn { flex:1; padding:9px; text-align:center; font-family:var(--font-mono); font-size:11px; letter-spacing:1px; cursor:pointer; border:none; background:transparent; color:var(--text-mid); transition:all .15s; }
  .type-btn.active-debit  { background:rgba(224,92,92,.15); color:var(--rose); }
  .type-btn.active-credit { background:rgba(46,204,113,.15); color:var(--jade); }

  .tag { display:inline-flex; align-items:center; font-family:var(--font-mono); font-size:9px; letter-spacing:1.5px; text-transform:uppercase; padding:3px 8px; border-radius:3px; border:1px solid; }
  .tag-amber { color:var(--amber); border-color:rgba(245,166,35,.3); background:rgba(245,166,35,.06); }
  .tag-jade  { color:var(--jade);  border-color:rgba(46,204,113,.3);  background:rgba(46,204,113,.06); }
  .tag-rose  { color:var(--rose);  border-color:rgba(224,92,92,.3);   background:rgba(224,92,92,.06); }
  .tag-sky   { color:var(--sky);   border-color:rgba(90,180,217,.3);  background:rgba(90,180,217,.06); }
  .tag-lo    { color:var(--text-mid); border-color:var(--border); background:var(--panel); }

  .toast-container { position:fixed; bottom:24px; right:24px; z-index:200; display:flex; flex-direction:column; gap:8px; }
  .toast { background:var(--panel); border:1px solid var(--border-hi); border-radius:8px; padding:12px 16px; font-size:12px; animation:fadeUp .2s ease; display:flex; align-items:center; gap:8px; min-width:240px; }
  .toast.success { border-left:3px solid var(--jade); }
  .toast.error   { border-left:3px solid var(--rose); }
  .toast.info    { border-left:3px solid var(--sky); }

  .rules-table { width:100%; border-collapse:collapse; }
  .rules-table th { font-family:var(--font-mono); font-size:9px; letter-spacing:2px; text-transform:uppercase; color:var(--text-lo); padding:8px 12px; text-align:left; border-bottom:1px solid var(--border); }
  .rules-table td { padding:10px 12px; border-bottom:1px solid var(--border); font-size:12px; }
  .rules-table tr:last-child td { border-bottom:none; }
  .rules-table tr:hover td { background:var(--panel); }

  .auth-wrap { min-height:100vh; display:flex; align-items:center; justify-content:center; background:var(--obsidian); padding:20px; }
  .auth-card { width:100%; max-width:380px; background:var(--surface); border:1px solid var(--border); border-radius:14px; padding:36px; }
  .auth-brand { font-family:var(--font-serif); font-size:28px; margin-bottom:4px; display:flex; align-items:center; gap:10px; }
  .auth-sub { font-family:var(--font-mono); font-size:9px; color:var(--text-lo); letter-spacing:2px; text-transform:uppercase; margin-bottom:32px; }
  .auth-tabs { display:flex; margin-bottom:24px; border-bottom:1px solid var(--border); }
  .auth-tab { padding:8px 16px; font-family:var(--font-mono); font-size:11px; letter-spacing:1px; text-transform:uppercase; cursor:pointer; color:var(--text-lo); border-bottom:2px solid transparent; margin-bottom:-1px; transition:all .15s; }
  .auth-tab.active { color:var(--amber); border-bottom-color:var(--amber); }
`;

// ─── CATEGORIES ───────────────────────────────────────────────────────────────
const CATEGORIES = [
  { id: "food",          label: "Food & Dining",  emoji: "🍜", color: "#f5a623" },
  { id: "transport",     label: "Transport",       emoji: "🚌", color: "#5ab4d9" },
  { id: "shopping",      label: "Shopping",        emoji: "🛍️", color: "#c45be8" },
  { id: "utilities",     label: "Utilities",       emoji: "⚡", color: "#2ecc71" },
  { id: "health",        label: "Health",          emoji: "💊", color: "#e05c5c" },
  { id: "entertainment", label: "Entertainment",   emoji: "🎬", color: "#f07e4a" },
  { id: "transfer",      label: "Transfer",        emoji: "↕️", color: "#8b8f9a" },
  { id: "other",         label: "Other",           emoji: "📋", color: "#6b7280" },
];
const CAT_MAP = Object.fromEntries(CATEGORIES.map(c => [c.id, c]));

// ─── MERCHANT RULES ───────────────────────────────────────────────────────────
// User-defined overrides, persisted to localStorage.
// Format: { "swiggy": "food", "belida samyak": "transfer", ... }
const loadMerchantRules = () => {
  try { return JSON.parse(localStorage.getItem("merchant_rules") || "{}"); } catch { return {}; }
};
const saveMerchantRule = (merchant, category) => {
  if (!merchant || merchant === "Unknown Merchant") return;
  const r = loadMerchantRules();
  r[merchant.toLowerCase().trim()] = category;
  localStorage.setItem("merchant_rules", JSON.stringify(r));
};
const deleteMerchantRule = (merchant) => {
  const r = loadMerchantRules();
  delete r[merchant.toLowerCase().trim()];
  localStorage.setItem("merchant_rules", JSON.stringify(r));
};

// ─── DETECTION ────────────────────────────────────────────────────────────────
const MERCHANTS_DB = [
  { keyword: /swiggy|zomato|uber\s?eats|domino|pizza|biryani|dhaba|restaurant|cafe/i, cat: "food" },
  { keyword: /ola|uber|metro|irctc|railway|flight|airport|petrol|fuel|rapido/i,       cat: "transport" },
  { keyword: /amazon|flipkart|myntra|ajio|meesho|nykaa|mall|store/i,                  cat: "shopping" },
  { keyword: /electric|water\s?bill|gas\s?bill|airtel|jio|bsnl|wifi|vi\b/i,           cat: "utilities" },
  { keyword: /pharma|hospital|clinic|doctor|medplus|apollo|health/i,                   cat: "health" },
  { keyword: /netflix|prime|hotstar|disney|spotify|pvr|inox|bookmyshow/i,              cat: "entertainment" },
  { keyword: /transfer|upi|neft|imps|salary|payroll|refund/i,                         cat: "transfer" },
];

const detectCategory = (merchant) => {
  if (!merchant) return "other";
  const key = merchant.toLowerCase().trim();
  const rules = loadMerchantRules();
  // 1. Exact user rule
  if (rules[key]) return rules[key];
  // 2. Partial user rule
  for (const [k, v] of Object.entries(rules)) {
    if (k.length > 2 && (key.includes(k) || k.includes(key))) return v;
  }
  // 3. Built-in keyword fallback
  for (const r of MERCHANTS_DB) { if (r.keyword.test(merchant)) return r.cat; }
  return "other";
};

// ─── SPENDING TREND ───────────────────────────────────────────────────────────
const computeSpendingTrend = (transactions) => {
  const now = new Date();
  const months = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (5 - i), 1);
    return { label: d.toLocaleString("default", { month: "short" }), year: d.getFullYear(), month: d.getMonth(), income: 0, expense: 0 };
  });
  for (const tx of transactions) {
    const d = new Date(tx.tx_date || tx.created_at || "");
    if (isNaN(d)) continue;
    const m = months.find(m => m.year === d.getFullYear() && m.month === d.getMonth());
    if (!m) continue;
    (tx.type === "credit" ? (m.income += +tx.amount) : (m.expense += +tx.amount));
  }
  return months.map(({ label, income, expense }) => ({ month: label, income, expense }));
};

// ─── OCR PARSER ───────────────────────────────────────────────────────────────
const parseOCRText = (text) => {
  const lines = text.split("\n").map(l => l.trim()).filter(Boolean);

  // Amount — 4-strategy waterfall
  const mA = text.match(/₹\s*([\d,]+(?:\.\d{1,2})?)/);
  const mB = text.match(/(?:rs\.?|inr)\s*([\d,]+(?:\.\d{1,2})?)/i);
  const mC = text.match(/(?:^|[\s@])(?:[3S])([\d,]{2,}(?:\.\d{1,2})?)(?:\s|$)/m);
  const allNums = [...text.matchAll(/\b(\d{2,}(?:,\d{3})*(?:\.\d{2})?)\b/g)]
    .map(m => parseFloat(m[1].replace(/,/g, ""))).filter(n => n >= 1 && n <= 10_000_000);
  const freq = {}; for (const n of allNums) freq[n] = (freq[n] || 0) + 1;
  const consensus = Object.entries(freq).sort((a, b) => b[1] - a[1])[0];

  let amount = 0;
  if (mA)                       amount = parseFloat(mA[1].replace(/,/g, ""));
  else if (mB)                  amount = parseFloat(mB[1].replace(/,/g, ""));
  else if (mC)                  amount = parseFloat(mC[1].replace(/,/g, ""));
  else if (consensus?.[1] > 1)  amount = parseFloat(consensus[0]);

  // Merchant — priority waterfall
  let merchant = "";
  const bnm = text.match(/banking\s+name\s*[:\-]\s*([a-zA-Z][a-zA-Z\s'.&-]{1,40})/i);
  if (bnm) merchant = bnm[1].replace(/[@\u2713\u2714\u2705]/g, "").replace(/\s+/g, " ").trim();
  if (!merchant) {
    const idx = lines.findIndex(l => /^paid\s*to$/i.test(l));
    if (idx !== -1 && lines[idx + 1])
      merchant = lines[idx + 1].replace(/[₹\d,\.]+\s*$/, "").replace(/^[3S](?=\d)/, "")
        .replace(/[^a-zA-Z\s'.&-]/g, " ").replace(/\s+/g, " ").trim();
  }
  if (!merchant) { const m = text.match(/you\s+paid\s+([a-zA-Z][a-zA-Z\s'.&-]{1,35})(?:\s+[₹\d]|\n)/i); if (m) merchant = m[1].trim(); }
  if (!merchant) { const m = text.match(/(?:paid\s+to|to)\s*[:\-]\s*([a-zA-Z][a-zA-Z\s'.&-]{1,35})/i); if (m) merchant = m[1].trim(); }
  if (!merchant) {
    const SKIP = /transaction|successful|paid|banking|transfer|debited|powered|upi|icici|hdfc|axis|kotak|sbi|^\d/i;
    for (const line of lines) {
      if (line.length > 2 && line.length < 35 && /^[a-zA-Z]/.test(line) && !SKIP.test(line)) {
        merchant = line.replace(/[^a-zA-Z\s'.&-]/g, "").trim(); if (merchant.length > 1) break;
      }
    }
  }
  if (!merchant) merchant = "Unknown Merchant";

  // Ref
  const txId = text.match(/(?:transaction\s*id|txn\s*id|upi\s*ref(?:\s*no)?)[:\s]+([A-Z0-9]{6,})/i);
  const utr   = text.match(/utr[:\s]+([0-9]{6,})/i);
  const standalone = lines.find(l => /^[A-Z][A-Z0-9]{9,}$/i.test(l));
  const ref = txId ? txId[1] : utr ? utr[1] : standalone || "N/A";

  // Timestamp
  let timestamp = new Date().toISOString();
  const pp  = text.match(/(\d{1,2}:\d{2}\s*[ap]m)\s+on\s+(\d{1,2}\s+\w{3,9}\s+\d{4})/i);
  const iso = text.match(/(\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2})?)/);
  const std = text.match(/(\d{1,2}[-\/]\d{1,2}[-\/]\d{2,4}(?:\s+\d{1,2}:\d{2}(?::\d{2})?(?:\s*[AP]M)?)?)/i);
  if (pp) timestamp = `${pp[2]}, ${pp[1]}`; else if (iso) timestamp = iso[1]; else if (std) timestamp = std[1];

  const isCr = /credit(?:ed)?|cr\b|received\s+from|salary|deposited/i.test(text);
  return { merchant, amount, ref, timestamp, type: isCr ? "credit" : "debit", category: detectCategory(merchant) };
};

// ─── HELPERS ─────────────────────────────────────────────────────────────────
const fmt = (n) => (Number(n) || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 });
const fmtShort = (n) => { const v = Number(n) || 0; return v >= 100000 ? `${(v/100000).toFixed(1)}L` : v >= 1000 ? `${(v/1000).toFixed(1)}K` : String(v); };
const toISO = (ts) => { try { const d = new Date(ts); return isNaN(d) ? new Date().toISOString() : d.toISOString(); } catch { return new Date().toISOString(); } };

// ─── NavIcon ──────────────────────────────────────────────────────────────────
function NavIcon({ id }) {
  const icons = {
    dashboard: <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" className="nav-icon"><rect x="1" y="1" width="5" height="6" rx="1"/><rect x="1" y="9" width="5" height="6" rx="1"/><rect x="8" y="1" width="7" height="4" rx="1"/><rect x="8" y="7" width="7" height="8" rx="1"/></svg>,
    upload:    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" className="nav-icon"><path d="M2 11v2a1 1 0 001 1h10a1 1 0 001-1v-2M8 2v8M5 5l3-3 3 3"/></svg>,
    txns:      <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" className="nav-icon"><path d="M2 4h12M2 8h9M2 12h6"/></svg>,
    analytics: <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" className="nav-icon"><path d="M1 14l4-5 3 3 4-7 3 2"/></svg>,
    settings:  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" className="nav-icon"><circle cx="8" cy="8" r="2.5"/><path d="M8 1v2M8 13v2M1 8h2M13 8h2M3.05 3.05l1.41 1.41M11.54 11.54l1.41 1.41M3.05 12.95l1.41-1.41M11.54 4.46l1.41-1.41"/></svg>,
  };
  return icons[id] || null;
}

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="custom-tip" style={{ padding: "10px 14px" }}>
      <div style={{ marginBottom: 6, color: "var(--text-mid)" }}>{label}</div>
      {payload.map((p, i) => <div key={i} style={{ color: p.color, marginBottom: 2 }}>{p.name}: ₹{fmtShort(p.value)}</div>)}
    </div>
  );
}

// ─── TxRow — category tag is clickable to persist a merchant rule ─────────────
function TxRow({ tx, onCategoryChange, onDelete }) {
  const [editing, setEditing] = useState(false);
  const cat = CAT_MAP[tx.category] || CAT_MAP.other;
  return (
    <div className="tx-row">
      <div className="tx-icon" style={{ background: cat.color + "18" }}>{cat.emoji}</div>
      <div className="tx-info">
        <div className="tx-merchant">{tx.merchant}</div>
        <div className="tx-meta">
          {tx.tx_date ? new Date(tx.tx_date).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : tx.timestamp}
          {" · "}{tx.ref || tx.id}
          {tx.note && <span style={{ color: "var(--text-mid)" }}> · {tx.note}</span>}
        </div>
      </div>
      <span className="tx-source">{tx.source || "manual"}</span>
      {editing ? (
        <select value={tx.category || "other"}
          onChange={e => { setEditing(false); onCategoryChange?.(tx.id, e.target.value, tx.merchant); }}
          onBlur={() => setEditing(false)} autoFocus
          style={{ background:"var(--obsidian)", border:"1px solid var(--amber)", borderRadius:4, padding:"3px 6px", color:"var(--text-hi)", fontFamily:"var(--font-mono)", fontSize:10, cursor:"pointer" }}>
          {CATEGORIES.map(c => <option key={c.id} value={c.id}>{c.emoji} {c.label}</option>)}
        </select>
      ) : (
        <div className="tx-cat tag" title={onCategoryChange ? "Click to change category" : undefined}
          style={{ color: cat.color, borderColor: cat.color + "44", background: cat.color + "0d" }}
          onClick={onCategoryChange ? () => setEditing(true) : undefined}>
          {cat.label}
        </div>
      )}
      <div className={`tx-amount ${tx.type}`}>{tx.type === "debit" ? "−" : "+"}₹{fmt(tx.amount)}</div>
      {onDelete && (
        <button onClick={e => { e.stopPropagation(); onDelete(tx.id); }}
          style={{ background:"none", border:"none", cursor:"pointer", color:"var(--text-lo)", fontSize:16, padding:"0 2px", flexShrink:0, lineHeight:1 }}>×</button>
      )}
    </div>
  );
}

// ─── ManualTxModal ────────────────────────────────────────────────────────────
function ManualTxModal({ onSave, onClose }) {
  const [f, setF] = useState({ merchant:"", amount:"", type:"debit", category:"other", tx_date: new Date().toISOString().slice(0,16), note:"" });
  const [err, setErr] = useState({});
  const upd = (k, v) => setF(p => ({ ...p, [k]: v }));

  const save = () => {
    const e = {};
    if (!f.merchant.trim())                                   e.merchant = 1;
    if (!f.amount || isNaN(+f.amount) || Number(f.amount) <= 0) e.amount = 1;
    setErr(e);
    if (Object.keys(e).length) return;
    onSave({ merchant: f.merchant.trim(), amount: parseFloat(f.amount), type: f.type, category: f.category, tx_date: new Date(f.tx_date).toISOString(), note: f.note.trim(), source: "manual", ref: "MANUAL-" + Date.now() });
  };

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-title">Add Transaction</div>
        <div className="modal-field">
          <div className="modal-label">Merchant / Description</div>
          <input className={`modal-input${err.merchant ? " err" : ""}`} placeholder="e.g. Swiggy, Salary, Amazon…" value={f.merchant} onChange={e => upd("merchant", e.target.value)} />
        </div>
        <div className="modal-row">
          <div className="modal-field">
            <div className="modal-label">Amount (₹)</div>
            <input className={`modal-input${err.amount ? " err" : ""}`} type="number" min="0" step="0.01" placeholder="0.00" value={f.amount} onChange={e => upd("amount", e.target.value)} />
          </div>
          <div className="modal-field">
            <div className="modal-label">Type</div>
            <div className="type-toggle">
              {["debit","credit"].map(t => (
                <div key={t} className={`type-btn ${f.type === t ? `active-${t}` : ""}`} onClick={() => upd("type", t)}>
                  {t === "debit" ? "Debit −" : "Credit +"}
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="modal-row">
          <div className="modal-field">
            <div className="modal-label">Category</div>
            <select className="modal-input" value={f.category} onChange={e => upd("category", e.target.value)}>
              {CATEGORIES.map(c => <option key={c.id} value={c.id}>{c.emoji} {c.label}</option>)}
            </select>
          </div>
          <div className="modal-field">
            <div className="modal-label">Date & Time</div>
            <input className="modal-input" type="datetime-local" value={f.tx_date} onChange={e => upd("tx_date", e.target.value)} />
          </div>
        </div>
        <div className="modal-field">
          <div className="modal-label">Note (optional)</div>
          <input className="modal-input" placeholder="Any context…" value={f.note} onChange={e => upd("note", e.target.value)} />
        </div>
        <div className="modal-actions">
          <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={save}>Save Transaction</button>
        </div>
      </div>
    </div>
  );
}

// ─── Dashboard ────────────────────────────────────────────────────────────────
function Dashboard({ transactions }) {
  const debits  = transactions.filter(t => t.type === "debit");
  const credits = transactions.filter(t => t.type === "credit");
  const totalExpense = debits.reduce((s, t) => s + +t.amount, 0);
  const totalIncome  = credits.reduce((s, t) => s + +t.amount, 0);
  const balance = totalIncome - totalExpense;
  const recent  = [...transactions].sort((a, b) => new Date(b.tx_date||b.created_at) - new Date(a.tx_date||a.created_at)).slice(0, 6);
  const trend   = computeSpendingTrend(transactions);

  return (
    <div className="fade-up">
      <div className="stats-grid">
        {[
          { label:"Net Balance",   value:`₹${fmtShort(balance)}`,      color:"amber" },
          { label:"Total Income",  value:`₹${fmtShort(totalIncome)}`,  color:"jade"  },
          { label:"Total Expense", value:`₹${fmtShort(totalExpense)}`, color:"rose"  },
          { label:"Transactions",  value:String(transactions.length),   color:"sky"   },
        ].map(s => (
          <div key={s.label} className={`stat-card ${s.color}`}>
            <div className="stat-label">{s.label}</div>
            <div className={`stat-value ${s.color}`}>{s.value}</div>
            <div className="stat-delta">this period</div>
          </div>
        ))}
      </div>

      <div className="charts-row">
        <div className="chart-card">
          <div className="card-header"><span className="card-title">Income vs Expense</span><span className="card-meta">6 months</span></div>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={trend}>
              <defs>
                <linearGradient id="gi" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#2ecc71" stopOpacity={.25}/><stop offset="95%" stopColor="#2ecc71" stopOpacity={0}/></linearGradient>
                <linearGradient id="ge" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#e05c5c" stopOpacity={.25}/><stop offset="95%" stopColor="#e05c5c" stopOpacity={0}/></linearGradient>
              </defs>
              <XAxis dataKey="month" stroke="var(--text-lo)" tick={{ fontFamily:"IBM Plex Mono", fontSize:10 }} axisLine={false} tickLine={false}/>
              <YAxis stroke="var(--text-lo)" tick={{ fontFamily:"IBM Plex Mono", fontSize:10 }} axisLine={false} tickLine={false} tickFormatter={fmtShort}/>
              <Tooltip content={<CustomTooltip />}/>
              <Area type="monotone" dataKey="income"  name="Income"  stroke="#2ecc71" strokeWidth={2} fill="url(#gi)"/>
              <Area type="monotone" dataKey="expense" name="Expense" stroke="#e05c5c" strokeWidth={2} fill="url(#ge)"/>
            </AreaChart>
          </ResponsiveContainer>
        </div>
        <div className="chart-card">
          <div className="card-header"><span className="card-title">By Category</span><span className="card-meta">all time</span></div>
          <CategoryBreakdown transactions={transactions} compact />
        </div>
      </div>

      <div className="chart-card">
        <div className="card-header"><span className="card-title">Recent Transactions</span></div>
        {recent.length === 0
          ? <div className="empty">No transactions yet — import a screenshot or click "+ Add"</div>
          : <div className="tx-list">{recent.map(tx => <TxRow key={tx.id} tx={tx} />)}</div>
        }
      </div>
    </div>
  );
}

function CategoryBreakdown({ transactions, compact }) {
  const debits = transactions.filter(t => t.type === "debit");
  const total  = debits.reduce((s, t) => s + +t.amount, 0) || 1;
  const bycat  = {};
  for (const t of debits) bycat[t.category] = (bycat[t.category] || 0) + +t.amount;
  const sorted = CATEGORIES.filter(c => bycat[c.id])
    .map(c => ({ ...c, amount: bycat[c.id], pct: bycat[c.id] / total * 100 }))
    .sort((a, b) => b.amount - a.amount);

  if (compact) return (
    <div>
      {sorted.length === 0 && <div style={{ color:"var(--text-lo)", fontSize:12, textAlign:"center", padding:20 }}>No expense data</div>}
      {sorted.slice(0,5).map(c => (
        <div key={c.id} className="category-row">
          <div className="cat-dot" style={{ background:c.color }}/>
          <div className="cat-name">{c.label}</div>
          <div className="cat-bar-wrap"><div className="cat-bar" style={{ width:`${c.pct}%`, background:c.color }}/></div>
          <div className="cat-amount">₹{fmtShort(c.amount)}</div>
        </div>
      ))}
    </div>
  );
  return sorted;
}

// ─── UploadPage ───────────────────────────────────────────────────────────────
function UploadPage({ onAdd, addToast }) {
  const [phase, setPhase]         = useState("idle");
  const [progress, setProgress]   = useState(0);
  const [step, setStep]           = useState("");
  const [drag, setDrag]           = useState(false);
  const [rawText, setRawText]     = useState("");
  const [ep, setEp]               = useState(null);   // editParsed
  const [conf, setConf]           = useState(null);   // confidence
  const fileRef = useRef();

  const runOCR = async (file) => {
    setPhase("ocr"); setProgress(10); setStep("Preprocessing image…");
    try {
      // 2× upscale + contrast boost — reduces the ₹→"3" OCR misread on dark UPI screens
      const bmp = await createImageBitmap(file);
      const canvas = document.createElement("canvas");
      canvas.width = bmp.width * 2; canvas.height = bmp.height * 2;
      const ctx = canvas.getContext("2d");
      ctx.filter = "contrast(1.4) brightness(1.1)";
      ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise(r => canvas.toBlob(r, "image/png"));

      setStep("Running Tesseract WASM…");
      const { data: { text } } = await Tesseract.recognize(blob, "eng", {
        tessedit_pageseg_mode: "6",
        preserve_interword_spaces: "1",
        logger: m => { if (m.progress) { setProgress(Math.round(m.progress * 100)); if (m.status) setStep(m.status); } }
      });

      setRawText(text);
      const parsed = parseOCRText(text);

      // ── OCR confidence gate ────────────────────────────────────────────────
      // If critical fields are missing, surface a warning so the user corrects
      // them before saving — prevents garbage from silently entering the DB.
      const lowAmt  = parsed.amount === 0;
      const lowMrch = parsed.merchant === "Unknown Merchant";
      setConf({ lowAmt, lowMrch, hasIssue: lowAmt || lowMrch });

      setEp({ ...parsed });
      setPhase("review");
    } catch (err) {
      console.error("OCR error:", err);
      addToast("OCR failed — try a higher-contrast screenshot", "error");
      setPhase("idle");
    }
  };

  const handleFile = (file) => { if (!file) return; setPhase("uploading"); setTimeout(() => runOCR(file), 300); };
  const handleDrop = (e) => { e.preventDefault(); setDrag(false); handleFile(e.dataTransfer.files[0]); };
  const reset = () => { setPhase("idle"); setEp(null); setRawText(""); setConf(null); };

  const handleSave = () => {
    onAdd({ ...ep, tx_date: toISO(ep.timestamp), source: "ocr" });
    addToast("Transaction saved & synced", "success");
    reset();
  };

  return (
    <div className="fade-up" style={{ maxWidth:680, margin:"0 auto" }}>
      <div style={{ marginBottom:24 }}>
        <div style={{ fontFamily:"var(--font-serif)", fontSize:22, marginBottom:6 }}>OCR Import</div>
        <p style={{ color:"var(--text-mid)", fontSize:13 }}>Tesseract.js (WASM) processes the image entirely client-side — nothing leaves your device.</p>
      </div>

      {phase === "idle" && (
        <div className={`upload-zone ${drag?"drag-over":""}`}
          onDragOver={e => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
          onDrop={handleDrop} onClick={() => fileRef.current?.click()}>
          <input ref={fileRef} type="file" accept="image/*" style={{ display:"none" }} onChange={e => handleFile(e.target.files[0])} />
          <div className="upload-icon">📷</div>
          <div className="upload-title">Drop screenshot here</div>
          <div className="upload-sub">PNG · JPG · WebP — PhonePe, GPay, Paytm, HDFC, ICICI…</div>
          <div style={{ marginTop:20, display:"flex", gap:8, justifyContent:"center", flexWrap:"wrap" }}>
            {["PhonePe","GPay","Paytm","HDFC","ICICI","Axis","Kotak","SBI"].map(b => <span key={b} className="tag tag-lo">{b}</span>)}
          </div>
        </div>
      )}

      {(phase === "uploading" || phase === "ocr") && (
        <div className="ocr-progress fade-up">
          <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:8 }}>
            <div className="spinner" />
            <span style={{ fontFamily:"var(--font-mono)", fontSize:11, color:"var(--text-mid)", letterSpacing:1 }}>
              {phase === "uploading" ? "Decoding image…" : step}
            </span>
          </div>
          <div className="progress-bar-wrap"><div className="progress-bar" style={{ width:`${phase==="uploading"?15:progress}%` }}/></div>
          <div style={{ display:"flex", justifyContent:"space-between" }}>
            <span className="ocr-step">Tesseract.js · WASM · Fully offline</span>
            <span className="ocr-step">{phase==="uploading"?15:progress}%</span>
          </div>
        </div>
      )}

      {phase === "review" && ep && (
        <div className="fade-up">
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:14 }}>
            <span style={{ fontFamily:"var(--font-serif)", fontSize:17 }}>Review extracted fields</span>
            <div style={{ display:"flex", gap:6 }}>
              <span className="tag tag-jade">OCR complete</span>
              {conf?.hasIssue && <span className="tag tag-amber">⚠ Review required</span>}
            </div>
          </div>

          {conf?.hasIssue && (
            <div className="conf-warn">
              <div style={{ fontSize:16 }}>⚠️</div>
              <div className="conf-warn-text">
                {conf.lowAmt  && <div>Amount could not be detected — enter it manually below.</div>}
                {conf.lowMrch && <div>Merchant name was not identified — fill it in below.</div>}
              </div>
            </div>
          )}

          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12, marginBottom:16 }}>
            <div style={{ background:"var(--surface)", border:"1px solid var(--border)", borderRadius:8, padding:14 }}>
              <div className="stat-label" style={{ marginBottom:8 }}>Raw OCR Text</div>
              <pre style={{ fontFamily:"var(--font-mono)", fontSize:10, color:"var(--text-mid)", whiteSpace:"pre-wrap", lineHeight:1.7, maxHeight:260, overflow:"auto" }}>{rawText}</pre>
            </div>
            <div className="parsed-preview">
              <div className="stat-label" style={{ marginBottom:8 }}>Parsed Fields</div>
              {[
                { key:"merchant",  label:"Merchant",     isErr: conf?.lowMrch },
                { key:"ref",       label:"Reference ID", isErr: false },
                { key:"timestamp", label:"Timestamp",    isErr: false },
              ].map(({ key, label, isErr }) => (
                <div key={key} className="field-row">
                  <div className="field-key">{label}</div>
                  <input className={`field-edit${isErr?" err":""}`} value={ep[key]||""} onChange={e => setEp(p => ({ ...p, [key]: e.target.value }))} />
                </div>
              ))}
              <div className="field-row">
                <div className="field-key">Amount</div>
                <input type="number" min="0" step="0.01" className={`field-edit${conf?.lowAmt?" err":""}`}
                  value={ep.amount||""} onChange={e => setEp(p => ({ ...p, amount: parseFloat(e.target.value)||0 }))}
                  style={{ color:"var(--amber)", fontWeight:600, fontSize:15 }} />
              </div>
              <div className="field-row">
                <div className="field-key">Type</div>
                <div style={{ display:"flex", gap:6 }}>
                  {["debit","credit"].map(t => (
                    <button key={t} className={`tag ${ep.type===t?(t==="debit"?"tag-rose":"tag-jade"):"tag-lo"}`}
                      style={{ cursor:"pointer" }} onClick={() => setEp(p => ({ ...p, type:t }))}>{t}</button>
                  ))}
                </div>
              </div>
              <div className="field-row">
                <div className="field-key">Category</div>
                <select value={ep.category} onChange={e => setEp(p => ({ ...p, category: e.target.value }))}
                  style={{ background:"var(--obsidian)", border:"1px solid var(--border-hi)", borderRadius:4, padding:"4px 8px", color:"var(--text-hi)", fontFamily:"var(--font-mono)", fontSize:11 }}>
                  {CATEGORIES.map(c => <option key={c.id} value={c.id}>{c.emoji} {c.label}</option>)}
                </select>
              </div>
            </div>
          </div>

          <div style={{ display:"flex", gap:8, justifyContent:"flex-end" }}>
            <button className="btn btn-ghost" onClick={reset}>Discard</button>
            <button className="btn btn-primary" onClick={handleSave}>Save Transaction</button>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── TransactionsPage ─────────────────────────────────────────────────────────
function TransactionsPage({ transactions, onDelete, onCategoryChange }) {
  const [search, setSearch]         = useState("");
  const [catFilter, setCatFilter]   = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");

  const filtered = transactions.filter(t => {
    const q = search.toLowerCase();
    const ms = !search || [t.merchant, t.ref, t.note].some(v => (v||"").toLowerCase().includes(q));
    return ms && (catFilter === "all" || t.category === catFilter) && (typeFilter === "all" || t.type === typeFilter);
  });
  const net = filtered.reduce((s, t) => t.type==="debit" ? s - +t.amount : s + +t.amount, 0);

  const inputStyle = { background:"var(--surface)", border:"1px solid var(--border)", borderRadius:6, padding:"8px 12px", color:"var(--text-hi)", fontFamily:"var(--font-sans)", fontSize:13, outline:"none" };

  return (
    <div className="fade-up">
      <div style={{ display:"flex", gap:10, marginBottom:20, flexWrap:"wrap", alignItems:"center" }}>
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search merchant, ref, note…" style={{ ...inputStyle, flex:1, minWidth:200 }} />
        <select value={catFilter} onChange={e => setCatFilter(e.target.value)} style={{ ...inputStyle, fontFamily:"var(--font-mono)", fontSize:11 }}>
          <option value="all">All Categories</option>
          {CATEGORIES.map(c => <option key={c.id} value={c.id}>{c.emoji} {c.label}</option>)}
        </select>
        <select value={typeFilter} onChange={e => setTypeFilter(e.target.value)} style={{ ...inputStyle, fontFamily:"var(--font-mono)", fontSize:11 }}>
          <option value="all">All Types</option><option value="debit">Debit</option><option value="credit">Credit</option>
        </select>
        <div style={{ fontFamily:"var(--font-mono)", fontSize:11, color:"var(--text-lo)" }}>
          {filtered.length} rows · Net: <span style={{ color: net>=0?"var(--jade)":"var(--rose)" }}>₹{fmt(Math.abs(net))}</span>
        </div>
      </div>
      {filtered.length === 0
        ? <div className="empty">No transactions match your filters</div>
        : <div className="tx-list">{filtered.map(tx => <TxRow key={tx.id} tx={tx} onDelete={onDelete} onCategoryChange={onCategoryChange} />)}</div>
      }
    </div>
  );
}

// ─── AnalyticsPage ────────────────────────────────────────────────────────────
function AnalyticsPage({ transactions }) {
  const debits = transactions.filter(t => t.type === "debit");
  const totalExpense = debits.reduce((s, t) => s + +t.amount, 0) || 1;

  const bycat = {};
  for (const t of debits) bycat[t.category] = (bycat[t.category]||0) + +t.amount;
  const catData = CATEGORIES.filter(c => bycat[c.id])
    .map(c => ({ ...c, amount:bycat[c.id], pct:bycat[c.id]/totalExpense*100 }))
    .sort((a,b) => b.amount-a.amount);

  const byMerchant = {};
  for (const t of debits) byMerchant[t.merchant] = (byMerchant[t.merchant]||0) + +t.amount;
  const topMerchants = Object.entries(byMerchant).sort((a,b)=>b[1]-a[1]).slice(0,7)
    .map(([name,amt]) => ({ name: name.length>14 ? name.slice(0,14)+"…" : name, amt }));

  const trend = computeSpendingTrend(transactions);
  const avgDaily = totalExpense / 30;
  const maxTx = debits.reduce((m,t) => Math.max(m,+t.amount), 0);

  return (
    <div className="fade-up">
      <div className="analytics-grid">
        <div className="chart-card">
          <div className="card-header"><span className="card-title">Spending Distribution</span><span className="card-meta">by category</span></div>
          <div style={{ display:"flex", gap:20, alignItems:"center" }}>
            <ResponsiveContainer width={160} height={160}>
              <PieChart>
                <Pie data={catData} cx="50%" cy="50%" innerRadius={45} outerRadius={70} dataKey="amount" stroke="none">
                  {catData.map((e,i) => <Cell key={i} fill={e.color}/>)}
                </Pie>
                <Tooltip content={({ active, payload }) => {
                  if (!active||!payload?.[0]) return null;
                  const d = payload[0].payload;
                  return <div className="custom-tip" style={{ padding:"8px 12px" }}>{d.emoji} {d.label}<br/>₹{fmtShort(d.amount)} ({d.pct.toFixed(1)}%)</div>;
                }}/>
              </PieChart>
            </ResponsiveContainer>
            <div style={{ flex:1 }}>
              {catData.length===0 && <div style={{ color:"var(--text-lo)", fontSize:12 }}>No data yet</div>}
              {catData.map(c => (
                <div key={c.id} className="category-row">
                  <div className="cat-dot" style={{ background:c.color }}/>
                  <div className="cat-name">{c.emoji} {c.label}</div>
                  <div className="cat-amount">₹{fmtShort(c.amount)}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="chart-card">
          <div className="card-header"><span className="card-title">Top Merchants</span><span className="card-meta">by spend</span></div>
          {topMerchants.length===0
            ? <div style={{ color:"var(--text-lo)", fontSize:12, padding:"20px 0" }}>No expense data yet</div>
            : <ResponsiveContainer width="100%" height={220}>
                <BarChart data={topMerchants} layout="vertical">
                  <XAxis type="number" stroke="var(--text-lo)" tick={{ fontFamily:"IBM Plex Mono",fontSize:9 }} axisLine={false} tickLine={false} tickFormatter={fmtShort}/>
                  <YAxis type="category" dataKey="name" stroke="var(--text-lo)" tick={{ fontFamily:"IBM Plex Mono",fontSize:10,fill:"var(--text-mid)" }} axisLine={false} tickLine={false} width={100}/>
                  <Tooltip content={<CustomTooltip/>}/>
                  <Bar dataKey="amt" name="Spent" fill="var(--amber)" radius={[0,3,3,0]} opacity={.85}/>
                </BarChart>
              </ResponsiveContainer>
          }
        </div>
      </div>

      <div className="chart-card" style={{ marginBottom:16 }}>
        <div className="card-header"><span className="card-title">Monthly Cashflow</span><span className="card-meta">last 6 months</span></div>
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={trend}>
            <XAxis dataKey="month" stroke="var(--text-lo)" tick={{ fontFamily:"IBM Plex Mono",fontSize:10 }} axisLine={false} tickLine={false}/>
            <YAxis stroke="var(--text-lo)" tick={{ fontFamily:"IBM Plex Mono",fontSize:10 }} axisLine={false} tickLine={false} tickFormatter={fmtShort}/>
            <Tooltip content={<CustomTooltip/>}/>
            <Bar dataKey="income"  name="Income"  fill="var(--jade)" opacity={.75} radius={[3,3,0,0]}/>
            <Bar dataKey="expense" name="Expense" fill="var(--rose)"  opacity={.75} radius={[3,3,0,0]}/>
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:16 }}>
        {[
          { label:"Avg Daily Spend",     value:`₹${fmtShort(avgDaily)}`,           color:"amber", sub:"30-day estimate"    },
          { label:"Largest Transaction", value:`₹${fmtShort(maxTx)}`,             color:"rose",  sub:"single expense"     },
          { label:"Top Category",        value: catData[0]?.label||"—",            color:"sky",   sub: catData[0]?`₹${fmtShort(catData[0].amount)}`:"no data" },
        ].map(s => (
          <div key={s.label} className={`stat-card ${s.color}`}>
            <div className="stat-label">{s.label}</div>
            <div className={`stat-value ${s.color}`} style={{ fontSize:18 }}>{s.value}</div>
            <div className="stat-delta">{s.sub}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── SettingsPage ─────────────────────────────────────────────────────────────
function SettingsPage({ addToast }) {
  const [rules, setRules]     = useState(loadMerchantRules);
  const [autoSync, setAutoSync] = useState(true);
  const [autocat, setAutocat]   = useState(true);

  const handleDelete = (merchant) => {
    deleteMerchantRule(merchant);
    setRules(loadMerchantRules());
    addToast(`Rule for "${merchant}" removed`, "info");
  };

  const Toggle = ({ val, set }) => (
    <div onClick={() => set(!val)} style={{ width:36, height:20, borderRadius:10, background:val?"var(--jade)":"var(--border-hi)", cursor:"pointer", position:"relative", transition:"background .2s", flexShrink:0 }}>
      <div style={{ width:14, height:14, borderRadius:7, background:"white", position:"absolute", top:3, left:val?19:3, transition:"left .2s" }}/>
    </div>
  );

  return (
    <div className="fade-up" style={{ maxWidth:560 }}>
      <div className="nav-label" style={{ marginBottom:12 }}>Sync & Processing</div>
      {[
        { label:"Auto-sync to Supabase",        sub:"Push changes when online",          val:autoSync, set:setAutoSync },
        { label:"Auto-categorise merchants",     sub:"Rule-based detection on import",    val:autocat,  set:setAutocat  },
      ].map(item => (
        <div key={item.label} style={{ display:"flex", alignItems:"center", gap:12, padding:"14px 16px", background:"var(--surface)", border:"1px solid var(--border)", borderRadius:8, marginBottom:8 }}>
          <div style={{ flex:1 }}>
            <div style={{ fontSize:13, fontWeight:500 }}>{item.label}</div>
            <div style={{ fontSize:11, color:"var(--text-lo)", marginTop:2 }}>{item.sub}</div>
          </div>
          <Toggle val={item.val} set={item.set}/>
        </div>
      ))}

      <div className="nav-label" style={{ margin:"24px 0 12px" }}>Merchant Category Rules</div>
      <div style={{ background:"var(--surface)", border:"1px solid var(--border)", borderRadius:8, overflow:"hidden" }}>
        {Object.keys(rules).length === 0 ? (
          <div style={{ padding:24, color:"var(--text-lo)", fontSize:12, textAlign:"center", fontStyle:"italic" }}>
            No rules yet. Click any category tag in Transactions to create one automatically.
          </div>
        ) : (
          <table className="rules-table">
            <thead><tr><th>Merchant</th><th>Category</th><th></th></tr></thead>
            <tbody>
              {Object.entries(rules).map(([merchant, cat]) => {
                const c = CAT_MAP[cat] || CAT_MAP.other;
                return (
                  <tr key={merchant}>
                    <td style={{ fontFamily:"var(--font-mono)", fontSize:11 }}>{merchant}</td>
                    <td><span className="tag" style={{ color:c.color, borderColor:c.color+"44", background:c.color+"0d" }}>{c.emoji} {c.label}</span></td>
                    <td style={{ textAlign:"right" }}>
                      <button className="btn btn-danger" style={{ padding:"3px 10px", fontSize:10 }} onClick={() => handleDelete(merchant)}>Remove</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      <div className="nav-label" style={{ margin:"24px 0 10px" }}>Stack</div>
      <div style={{ display:"flex", flexWrap:"wrap", gap:6 }}>
        {["React 19","Vite 7","Tesseract.js 7","idb-keyval","Supabase","PostgreSQL","JWT Auth","Row-Level Security","WASM","vite-plugin-pwa"].map(t => (
          <span key={t} className="tag tag-lo">{t}</span>
        ))}
      </div>
    </div>
  );
}

// ─── Toast ────────────────────────────────────────────────────────────────────
function ToastContainer({ toasts }) {
  return (
    <div className="toast-container">
      {toasts.map(t => (
        <div key={t.id} className={`toast ${t.type}`}>
          <span>{t.type==="success"?"✓":t.type==="error"?"✗":"i"}</span>{t.msg}
        </div>
      ))}
    </div>
  );
}

// ─── AuthPage ─────────────────────────────────────────────────────────────────
function AuthPage() {
  const [tab, setTab]           = useState("login");
  const [email, setEmail]       = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState("");
  const [success, setSuccess]   = useState("");

  const handle = async () => {
    setError(""); setSuccess(""); setLoading(true);
    try {
      if (tab === "login") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      } else {
        const { error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;
        setSuccess("Check your email to confirm your account.");
      }
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  };

  const inp = { className:"modal-input", style:{ marginTop:0 } };

  return (
    <div className="auth-wrap">
      <div className="auth-card">
        <div className="auth-brand"><span style={{ color:"var(--amber)" }}>●</span> Ledger</div>
        <div className="auth-sub">Personal Finance · PWA</div>
        <div className="auth-tabs">
          {["login","signup"].map(t => (
            <div key={t} className={`auth-tab ${tab===t?"active":""}`} onClick={() => { setTab(t); setError(""); setSuccess(""); }}>
              {t==="login"?"Sign In":"Sign Up"}
            </div>
          ))}
        </div>
        {error   && <div style={{ background:"rgba(224,92,92,.08)", border:"1px solid var(--rose-dim)", borderRadius:6, padding:"10px 12px", fontSize:12, color:"var(--rose)", marginBottom:16 }}>{error}</div>}
        {success && <div style={{ background:"rgba(46,204,113,.08)", border:"1px solid var(--jade-dim)", borderRadius:6, padding:"10px 12px", fontSize:12, color:"var(--jade)", marginBottom:16 }}>{success}</div>}
        <div className="modal-field">
          <div className="modal-label">Email</div>
          <input {...inp} type="email" className="modal-input" placeholder="you@example.com" value={email} onChange={e => setEmail(e.target.value)} onKeyDown={e => e.key==="Enter" && handle()} />
        </div>
        <div className="modal-field">
          <div className="modal-label">Password</div>
          <input {...inp} type="password" className="modal-input" placeholder="••••••••" value={password} onChange={e => setPassword(e.target.value)} onKeyDown={e => e.key==="Enter" && handle()} />
        </div>
        <button className="btn btn-primary" style={{ width:"100%", justifyContent:"center", marginTop:8 }} onClick={handle} disabled={loading}>
          {loading ? "…" : tab==="login" ? "Sign In" : "Create Account"}
        </button>
      </div>
    </div>
  );
}

// ─── FinanceApp ───────────────────────────────────────────────────────────────
function FinanceApp({ user }) {
  const [page, setPage]               = useState("dashboard");
  const [transactions, setTransactions] = useState([]);
  const [toasts, setToasts]           = useState([]);
  const [showManual, setShowManual]   = useState(false);
  const [syncing, setSyncing]         = useState(false);

  // ── Startup: IndexedDB cache → then Supabase (authoritative) ─────────────
  useEffect(() => {
    (async () => {
      // Step 1: Show cached data instantly — makes PWA feel snappy
      const cached = await get("transactions");
      if (cached?.length) setTransactions(cached);

      // Step 2: Fetch from Supabase and update both state + cache
      setSyncing(true);
      const { data, error } = await supabase
        .from("transactions")
        .select("*")
        .eq("user_id", user.id)                             // ← row-level safety
        .order("tx_date", { ascending: false });
      setSyncing(false);

      if (error) { console.error("Load error:", error); return; }
      const txs = data || [];
      setTransactions(txs);
      await set("transactions", txs);
    })();
  }, [user.id]);

  const addToast = useCallback((msg, type = "info") => {
    const id = Date.now();
    setToasts(ts => [...ts, { id, msg, type }]);
    setTimeout(() => setToasts(ts => ts.filter(t => t.id !== id)), 3500);
  }, []);

  // ── addTx: full schema + optimistic update ────────────────────────────────
  const addTx = useCallback(async (tx) => {
    const id = crypto.randomUUID();   // same UUID used locally + in Supabase
    const newTx = {
      id,
      user_id:    user.id,
      merchant:   tx.merchant   || "Unknown",
      amount:     Number(tx.amount) || 0,
      type:       tx.type       || "debit",
      category:   tx.category   || detectCategory(tx.merchant),
      tx_date:    tx.tx_date    || new Date().toISOString(),
      note:       tx.note       || "",
      source:     tx.source     || "manual",
      ref:        tx.ref        || "",
      created_at: new Date().toISOString(),
    };

    // Persist merchant category rule for future auto-detection
    saveMerchantRule(newTx.merchant, newTx.category);

    // Optimistic local update
    setTransactions(ts => { const u = [newTx, ...ts]; set("transactions", u); return u; });

    // Sync to Supabase
    const { error } = await supabase.from("transactions").insert({
      id: newTx.id, user_id: newTx.user_id, merchant: newTx.merchant,
      amount: newTx.amount, type: newTx.type, category: newTx.category,
      tx_date: newTx.tx_date, note: newTx.note, source: newTx.source, ref: newTx.ref,
    });
    if (error) { console.error("Insert error:", error); addToast("Saved locally (sync failed)", "info"); }
  }, [user.id, addToast]);

  // ── updateTxCategory: inline edit + persist rule ──────────────────────────
  const updateTxCategory = useCallback(async (id, category, merchant) => {
    saveMerchantRule(merchant, category);
    setTransactions(ts => { const u = ts.map(t => t.id===id ? { ...t, category } : t); set("transactions", u); return u; });
    const { error } = await supabase.from("transactions")
      .update({ category })
      .eq("id", id)
      .eq("user_id", user.id);                              // ← row-level safety
    if (!error) addToast(`Category saved + rule created for "${merchant}"`, "success");
    else console.error("Update error:", error);
  }, [user.id, addToast]);

  // ── deleteTx ──────────────────────────────────────────────────────────────
  const deleteTx = useCallback(async (id) => {
    setTransactions(ts => { const u = ts.filter(t => t.id!==id); set("transactions", u); return u; });
    await supabase.from("transactions").delete()
      .eq("id", id).eq("user_id", user.id);                // ← row-level safety
    addToast("Transaction deleted", "info");
  }, [user.id, addToast]);

  const NAV = [
    { id:"dashboard", label:"Dashboard" },
    { id:"upload",    label:"OCR Import" },
    { id:"txns",      label:"Transactions" },
    { id:"analytics", label:"Analytics" },
    { id:"settings",  label:"Settings" },
  ];
  const TITLES = { dashboard:"Overview", upload:"OCR Import", txns:"All Transactions", analytics:"Analytics", settings:"Settings" };
  const initials = user.email?.slice(0,2).toUpperCase() || "?";

  return (
    <>
      <style>{css}</style>
      <div className="app">
        <div className="sidebar">
          <div className="sidebar-brand">
            <div className="brand-mark"><span className="dot"/> Ledger</div>
            <div className="brand-sub">Personal Finance · PWA</div>
          </div>
          <div className="nav-section">
            <div className="nav-label">Navigation</div>
            {NAV.map(n => (
              <div key={n.id} className={`nav-item ${page===n.id?"active":""}`} onClick={() => setPage(n.id)}>
                <NavIcon id={n.id}/>{n.label}
              </div>
            ))}
          </div>
          <div className="sidebar-footer">
            <div className="user-chip">
              <div className="user-avatar">{initials}</div>
              <div className="user-info">
                <div className="user-name">{user.email}</div>
                <div className="user-status">{syncing ? "● syncing…" : "● synced"}</div>
              </div>
            </div>
          </div>
        </div>

        <div className="main">
          <div className="topbar">
            <div className="page-title">{TITLES[page]}</div>
            <div className="topbar-actions">
              <button className="btn btn-ghost" style={{ fontSize:11, padding:"5px 12px" }} onClick={() => setShowManual(true)}>+ Add</button>
              <button className="btn btn-primary" onClick={() => setPage("upload")}>📷 Import</button>
              <button className="btn btn-ghost" style={{ fontSize:11, padding:"5px 12px" }} onClick={() => supabase.auth.signOut()}>Sign out</button>
            </div>
          </div>
          <div className="page-content">
            {page==="dashboard" && <Dashboard transactions={transactions}/>}
            {page==="upload"    && <UploadPage onAdd={addTx} addToast={addToast}/>}
            {page==="txns"      && <TransactionsPage transactions={transactions} onDelete={deleteTx} onCategoryChange={updateTxCategory}/>}
            {page==="analytics" && <AnalyticsPage transactions={transactions}/>}
            {page==="settings"  && <SettingsPage addToast={addToast}/>}
          </div>
        </div>
      </div>

      {showManual && <ManualTxModal onSave={tx => { addTx(tx); setShowManual(false); }} onClose={() => setShowManual(false)}/>}
      <ToastContainer toasts={toasts}/>
    </>
  );
}

// ─── Root ─────────────────────────────────────────────────────────────────────
export default function App() {
  const [user, setUser]       = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => { setUser(data.session?.user ?? null); setLoading(false); });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_, s) => setUser(s?.user ?? null));
    return () => subscription.unsubscribe();
  }, []);

  if (loading) return (
    <div style={{ background:"var(--obsidian)", color:"var(--text-lo)", height:"100vh", display:"flex", alignItems:"center", justifyContent:"center", fontFamily:"IBM Plex Mono", fontSize:12 }}>
      <style>{css}</style>Loading…
    </div>
  );
  if (!user) return <><style>{css}</style><AuthPage/></>;
  return <FinanceApp user={user}/>;
}