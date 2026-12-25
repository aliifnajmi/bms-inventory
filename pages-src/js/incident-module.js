(function () {
'use strict';

const db = () => window.bmsSupabase;
const $ = (selector) => document.querySelector(selector);
const esc = (value) => String(value == null ? '' : value).replace(/[&<>"']/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[c]));
const fmt = (value) => value ? new Date(value).toLocaleString('en-MY', {
  day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
}) : '—';
const mins = (value) => value == null || !Number.isFinite(Number(value)) ? '—' : Math.max(0, Math.round(Number(value))) + ' min';
const SLA = { Critical: [5, 15], High: [15, 30], Medium: [30, 60], Low: [60, 120] };
const STATUSES = ['Open', 'In Progress', 'Pending Parts', 'Resolved', 'Closed'];
const SEVERITIES = ['Critical', 'High', 'Medium', 'Low'];
let records = [];
let filters = { search: '', status: 'All', severity: 'All' };
let charts = [];

const css = [
'.bi-wrap{font-family:inherit;color:#1e293b}.bi-wrap *{box-sizing:border-box}',
'.bi-head{display:flex;justify-content:space-between;align-items:flex-start;gap:14px;flex-wrap:wrap;margin:0 0 16px}',
'.bi-heading{display:flex;gap:12px;align-items:center}.bi-mark{width:42px;height:42px;border-radius:12px;background:#fff1ef;color:#c34d43;display:grid;place-items:center;font-size:21px;font-weight:900}',
'.bi-heading h2{font-size:22px;letter-spacing:-.035em;margin:0 0 4px;font-weight:800}.bi-sub{font-size:11px;color:#77869a;line-height:1.5}',
'.bi-actions{display:flex;gap:8px;flex-wrap:wrap}.bi-btn{border:1px solid #dce4eb;background:#fff;color:#344255;border-radius:8px;padding:9px 12px;font:inherit;font-size:11px;font-weight:750;min-height:36px;cursor:pointer}.bi-btn:hover{background:#f7fafc;border-color:#afbdca}.bi-btn.primary{background:#0d766f;border-color:#0d766f;color:#fff}.bi-btn:disabled{opacity:.55;cursor:wait}',
'.bi-message{display:none;margin:0 0 12px;padding:10px 12px;border-radius:8px;font-size:11px;line-height:1.5;background:#eaf5f2;color:#176b5d}.bi-message.error{background:#fff0ef;color:#a53631}',
'.bi-stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin:0 0 14px}.bi-stat{background:#fff;border:1px solid #e2e8ef;border-radius:10px;padding:13px 14px;min-height:86px;position:relative;overflow:hidden}.bi-stat:after{content:"";position:absolute;right:0;top:0;bottom:0;width:3px;background:#cbd5e1}.bi-stat[data-tone=red]:after{background:#d45c53}.bi-stat[data-tone=blue]:after{background:#4384c7}.bi-stat[data-tone=green]:after{background:#39966d}.bi-stat[data-tone=amber]:after{background:#d69b3e}.bi-stat span{display:block;font-size:9px;letter-spacing:.08em;font-weight:800;color:#7b8999;text-transform:uppercase}.bi-stat strong{display:block;margin-top:6px;font-size:25px;line-height:1;font-weight:800;font-variant-numeric:tabular-nums}.bi-stat small{display:block;margin-top:5px;font-size:10px;color:#8491a1}',
'.bi-grid{display:grid;grid-template-columns:minmax(0,1.6fr) minmax(260px,1fr);gap:12px;margin-bottom:14px}.bi-card{background:#fff;border:1px solid #e2e8ef;border-radius:11px;margin:0 0 14px;overflow:hidden}.bi-grid .bi-card{margin:0}.bi-card-head{padding:13px 15px;border-bottom:1px solid #edf1f4;display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap}.bi-card-head h3{margin:0;font-size:13px;font-weight:800;color:#29394c}.bi-card-head p{margin:3px 0 0;color:#8491a1;font-size:10px}.bi-chart{height:245px;padding:12px 14px}.bi-pending{padding:8px 14px 13px}.bi-pending-item{display:flex;justify-content:space-between;gap:10px;padding:10px 0;border-bottom:1px solid #f0f3f6;font-size:10px}.bi-pending-item:last-child{border-bottom:0}.bi-pending-item strong{display:block;color:#334155;font-size:11px}.bi-pending-item small{display:block;color:#8995a4;margin-top:3px}.bi-muted{color:#8793a2;font-size:10px}',
'.bi-toolbar{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:12px 14px}.bi-search{flex:1 1 220px}.bi-toolbar input,.bi-toolbar select{min-height:36px;border:1px solid #dbe3ea;border-radius:7px;padding:8px 10px;background:#fff;color:#26374a;font:inherit;font-size:11px}.bi-toolbar select{width:auto;min-width:130px}.bi-count{font-size:10px;color:#8190a0;margin-left:auto}',
'.bi-table-wrap{overflow:auto}.bi-table{width:100%;border-collapse:collapse;min-width:1700px}.bi-table th{font-size:9px;text-transform:uppercase;letter-spacing:.055em;color:#e8eef5;background:#24364b;text-align:left;padding:11px 10px;border-bottom:1px solid #dbe3ea;white-space:nowrap}.bi-table td{font-size:10px;color:#425166;padding:10px;border-bottom:1px solid #eff2f5;vertical-align:top;line-height:1.45}.bi-table tr:last-child td{border-bottom:0}.bi-table strong{color:#26374a}.bi-table .wrap-cell{min-width:145px;max-width:230px;white-space:normal}.bi-table .wide-cell{min-width:210px;max-width:290px;white-space:normal}.bi-table .id-cell{min-width:135px}.bi-table .time-cell{min-width:135px;white-space:nowrap}.bi-table .owner-cell{min-width:125px}.bi-pill{display:inline-flex;padding:4px 7px;border-radius:5px;font-size:9px;font-weight:850;white-space:nowrap;background:#edf2f6;color:#617286}.bi-pill.critical,.bi-pill.high{background:#fff0ef;color:#b54742}.bi-pill.medium{background:#fff5df;color:#94651b}.bi-pill.low{background:#eef4f7;color:#607487}.bi-pill.open,.bi-pill.pending-parts{background:#fff5df;color:#94651b}.bi-pill.in-progress{background:#eaf2fb;color:#416b9a}.bi-pill.resolved,.bi-pill.closed{background:#eaf5f0;color:#277653}.bi-row-actions{display:flex;gap:5px;white-space:nowrap}.bi-row-actions .bi-btn{padding:6px 8px;min-height:28px;font-size:9px}.bi-empty{padding:28px 12px!important;text-align:center;color:#8995a4!important}.bi-sla-late{color:#b54742;font-weight:800}.bi-sla-ok{color:#277653;font-weight:750}',
'.bi-form{padding:15px;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:11px}.bi-field{display:flex;flex-direction:column;gap:5px;font-size:10px;font-weight:750;color:#596a7d;min-width:0}.bi-field.full{grid-column:1/-1}.bi-field input,.bi-field select,.bi-field textarea{width:100%;min-height:38px;border:1px solid #dbe3ea;border-radius:7px;padding:8px 10px;background:#fff;color:#26374a;font:inherit;font-size:12px;min-width:0}.bi-field textarea{resize:vertical;min-height:70px}.bi-field input:focus,.bi-field select:focus,.bi-field textarea:focus,.bi-toolbar input:focus,.bi-toolbar select:focus{outline:3px solid #0d948833;border-color:#0d9488}.bi-required{color:#bd403b}.bi-form-note{grid-column:1/-1;font-size:10px;color:#8491a1;line-height:1.5}.bi-form-actions{grid-column:1/-1;display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap;padding-top:3px}.bi-form-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:11px}.bi-section-label{grid-column:1/-1;border-top:1px solid #edf1f4;padding-top:10px;font-size:10px;color:#64748b;font-weight:850;text-transform:uppercase;letter-spacing:.06em}',
'.bi-sample-note{margin:12px 14px;padding:10px 12px;background:#f5f8fb;border:1px dashed #cbd5e1;border-radius:8px;color:#64748b;font-size:10px;line-height:1.5}.bi-sample-tag{display:inline-flex;background:#fff4df;color:#8a621b;border-radius:5px;padding:3px 6px;font-size:9px;font-weight:850;margin-right:5px}',
'.bi-modal{position:fixed;inset:0;z-index:10020;background:#101d2db5;display:grid;place-items:center;padding:15px}.bi-dialog{width:min(850px,100%);max-height:92vh;overflow:auto;background:#fff;border-radius:12px;box-shadow:0 24px 80px #0f172a40}.bi-dialog-head,.bi-dialog-foot{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:13px 16px;border-bottom:1px solid #e9edf1}.bi-dialog-head h3{margin:0;font-size:14px;font-weight:850}.bi-dialog-body{padding:15px;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:11px}.bi-detail{border:1px solid #edf1f4;border-radius:8px;padding:10px;min-width:0}.bi-detail span{display:block;font-size:9px;color:#8793a2;margin-bottom:4px}.bi-detail strong{display:block;font-size:11px;color:#304156;overflow-wrap:anywhere;white-space:pre-wrap}.bi-dialog-foot{justify-content:flex-end;border:0;border-top:1px solid #e9edf1;flex-wrap:wrap}',
'@media(max-width:900px){.bi-grid{grid-template-columns:1fr}}@media(max-width:700px){.bi-stats{grid-template-columns:repeat(2,minmax(0,1fr))}.bi-form{grid-template-columns:1fr}.bi-field.full,.bi-form-note,.bi-form-actions,.bi-section-label{grid-column:auto}.bi-form-grid,.bi-dialog-body{grid-template-columns:1fr}.bi-heading h2{font-size:19px}.bi-count{width:100%;margin-left:0}.bi-chart{height:220px}}'
].join('');

function sampleTime(hoursAgo) { return new Date(Date.now() - hoursAgo * 3600000).toISOString(); }
function sampleRecords() {
  return [
    { id:'sample-1', incident_no:'SAMPLE-001', issue:'STP-P5-EQP-M1_TR Equalization Tank Pump 1 recurring trip', severity:'High', equipment_tag:'STP-P5-EQP-M1_TR', location:'P5 / STP Plantroom', operator:'BMS Operator (Example)', detected_at:sampleTime(31), escalated_at:sampleTime(29), owner_trade:'Plumbers & Drainage', owner_response_at:sampleTime(27.5), response:'P&D informed; pump condition to be checked.', steps:'Recurring trip observed on BMS. Alarm monitored and escalated to P&D.', fix:'Pending site inspection / follow-up.', cause:'Under investigation', resolved_at:null, status:'In Progress', sla_escalation_minutes:15, sla_response_minutes:30, is_sample:true },
    { id:'sample-2', incident_no:'SAMPLE-002', issue:'KMF-4-2 FTS cleared; KMS-4-10 FTS remains active', severity:'Medium', equipment_tag:'KMF-4-2 / KMS-4-10', location:'Mechanical floor', operator:'BMS Operator (Example)', detected_at:sampleTime(25), escalated_at:sampleTime(24.7), owner_trade:'ACMV', owner_response_at:sampleTime(23.8), response:'ACMV notified for further checking.', steps:'Verified that KMF-4-2 FTS cleared while KMS-4-10 FTS remained active.', fix:'Follow-up required for remaining FTS alarm.', cause:'Not confirmed', resolved_at:null, status:'Open', sla_escalation_minutes:30, sla_response_minutes:60, is_sample:true },
    { id:'sample-3', incident_no:'SAMPLE-003', issue:'Chiller 5 Failure – Extended Compressor Surge', severity:'Critical', equipment_tag:'CH-5', location:'Chiller Plantroom', operator:'BMS Operator (Example)', detected_at:sampleTime(18), escalated_at:sampleTime(17.9), owner_trade:'ACMV / Duty Engineer', owner_response_at:sampleTime(17.4), response:'Duty Engineer informed for investigation.', steps:'BMS alarm acknowledged and escalated to the Duty Engineer / ACMV team.', fix:'Refer to ACMV troubleshooting and handover update.', cause:'Under investigation', resolved_at:null, status:'In Progress', sla_escalation_minutes:5, sla_response_minutes:15, is_sample:true },
    { id:'sample-4', incident_no:'SAMPLE-004', issue:'TCHWP 47-5 command ON but status OFF', severity:'High', equipment_tag:'TCHWP-47-5', location:'Level 47 / Chilled Water System', operator:'BMS Operator (Example)', detected_at:sampleTime(12), escalated_at:sampleTime(11.8), owner_trade:'ACMV / Duty Engineer', owner_response_at:sampleTime(11.2), response:'Duty Engineer and ACMV informed.', steps:'Compared command and feedback status; abnormal mismatch reported.', fix:'Await ACMV inspection and confirmation.', cause:'Not confirmed', resolved_at:null, status:'Open', sla_escalation_minutes:15, sla_response_minutes:30, is_sample:true },
    { id:'sample-5', incident_no:'SAMPLE-005', issue:'IPC-GF-510000 failed alarm reset', severity:'Medium', equipment_tag:'IPC-GF-510000', location:'Ground Floor', operator:'BMS Operator (Example)', detected_at:sampleTime(8), escalated_at:sampleTime(7.5), owner_trade:'ELV / Security System', owner_response_at:null, response:'', steps:'Alarm reset attempted; alarm remained unresolved and was reported for follow-up.', fix:'Pending technical checking.', cause:'Not confirmed', resolved_at:null, status:'Open', sla_escalation_minutes:30, sla_response_minutes:60, is_sample:true }
  ];
}
const samples = sampleRecords();

async function load() {
  const client = db();
  if (!client) throw new Error('Supabase connection is unavailable. Refresh and try again.');
  const result = await client.from('bms_incidents').select('*').order('detected_at', { ascending: false }).limit(500);
  if (result.error) throw result.error;
  records = result.data || [];
}
function isComplete(record) { return ['Resolved', 'Closed'].includes(record.status); }
function responseMinutes(record) {
  if (!record.escalated_at || !record.owner_response_at) return null;
  return Math.max(0, Math.round((new Date(record.owner_response_at) - new Date(record.escalated_at)) / 60000));
}
function sla(record, now) {
  now = now || Date.now();
  if (isComplete(record)) return { label: 'Completed', late: false };
  const detected = new Date(record.detected_at).getTime();
  if (!record.escalated_at) {
    const due = detected + Number(record.sla_escalation_minutes || 30) * 60000;
    return now > due ? { label: 'Escalation overdue', late: true } : { label: 'Awaiting escalation', late: false };
  }
  if (!record.owner_response_at) {
    const due = new Date(record.escalated_at).getTime() + Number(record.sla_response_minutes || 60) * 60000;
    return now > due ? { label: 'Owner response overdue', late: true } : { label: 'Awaiting owner response', late: false };
  }
  return { label: 'Response received', late: false };
}
function filtered(source) {
  const q = filters.search.trim().toLowerCase();
  return (source || records).filter((r) =>
    (filters.status === 'All' || r.status === filters.status) &&
    (filters.severity === 'All' || r.severity === filters.severity) &&
    (!q || [r.incident_no, r.issue, r.equipment_tag, r.location, r.operator, r.owner_trade, r.cause].join(' ').toLowerCase().includes(q))
  );
}
function stat(label, value, note, tone) {
  return '<div class="bi-stat" data-tone="' + tone + '"><span>' + label + '</span><strong>' + value + '</strong><small>' + note + '</small></div>';
}
function pill(value) {
  const key = String(value || '').toLowerCase().replace(/\s+/g, '-');
  return '<span class="bi-pill ' + esc(key) + '">' + esc(value || '—') + '</span>';
}
function responseLabel(record) {
  const duration = responseMinutes(record);
  if (duration != null) return mins(duration);
  return record.response ? 'Recorded*' : 'Not received';
}
function registerRow(record, sample) {
  const s = sla(record);
  return '<tr>' +
    '<td class="id-cell"><strong>' + esc(record.incident_no) + '</strong>' + (sample ? '<span class="bi-subline"><span class="bi-sample-tag">SAMPLE</span>Reference only</span>' : '') + '</td>' +
    '<td class="wide-cell">' + esc(record.issue) + '</td>' +
    '<td>' + pill(record.severity) + '</td>' +
    '<td class="time-cell">' + fmt(record.detected_at) + '</td>' +
    '<td class="time-cell">' + fmt(record.escalated_at) + '</td>' +
    '<td class="owner-cell">' + esc(record.owner_trade || '—') + '</td>' +
    '<td>' + esc(responseLabel(record)) + '</td>' +
    '<td class="wide-cell">' + esc(record.fix || record.steps || '—') + '</td>' +
    '<td class="wrap-cell">' + esc(record.cause || 'Not confirmed') + '</td>' +
    '<td class="time-cell">' + fmt(record.resolved_at) + '</td>' +
    '<td>' + pill(record.status) + (s.late ? '<span class="bi-subline bi-sla-late">' + esc(s.label) + '</span>' : '') + '</td>' +
    '<td><div class="bi-row-actions">' + (sample ? '<button class="bi-btn" type="button" data-sample-detail="' + esc(record.id) + '">View</button>' : '<button class="bi-btn" type="button" data-detail="' + esc(record.id) + '">Details</button><button class="bi-btn" type="button" data-copy="' + esc(record.id) + '">Copy</button>') + '</div></td>' +
    '</tr>';
}
function tableHead() {
  return '<thead><tr>' +
    '<th>1. Incident ID</th><th>2. BMS Alarm / Issue</th><th>3. Severity</th>' +
    '<th>4. Time Identified (BMS)</th><th>5. Escalated to Owner</th><th>6. Owner Name / Trade</th>' +
    '<th>7. Owner Response Time</th><th>8. Troubleshooting &amp; Fix</th><th>9. Root Cause</th>' +
    '<th>10. Resolved Time</th><th>11. Final Status</th><th>Action</th></tr></thead>';
}
function pendingRecords() {
  return records.filter((r) => !isComplete(r.status)).sort((a, b) => {
    const pa = ({ Critical: 0, High: 1, Medium: 2, Low: 3 })[a.severity] || 4;
    const pb = ({ Critical: 0, High: 1, Medium: 2, Low: 3 })[b.severity] || 4;
    return pa - pb || new Date(a.detected_at) - new Date(b.detected_at);
  }).slice(0, 5);
}
function dashboardHtml() {
  const active = records.filter((r) => !isComplete(r.status)).length;
  const delayed = records.filter((r) => sla(r).late).length;
  const responseValues = records.map(responseMinutes).filter((v) => v != null);
  const avg = responseValues.length ? mins(responseValues.reduce((a, b) => a + b, 0) / responseValues.length) : '—';
  const pending = pendingRecords();
  const recent = records.slice(0, 5);
  return '<section class="bi-stats">' +
    stat('Total incidents', records.length, 'Live records in Supabase', 'blue') +
    stat('Open / in progress', active, 'Requires follow-up', 'amber') +
    stat('Delayed escalation / SLA', delayed, 'Exceeded target response', 'red') +
    stat('Avg. owner response', avg, responseValues.length + ' response(s) recorded', 'green') +
    '</section>' +
    '<div class="bi-grid">' +
      '<section class="bi-card"><div class="bi-card-head"><div><h3>Escalation Delay vs. Owner Response Time</h3><p>Response performance in minutes · live incident records</p></div></div><div class="bi-chart"><canvas id="biResponseChart"></canvas></div></section>' +
      '<section class="bi-card"><div class="bi-card-head"><div><h3>Incidents by Final Status</h3><p>Current resolution snapshot</p></div></div><div class="bi-chart"><canvas id="biStatusChart"></canvas></div></section>' +
    '</div>' +
    '<div class="bi-grid">' +
      '<section class="bi-card"><div class="bi-card-head"><div><h3>Pending Owner Action</h3><p>Open incidents requiring attention</p></div><span class="bi-pill open">' + pending.length + ' shown</span></div><div class="bi-pending">' +
        (pending.length ? pending.map((r) => '<div class="bi-pending-item"><div><strong>' + esc(r.incident_no) + ' · ' + esc(r.issue) + '</strong><small>' + esc(r.owner_trade || 'Owner not assigned') + ' · ' + fmt(r.detected_at) + '</small></div>' + pill(r.severity) + '</div>').join('') : '<div class="bi-muted" style="padding:18px 0">No pending owner action. Great.</div>') +
      '</div></section>' +
      '<section class="bi-card"><div class="bi-card-head"><div><h3>Recent Incidents</h3><p>Latest live records</p></div><button class="bi-btn" type="button" data-scroll="biRegister">View full register</button></div><div class="bi-pending">' +
        (recent.length ? recent.map((r) => '<div class="bi-pending-item"><div><strong>' + esc(r.incident_no) + ' · ' + esc(r.issue) + '</strong><small>' + esc(r.owner_trade || 'Owner not assigned') + '</small></div>' + pill(r.status) + '</div>').join('') : '<div class="bi-muted" style="padding:18px 0">No live incidents yet. Sample references are available below.</div>') +
      '</div></section>' +
    '</div>';
}
function formHtml() {
  return '<section class="bi-card" id="biCreateCard">' +
    '<div class="bi-card-head"><div><h3>Create New Incident</h3><p>Operator report form · detection time is recorded automatically when saved</p></div><span class="bi-pill open">NEW REPORT</span></div>' +
    '<form class="bi-form" id="biForm"><div class="bi-form-grid">' +
      '<label class="bi-field" style="grid-column:1/-1">BMS Alarm / Issue <b class="bi-required">*</b><textarea name="issue" required maxlength="500" placeholder="e.g. TCHWP 47-5 command ON but status OFF"></textarea></label>' +
      '<label class="bi-field">Severity <b class="bi-required">*</b><select name="severity" required>' + SEVERITIES.map((s) => '<option ' + (s === 'Medium' ? 'selected' : '') + '>' + s + '</option>').join('') + '</select></label>' +
      '<label class="bi-field">Equipment Tag<input name="equipment_tag" maxlength="120" placeholder="e.g. TCHWP-47-5"></label>' +
      '<label class="bi-field">Location / Level<input name="location" maxlength="160" placeholder="e.g. Level 47 / Plantroom"></label>' +
      '<label class="bi-field">Reported By / Operator <b class="bi-required">*</b><input name="operator" required maxlength="100" placeholder="Operator name"></label>' +
      '<label class="bi-field">Owner Name / Trade<input name="owner_trade" maxlength="120" placeholder="ACMV / P&D / Electrical / ELV"></label>' +
      '<label class="bi-field">Escalation Channel<select name="escalation_channel"><option>WhatsApp</option><option>Microsoft Teams</option><option>Phone Call</option><option>Radio</option><option>Other</option></select></label>' +
      '<div class="bi-section-label">Escalation &amp; owner response</div>' +
      '<label class="bi-field">Escalated to Owner at<input name="escalated_at" type="datetime-local"></label>' +
      '<label class="bi-field">Owner Response Received at<input name="owner_response_at" type="datetime-local"></label>' +
      '<label class="bi-field" style="grid-column:1/-1">Owner Response / Feedback<textarea name="response" maxlength="1500" placeholder="Trade / Engineer response or acknowledgement"></textarea></label>' +
      '<div class="bi-section-label">Investigation &amp; resolution</div>' +
      '<label class="bi-field">Initial Troubleshooting<textarea name="steps" maxlength="2000" placeholder="What did the operator check or do?"></textarea></label>' +
      '<label class="bi-field">Troubleshooting &amp; Fix<textarea name="fix" maxlength="1500" placeholder="Repair or corrective action taken"></textarea></label>' +
      '<label class="bi-field">Root Cause<textarea name="cause" maxlength="1500" placeholder="Confirmed cause; use Not confirmed if still under investigation"></textarea></label>' +
      '<label class="bi-field">Acknowledged By<input name="ack_by" maxlength="100" placeholder="Name / team"></label>' +
      '<label class="bi-field">Resolved Time<input name="resolved_at" type="datetime-local"></label>' +
      '<label class="bi-field">Final Status<select name="status"><option>Open</option><option>In Progress</option><option>Pending Parts</option><option>Resolved</option><option>Closed</option></select></label>' +
      '<label class="bi-field" style="grid-column:1/-1">Additional Notes<textarea name="notes" maxlength="2000" placeholder="Additional handover notes"></textarea></label>' +
    '</div><div class="bi-form-note">SLA targets (escalation / owner response): Critical 5 / 15 min · High 15 / 30 min · Medium 30 / 60 min · Low 60 / 120 min. Owner response duration is calculated from the escalation timestamp to the response timestamp.</div>' +
    '<div class="bi-form-actions"><button class="bi-btn" type="reset">Clear Form</button><button class="bi-btn primary" id="biSave" type="submit">Save Incident</button></div></form></section>';
}
function registerHtml() {
  const rows = filtered(records);
  return '<section class="bi-card" id="biRegister"><div class="bi-card-head"><div><h3>BMS Escalation &amp; Response Report Table</h3><p>Standardized 11-column engineering register with SLA delay calculations</p></div><div class="bi-actions"><button class="bi-btn" type="button" id="biExport">Export CSV (Excel)</button><button class="bi-btn" type="button" id="biPrint">Print / Save PDF</button></div></div>' +
    '<div class="bi-toolbar"><input class="bi-search" id="biSearch" type="search" placeholder="Search ID, alarm, equipment, owner, root cause…" value="' + esc(filters.search) + '">' +
    '<select id="biStatus"><option value="All">All statuses</option>' + STATUSES.map((s) => '<option value="' + s + '" ' + (filters.status === s ? 'selected' : '') + '>' + s + '</option>').join('') + '</select>' +
    '<select id="biSeverity"><option value="All">All severities</option>' + SEVERITIES.map((s) => '<option value="' + s + '" ' + (filters.severity === s ? 'selected' : '') + '>' + s + '</option>').join('') + '</select>' +
    '<span class="bi-count" id="biCount">Showing ' + rows.length + ' of ' + records.length + ' records</span></div>' +
    '<div class="bi-table-wrap"><table class="bi-table" id="biLiveTable">' + tableHead() + '<tbody id="biRows">' +
    (rows.length ? rows.map((r) => registerRow(r, false)).join('') : '<tr><td class="bi-empty" colspan="12">No live incidents yet. Create a new incident below or view sample reference data.</td></tr>') +
    '</tbody></table></div><div class="bi-sample-note">Owner Response Time shows the elapsed minutes between escalation and the first owner response. “Recorded*” means response text exists but no response timestamp was captured.</div></section>';
}
function sampleHtml() {
  return '<section class="bi-card" id="biSamples"><div class="bi-card-head"><div><h3>Sample Incident Data for Reference</h3><p>Examples based on typical BMS operational scenarios · not live records</p></div><button class="bi-btn" type="button" id="biToggleSamples">Hide sample data</button></div>' +
    '<div class="bi-sample-note"><span class="bi-sample-tag">SAMPLE ONLY</span>These records are illustrative reference examples. They are not inserted into Supabase, do not affect dashboard KPIs, and must not be treated as actual live incidents.</div>' +
    '<div class="bi-table-wrap" id="biSampleTableWrap"><table class="bi-table">' + tableHead() + '<tbody>' + samples.map((r) => registerRow(r, true)).join('') + '</tbody></table></div></section>';
}
function pageHtml() {
  return '<div class="bi-wrap"><style>' + css + '</style>' +
    '<header class="bi-head"><div class="bi-heading"><div class="bi-mark">!</div><div><h2>BMS Incident Management</h2><div class="bi-sub">Incident dashboard · escalation register · owner response &amp; resolution tracking</div></div></div>' +
    '<div class="bi-actions"><button class="bi-btn" id="biRefresh" type="button">↻ Refresh</button><button class="bi-btn primary" id="biJumpCreate" type="button">＋ Create New Incident</button></div></header>' +
    '<div class="bi-message" id="biMessage" role="status" aria-live="polite"></div>' +
    '<div id="biDashboard">' + dashboardHtml() + '</div>' +
    registerHtml() + sampleHtml() + formHtml() +
    '<div id="biModalRoot"></div></div>';
}
function message(text, error) {
  const el = $('#biMessage');
  if (!el) return;
  el.textContent = text;
  el.className = 'bi-message' + (error ? ' error' : '');
  el.style.display = 'block';
}
function destroyCharts() {
  charts.forEach((chart) => { try { chart.destroy(); } catch (_) {} });
  charts = [];
}
function drawCharts() {
  destroyCharts();
  if (!window.Chart) return;
  const responseCanvas = $('#biResponseChart');
  const statusCanvas = $('#biStatusChart');
  if (responseCanvas) {
    const source = records.filter((r) => r.escalated_at || r.owner_response_at).slice(0, 8).reverse();
    charts.push(new Chart(responseCanvas, {
      type: 'bar',
      data: {
        labels: source.map((r) => r.incident_no),
        datasets: [
          { label: 'Escalation delay', data: source.map((r) => r.escalated_at ? Math.max(0, Math.round((new Date(r.escalated_at) - new Date(r.detected_at)) / 60000)) : 0), backgroundColor: '#4f83b6', borderRadius: 4 },
          { label: 'Owner response', data: source.map((r) => responseMinutes(r) || 0), backgroundColor: '#0d9488', borderRadius: 4 }
        ]
      },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom', labels: { boxWidth: 10, font: { size: 10 } } } }, scales: { x: { ticks: { font: { size: 9 } } }, y: { beginAtZero: true, title: { display: true, text: 'Minutes' } } } }
    }));
  }
  if (statusCanvas) {
    const counts = STATUSES.map((s) => records.filter((r) => r.status === s).length);
    charts.push(new Chart(statusCanvas, {
      type: 'doughnut',
      data: { labels: STATUSES, datasets: [{ data: counts, backgroundColor: ['#d69b3e', '#4f83b6', '#9a8bc2', '#39966d', '#64748b'], borderWidth: 1 }] },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom', labels: { boxWidth: 10, font: { size: 10 } } } } }
    }));
  }
}
function escalationText(record) {
  return [
    'BMS INCIDENT ESCALATION',
    'Incident ID: ' + record.incident_no,
    'Severity: ' + record.severity,
    'BMS Alarm / Issue: ' + record.issue,
    'Equipment: ' + (record.equipment_tag || 'N/A'),
    'Location: ' + (record.location || 'N/A'),
    'Time Identified: ' + fmt(record.detected_at),
    'Escalated to Owner: ' + fmt(record.escalated_at),
    'Owner / Trade: ' + (record.owner_trade || 'TBC'),
    'Owner Response: ' + (record.response || 'Awaiting response'),
    'Initial Troubleshooting: ' + (record.steps || 'Not recorded'),
    'Troubleshooting & Fix: ' + (record.fix || 'Pending'),
    'Root Cause: ' + (record.cause || 'Not confirmed'),
    'Status: ' + record.status
  ].join('\n');
}
async function copyText(record) {
  try {
    const text = escalationText(record);
    if (navigator.clipboard && window.isSecureContext) await navigator.clipboard.writeText(text);
    else {
      const input = document.createElement('textarea');
      input.value = text; input.style.position = 'fixed'; input.style.opacity = '0';
      document.body.appendChild(input); input.select();
      const ok = document.execCommand('copy'); input.remove();
      if (!ok) throw new Error('Clipboard permission was denied.');
    }
    message('Escalation text copied for ' + record.incident_no + '. Paste it into the selected channel and send manually.');
  } catch (error) { message('Unable to copy text: ' + error.message, true); }
}
function openDetails(id) {
  const record = records.find((r) => r.id === id);
  if (!record) return;
  const root = $('#biModalRoot');
  root.innerHTML = '<div class="bi-modal" id="biModal"><section class="bi-dialog" role="dialog" aria-modal="true">' +
    '<header class="bi-dialog-head"><h3>' + esc(record.incident_no) + ' · Incident Details / Update</h3><button class="bi-btn" type="button" data-close>Close</button></header>' +
    '<form id="biEditForm"><div class="bi-dialog-body">' +
      '<label class="bi-field" style="grid-column:1/-1">BMS Alarm / Issue<textarea name="issue" required maxlength="500">' + esc(record.issue) + '</textarea></label>' +
      '<label class="bi-field">Severity<select name="severity">' + SEVERITIES.map((s) => '<option ' + (record.severity === s ? 'selected' : '') + '>' + s + '</option>').join('') + '</select></label>' +
      '<label class="bi-field">Owner / Trade<input name="owner_trade" value="' + esc(record.owner_trade) + '"></label>' +
      '<label class="bi-field">Escalated at<input name="escalated_at" type="datetime-local" value="' + toLocalInput(record.escalated_at) + '"></label>' +
      '<label class="bi-field">Owner response received at<input name="owner_response_at" type="datetime-local" value="' + toLocalInput(record.owner_response_at) + '"></label>' +
      '<label class="bi-field">Owner response<textarea name="response">' + esc(record.response) + '</textarea></label>' +
      '<label class="bi-field">Initial troubleshooting<textarea name="steps">' + esc(record.steps) + '</textarea></label>' +
      '<label class="bi-field">Troubleshooting &amp; Fix<textarea name="fix">' + esc(record.fix) + '</textarea></label>' +
      '<label class="bi-field">Root Cause<textarea name="cause">' + esc(record.cause) + '</textarea></label>' +
      '<label class="bi-field">Resolved at<input name="resolved_at" type="datetime-local" value="' + toLocalInput(record.resolved_at) + '"></label>' +
      '<label class="bi-field">Final Status<select name="status">' + STATUSES.map((s) => '<option ' + (record.status === s ? 'selected' : '') + '>' + s + '</option>').join('') + '</select></label>' +
      '<label class="bi-field" style="grid-column:1/-1">Notes<textarea name="notes">' + esc(record.notes) + '</textarea></label>' +
    '</div><footer class="bi-dialog-foot"><button class="bi-btn" type="button" data-close>Cancel</button><button class="bi-btn" type="button" id="biModalCopy">Copy Escalation</button><button class="bi-btn primary" type="submit" id="biUpdateRecord">Save Changes</button></footer></form></section></div>';
  const modal = $('#biModal');
  modal.addEventListener('click', (event) => { if (event.target === modal || event.target.closest('[data-close]')) root.innerHTML = ''; });
  $('#biModalCopy').onclick = () => copyText(record);
  $('#biEditForm').onsubmit = async (event) => {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget).entries());
    const patch = {
      issue: String(values.issue || '').trim(), severity: values.severity,
      owner_trade: String(values.owner_trade || '').trim(),
      escalated_at: fromLocalInput(values.escalated_at),
      owner_response_at: fromLocalInput(values.owner_response_at),
      response: String(values.response || '').trim(), steps: String(values.steps || '').trim(),
      fix: String(values.fix || '').trim(), cause: String(values.cause || '').trim(),
      resolved_at: fromLocalInput(values.resolved_at), status: values.status,
      notes: String(values.notes || '').trim(), updated_at: new Date().toISOString()
    };
    if (!patch.owner_response_at && patch.response && !record.owner_response_at) patch.owner_response_at = new Date().toISOString();
    if (['Resolved', 'Closed'].includes(patch.status) && !patch.resolved_at) patch.resolved_at = new Date().toISOString();
    if (!['Resolved', 'Closed'].includes(patch.status)) patch.resolved_at = null;
    const button = $('#biUpdateRecord'); button.disabled = true; button.textContent = 'Saving…';
    const result = await db().from('bms_incidents').update(patch).eq('id', record.id);
    if (result.error) { button.disabled = false; button.textContent = 'Save Changes'; message(result.error.message, true); return; }
    root.innerHTML = ''; await refresh(); message('Incident ' + record.incident_no + ' updated.');
  };
}
function toLocalInput(value) {
  if (!value) return '';
  const date = new Date(value);
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 16);
}
function fromLocalInput(value) { return value ? new Date(value).toISOString() : null; }
function updateRows() {
  const rows = filtered(records);
  $('#biRows').innerHTML = rows.length ? rows.map((r) => registerRow(r, false)).join('') : '<tr><td class="bi-empty" colspan="12">No matching incidents.</td></tr>';
  $('#biCount').textContent = 'Showing ' + rows.length + ' of ' + records.length + ' records';
}
function exportCsv() {
  const headings = ['Incident ID', 'BMS Alarm / Issue', 'Severity', 'Time Identified (BMS)', 'Escalated to Owner', 'Owner Name / Trade', 'Owner Response Time (minutes)', 'Troubleshooting & Fix', 'Root Cause', 'Resolved Time', 'Final Status'];
  const rows = filtered(records).map((r) => [r.incident_no, r.issue, r.severity, r.detected_at, r.escalated_at, r.owner_trade, responseMinutes(r), r.fix || r.steps, r.cause, r.resolved_at, r.status]);
  const csv = [headings, ...rows].map((row) => row.map((value) => '"' + String(value == null ? '' : value).replace(/"/g, '""') + '"').join(',')).join('\r\n');
  const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a'); anchor.href = url; anchor.download = 'BMS-Incident-Register-' + new Date().toISOString().slice(0, 10) + '.csv';
  document.body.appendChild(anchor); anchor.click(); anchor.remove(); URL.revokeObjectURL(url);
}
function printReport() {
  const table = $('#biLiveTable');
  if (!table) return;
  const win = window.open('', '_blank');
  if (!win) { message('Please allow pop-ups to print or save the PDF.', true); return; }
  win.document.write('<!doctype html><html><head><title>BMS Incident Register</title><style>body{font:10px Arial,sans-serif;color:#1e293b}h1{font-size:18px}p{font-size:10px;color:#64748b}table{border-collapse:collapse;width:100%;font-size:8px}th{background:#24364b;color:white;text-align:left}td,th{border:1px solid #cbd5e1;padding:5px;vertical-align:top}tr{break-inside:avoid}@page{size:A4 landscape;margin:10mm}</style></head><body><h1>BMS Escalation &amp; Response Report</h1><p>Generated: ' + esc(fmt(new Date())) + '</p>' + table.outerHTML + '<script>window.onload=function(){window.print();};<\/script></body></html>');
  win.document.close();
}
async function refresh() {
  await load();
  const content = $('#content');
  const current = content && content.querySelector('.bi-wrap');
  if (!current) return;
  const holder = document.createElement('div'); holder.innerHTML = pageHtml();
  current.replaceWith(holder.firstElementChild);
  bind(); drawCharts();
}
function bind() {
  $('#biRefresh').onclick = async () => { try { await refresh(); message('Incident records refreshed.'); } catch (e) { message(e.message, true); } };
  $('#biJumpCreate').onclick = () => $('#biCreateCard').scrollIntoView({ behavior: 'smooth', block: 'start' });
  document.querySelectorAll('[data-scroll="biRegister"]').forEach((button) => button.onclick = () => $('#biRegister').scrollIntoView({ behavior: 'smooth', block: 'start' }));
  $('#biSearch').oninput = (event) => { filters.search = event.target.value; updateRows(); };
  $('#biStatus').onchange = (event) => { filters.status = event.target.value; updateRows(); };
  $('#biSeverity').onchange = (event) => { filters.severity = event.target.value; updateRows(); };
  $('#biRows').onclick = (event) => {
    const copy = event.target.closest('[data-copy]');
    if (copy) { const record = records.find((r) => r.id === copy.dataset.copy); if (record) copyText(record); return; }
    const detail = event.target.closest('[data-detail]');
    if (detail) openDetails(detail.dataset.detail);
  };
  $('#biSampleTableWrap').addEventListener('click', (event) => {
    const button = event.target.closest('[data-sample-detail]');
    if (!button) return;
    const sample = samples.find((r) => r.id === button.dataset.sampleDetail);
    if (sample) {
      const modal = $('#biModalRoot');
      modal.innerHTML = '<div class="bi-modal" id="biSampleModal"><section class="bi-dialog" role="dialog" aria-modal="true"><header class="bi-dialog-head"><h3><span class="bi-sample-tag">SAMPLE ONLY</span>' + esc(sample.incident_no) + '</h3><button class="bi-btn" data-close-sample>Close</button></header><div class="bi-dialog-body">' +
        [['Issue', sample.issue], ['Severity', sample.severity], ['Detected', fmt(sample.detected_at)], ['Escalated', fmt(sample.escalated_at)], ['Owner / Trade', sample.owner_trade], ['Owner response', sample.response], ['Troubleshooting', sample.steps], ['Fix', sample.fix], ['Root cause', sample.cause], ['Status', sample.status]].map(([k,v]) => '<div class="bi-detail"><span>' + esc(k) + '</span><strong>' + esc(v || '—') + '</strong></div>').join('') +
        '</div></section></div>';
      $('#biSampleModal').onclick = (e) => { if (e.target.id === 'biSampleModal' || e.target.closest('[data-close-sample]')) modal.innerHTML = ''; };
    }
  });
  $('#biToggleSamples').onclick = () => {
    const wrap = $('#biSampleTableWrap');
    const hidden = wrap.style.display === 'none';
    wrap.style.display = hidden ? '' : 'none';
    $('#biToggleSamples').textContent = hidden ? 'Hide sample data' : 'Show sample data';
  };
  $('#biExport').onclick = exportCsv;
  $('#biPrint').onclick = printReport;
  $('#biForm').onsubmit = async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form).entries());
    const issue = String(values.issue || '').trim();
    const operator = String(values.operator || '').trim();
    if (issue.length < 3 || !operator) { message('Please enter the BMS alarm / issue and operator name.', true); return; }
    const target = SLA[values.severity] || SLA.Medium;
    const status = values.status || 'Open';
    const payload = {
      issue, severity: values.severity, equipment_tag: String(values.equipment_tag || '').trim(),
      location: String(values.location || '').trim(), operator,
      owner_trade: String(values.owner_trade || '').trim(),
      escalation_channel: values.escalation_channel || 'WhatsApp',
      escalated_at: fromLocalInput(values.escalated_at),
      owner_response_at: fromLocalInput(values.owner_response_at),
      response: String(values.response || '').trim(), ack_by: String(values.ack_by || '').trim(),
      tenant_impact: '', steps: String(values.steps || '').trim(), fix: String(values.fix || '').trim(),
      cause: String(values.cause || '').trim(), notes: String(values.notes || '').trim(),
      resolved_at: fromLocalInput(values.resolved_at), status,
      sla_escalation_minutes: target[0], sla_response_minutes: target[1],
      detected_at: new Date().toISOString(), updated_at: new Date().toISOString()
    };
    if (payload.response && !payload.owner_response_at) payload.owner_response_at = new Date().toISOString();
    if (['Resolved', 'Closed'].includes(status) && !payload.resolved_at) payload.resolved_at = new Date().toISOString();
    const button = $('#biSave'); button.disabled = true; button.textContent = 'Saving…';
    const result = await db().from('bms_incidents').insert(payload).select().single();
    if (result.error) { button.disabled = false; button.textContent = 'Save Incident'; message(result.error.message, true); return; }
    form.reset();
    await refresh();
    message('Incident ' + result.data.incident_no + ' saved successfully to Supabase.');
  };
}
async function render() {
  await load();
  return { html: pageHtml(), bind: function () { bind(); drawCharts(); } };
}
window.BMSIncidentModule = { render: render };
})();