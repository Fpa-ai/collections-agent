(function () {
  'use strict';
  var A = window.AgentApp, C = window.AGC, D = window.AGD;
  var bound = false;

  function filtered() {
    var f = A.state.filters;
    var list = A.queue();
    return list.filter(function (c) {
      if (f.status === 'open' && !C.isOpen(c.status)) return false;
      if (f.status === 'ready' && c.status !== 'ready') return false;
      if (f.type !== 'all' && c.type !== f.type) return false;
      if (f.risk !== 'all' && c.risk !== f.risk) return false;
      if (f.q) {
        var q = f.q.toLowerCase();
        var hay = (c.id + ' ' + c.invoice + ' ' + c.vendor + ' ' + c.po + ' ' + c.type).toLowerCase();
        if (hay.indexOf(q) < 0) return false;
      }
      return true;
    });
  }

  function paintQueue() {
    var list = filtered();
    var all = A.queue();
    var f = A.state.filters;
    var active = list.find(function (c) { return c.id === A.state.activeCase; });
    if (!active && list.length) active = list[0];
    A.state.activeCase = active ? active.id : null;

    A.qa('[data-qstatus]').forEach(function (b) { b.classList.toggle('selected', b.getAttribute('data-qstatus') === f.status); });
    var typeEl = A.byId('queueType'), riskEl = A.byId('queueRisk'), searchEl = A.byId('queueSearch');
    if (typeEl && typeEl.value !== f.type) typeEl.value = f.type;
    if (riskEl && riskEl.value !== f.risk) riskEl.value = f.risk;
    if (searchEl && document.activeElement !== searchEl && searchEl.value !== f.q) searchEl.value = f.q;

    A.html('queueList', list.length ? list.map(function (c) {
      return '<button class="queue-item' + (active && active.id === c.id ? ' active' : '') + '" data-case="' + c.id + '">' +
        '<div class="queue-top"><div style="flex:1;min-width:0"><div class="queue-title">' + A.safe(c.title) + '</div>' +
        '<div class="queue-sub">' + A.safe(c.id + ' · ' + c.invoice + ' · ' + c.vendor) + '</div></div>' +
        '<span class="badge ' + C.riskTone(c.risk) + '">' + c.risk + '</span></div>' +
        '<div class="queue-bottom"><span class="queue-amount">' + C.money(c.amount, c.currency) + '</span>' +
        '<span class="queue-spacer"></span>' + A.statusBadge(c.status, c.entry) +
        '<span class="confidence ' + A.confidenceClass(c.confidenceNow) + '"><span class="confidence-bar"><span style="width:' + Math.round(c.confidenceNow) + '%"></span></span>' + Math.round(c.confidenceNow) + '%</span></div></button>';
    }).join('') : '<div class="queue-empty">' + '<i data-lucide="inbox"></i><div style="margin-top:8px">No cases match these filters.</div></div>');
    A.qa('[data-case]').forEach(function (b) {
      A.on(b, 'click', function () {
        A.state.activeCase = b.getAttribute('data-case'); A.save();
        paintQueue(); paintCase();
      });
    });
    A.html('queueFoot', '<span>' + list.length + ' of ' + all.length + ' cases</span>' +
      '<span style="margin-left:auto">' + A.state.filters.status.toUpperCase() + ' · ' + C.scopeLabel(A.state.entityId) + '</span>');
    A.refreshIcons();
    return active;
  }

  function stepState(steps, entry, status) {
    var done = 0;
    if (status === 'ready' || status === 'approved' || status === 'rejected' || status === 'escalated') done = steps.length;
    else if (status === 'running') done = Math.min(entry.stepIndex || 0, steps.length);
    return done;
  }

  function actionButtons(c, status, conf) {
    var h = '';
    if (status === 'running') {
      h += '<button class="btn primary" id="wbRun" disabled>' + A.icon('loader-circle') + ' Agent running…</button>';
      h += '<button class="btn" id="wbEscalate" disabled>' + A.icon('arrow-up-right') + ' Escalate</button>';
    } else if (status === 'ready') {
      h += '<button class="btn primary" id="wbApprove">' + A.icon('check-check') + ' ' + A.safe(D.meta.actionApprove || 'Approve & post') + '</button>';
      h += '<button class="btn" id="wbReject">' + A.icon('x') + ' Reject</button>';
      h += '<button class="btn" id="wbEscalate">' + A.icon('arrow-up-right') + ' Escalate</button>';
      h += '<button class="btn ghost" id="wbRun">' + A.icon('refresh-cw') + ' Re-run</button>';
    } else if (status === 'approved' || status === 'rejected' || status === 'escalated') {
      h += '<button class="btn" id="wbReopen">' + A.icon('rotate-ccw') + ' Reopen case</button>';
    } else {
      h += '<button class="btn primary" id="wbRun">' + A.icon('bot') + ' Run agent</button>';
      h += '<button class="btn" id="wbEscalate">' + A.icon('arrow-up-right') + ' Escalate</button>';
    }
    h += '<span class="spacer"></span><span class="run-meta">' + A.icon('shield-check') + ' Human approval gate</span>';
    return '<div class="case-actions">' + h + '</div>';
  }

  function bindCaseActions(c, status) {
    A.on(A.byId('wbRun'), 'click', function () { A.runCase(c.id); });
    A.on(A.byId('wbApprove'), 'click', function () { confirmDecision(c, 'approve'); });
    A.on(A.byId('wbReject'), 'click', function () { confirmDecision(c, 'reject'); });
    A.on(A.byId('wbEscalate'), 'click', function () { confirmDecision(c, 'escalate'); });
    A.on(A.byId('wbReopen'), 'click', function () { A.reopen(c.id); });
    A.on(A.byId('wbSaveDraft'), 'click', function () { A.saveDraft(c.id); });
    A.on(A.byId('wbCopyDraft'), 'click', function () { var el = A.byId('wbDraft'); A.copy(el ? el.value : C.draft(c)); });
    A.on(A.byId('wbResetDraft'), 'click', function () {
      delete A.state.drafts[c.id]; A.save();
      var el = A.byId('wbDraft'); if (el) el.value = C.draft(c);
      A.toast('Draft reset', 'Restored the agent-generated resolution.', 'info');
    });
    A.on(A.byId('wbEvidence'), 'click', function () { evidenceDrawer(c); });
    if (status === 'ready' || status === 'new') void status;
  }

  function confirmDecision(c, kind) {
    var entry = A.caseState(c.id) || {};
    var conf = entry.confidence || c.confidence;
    var isHigh = c.risk === 'High';
    var titles = { approve: 'Approve and post?', reject: 'Reject this resolution?', escalate: 'Escalate to control owner?' };
    var notes = {
      approve: 'This simulates ' + (D.meta.approvalAction || 'posting invoice') + ' ' + c.invoice + ' ' + (D.meta.approvalWhere || 'to SAP') + ' after human review. No real write-back occurs.',
      reject: 'The case returns to the exception queue with the rejection logged.',
      escalate: 'The case is routed to the finance control owner with the agent evidence attached.'
    };
    A.modal({
      title: titles[kind], sub: c.id + ' · ' + c.vendor,
      body: '<div class="stat-row"><div class="stat-pill"><small>Amount</small><b>' + C.money(c.amount, c.currency) + '</b></div>' +
        '<div class="stat-pill"><small>Confidence</small><b>' + Math.round(conf) + '%</b></div>' +
        '<div class="stat-pill"><small>Risk</small><b>' + c.risk + '</b></div></div>' +
        '<div class="disclaimer mt-14">' + A.icon(isHigh ? 'shield-alert' : 'info') + '<span>' + A.safe(notes[kind]) +
        (kind === 'approve' && isHigh ? ' This is a high-risk case; the approval is logged as a human override of the auto-approval guardrail.' : '') + '</span></div>' +
        (kind === 'approve' ? '<div class="section-label">Agent resolution</div><div class="recommendation"><div class="recommendation-body">' + A.safe(c.recommendation) + '</div></div>' : ''),
      footer: '<button class="btn" id="decisionCancel">Cancel</button>' +
        '<button class="btn ' + (kind === 'approve' ? 'primary' : kind === 'reject' ? 'danger' : '') + '" id="decisionConfirm">' +
        A.icon(kind === 'approve' ? 'check-check' : kind === 'reject' ? 'x' : 'arrow-up-right') + ' ' +
        (kind === 'approve' ? A.safe(D.meta.confirmLabel || 'Confirm & post') : kind === 'reject' ? 'Reject resolution' : 'Escalate') + '</button>'
    });
    A.on(A.byId('decisionCancel'), 'click', A.closeOverlay);
    A.on(A.byId('decisionConfirm'), 'click', function () {
      A.closeOverlay();
      if (kind === 'approve') A.approve(c.id);
      else if (kind === 'reject') A.reject(c.id);
      else A.escalate(c.id);
    });
  }

  function evidenceDrawer(c) {
    var ev = C.evidence(c).map(function (e) {
      return '<div class="evidence-row ' + (e.tone || '') + '"><span class="ev-ico">' + A.icon(e.icon || 'file-text') + '</span>' +
        '<div class="evidence-body"><div class="evidence-label">' + A.safe(e.label) + '</div><div class="evidence-value">' + A.safe(e.value) + '</div></div></div>';
    }).join('');
    var recs = C.records(c).map(function (r) {
      return '<tr><td class="cell-main">' + A.safe(r.doc) + '<div class="cell-sub">' + A.safe(r.ref) + '</div></td>' +
        '<td class="r">' + A.safe(r.amount) + '</td><td><span class="badge ' + (r.tone || 'neutral') + '">' + A.safe(r.status) + '</span></td></tr>';
    }).join('');
    A.drawer({
      title: 'Evidence · ' + c.id, sub: c.vendor + ' · ' + (D.meta.caseRefLabel || 'invoice').toLowerCase() + ' ' + c.invoice,
      body: '<div class="section-label">' + A.safe(D.meta.matchLabel || 'Three-way match') + '</div><div class="evidence-list">' + ev + '</div>' +
        '<div class="section-label">' + A.safe(D.meta.documentsLabel || 'SAP documents') + '</div><div class="table-wrap"><table class="dtable"><thead><tr><th>Document</th><th class="r">Amount</th><th>Status</th></tr></thead><tbody>' + recs + '</tbody></table></div>' +
        '<div class="disclaimer mt-14">' + A.icon('lock') + '<span>Read-only evidence from the simulated SAP ledger. No documents were downloaded.</span></div>',
      footer: '<button class="btn" id="evClose">Close</button>'
    });
    A.on(A.byId('evClose'), 'click', A.closeOverlay);
  }

  function paintCase() {
    var host = A.byId('caseHost');
    var list = filtered();
    var c = list.find(function (x) { return x.id === A.state.activeCase; });
    if (!c) {
      host.innerHTML = '<div class="panel"><div class="empty-state" style="padding:70px 20px">' + A.icon('inbox') +
        '<div style="font-size:14px;color:var(--text-2);font-weight:600;margin-top:6px">No case selected</div>' +
        '<div style="font-size:12px;margin-top:4px">Adjust the queue filters or run the agent sweep to triage new exceptions.</div></div></div>';
      A.refreshIcons(); return;
    }
    var status = c.status, entry = c.entry || {}, conf = c.confidenceNow;
    var steps = C.steps(c), done = stepState(steps, entry, status);
    var pct = steps.length ? Math.round(done / steps.length * 100) : 0;
    var draft = A.state.drafts[c.id] !== undefined ? A.state.drafts[c.id] : (status === 'new' ? '' : C.draft(c));
    var plan = steps.map(function (s, i) {
      var cls = i < done ? 'done' : (status === 'running' && i === done ? 'running' : 'pending');
      var ico = cls === 'done' ? 'check' : cls === 'running' ? 'loader-circle' : 'circle';
      return '<div class="agent-step ' + cls + '"><span class="step-ico">' + A.icon(ico) + '</span>' +
        '<div class="step-body"><div class="step-title">' + A.safe(s.title) + ' <span class="step-tool">' + A.safe(s.tool) + '</span></div>' +
        '<div class="step-detail">' + A.safe(s.detail) + '</div>' +
        (s.result ? '<div class="step-result">' + A.safe(s.result) + '</div>' : '') + '</div></div>';
    }).join('');

    var ev = C.evidence(c).map(function (e) {
      return '<div class="evidence-row ' + (e.tone || '') + '"><span class="ev-ico">' + A.icon(e.icon || 'file-text') + '</span>' +
        '<div class="evidence-body"><div class="evidence-label">' + A.safe(e.label) + '</div><div class="evidence-value">' + A.safe(e.value) + '</div></div></div>';
    }).join('');
    var recs = C.records(c).map(function (r) {
      return '<tr><td class="cell-main">' + A.safe(r.doc) + '<div class="cell-sub">' + A.safe(r.ref) + '</div></td>' +
        '<td class="r">' + A.safe(r.amount) + '</td><td><span class="badge ' + (r.tone || 'neutral') + '">' + A.safe(r.status) + '</span></td></tr>';
    }).join('');
    var activity = C.activity(c, entry).map(function (a) {
      return '<div class="activity-row"><span class="activity-dot ' + (a.tone || '') + '"></span><div class="activity-body">' +
        '<div class="activity-text">' + A.safe(a.text) + '</div><div class="activity-time">' + A.safe(a.time) + '</div></div></div>';
    }).join('');

    host.innerHTML = '<div class="panel">' +
      '<div class="case-head" style="padding:16px">' +
      '<div class="case-head-main"><div class="case-id">' + A.safe(c.id + ' · ' + C.entity(c.entity).name + ' · ' + c.po) + '</div>' +
      '<div class="case-title">' + A.safe(c.title) + '</div><div class="case-sub">' + A.safe(c.vendor + ' (' + c.vendorId + ') · invoice ' + c.invoice + ' · due ' + C.dateShort(c.dueDate)) + '</div>' +
      '<div class="case-badges"><span class="badge ' + C.riskTone(c.risk) + '">' + c.risk + ' risk</span>' + A.statusBadge(status, entry) +
      '<span class="confidence ' + A.confidenceClass(conf) + '"><span class="confidence-bar"><span style="width:' + Math.round(conf) + '%"></span></span>' + Math.round(conf) + '% confidence</span>' +
      '<span class="badge neutral">' + A.safe(c.type) + '</span><span class="badge neutral">Owner · ' + A.safe(c.owner) + '</span></div></div>' +
      '<div class="case-amount"><small>' + A.safe(D.meta.amountLabel || 'Invoice amount') + '</small><b>' + C.money(c.amount, c.currency) + '</b>' +
      '<div style="font-size:10.5px;color:var(--muted);margin-top:3px">' + C.money0(C.usd(c)) + ' USD equivalent</div></div></div>' +

      '<div class="case-section"><div class="case-section-head"><div><div class="case-section-title">Exception summary</div>' +
      '<div class="case-section-sub">' + A.safe(c.rootCause) + '</div></div><div class="case-section-tools">' +
      '<button class="btn sm" id="wbEvidence">' + A.icon('scan-search') + ' Evidence</button></div></div>' +
      '<div class="recommendation"><div class="recommendation-head">' + A.icon('sparkles') + '<span class="recommendation-title">Agent recommendation</span>' +
      '<span class="badge cyan" style="margin-left:auto">' + A.safe(c.action) + '</span></div>' +
      '<div class="recommendation-body">' + (status === 'new' ? '<span style="color:var(--muted)">No agent run yet. Run the agent to generate a resolution from the SAP evidence.</span>' : A.safe(c.recommendation)) +
      '<div class="mt-14" style="font-size:11.2px;color:var(--muted)">' + A.safe(c.summary) + '</div></div></div>' +
      '<div class="stat-row mt-14">' +
      '<div class="stat-pill"><small>' + A.safe(D.meta.dateLabel || 'Invoice date') + '</small><b>' + C.dateShort(c.invoiceDate) + '</b></div>' +
      '<div class="stat-pill"><small>Age</small><b>' + c.ageDays + ' days</b></div>' +
      '<div class="stat-pill"><small>' + A.safe(D.meta.docRefLabel || 'PO') + '</small><b>' + A.safe(c.po) + '</b></div>' +
      '<div class="stat-pill"><small>' + A.safe(c.extraLabel || 'Payment terms') + '</small><b>' + (c.extraValue || ('Net ' + Math.max(0, Math.round((new Date(c.dueDate) - new Date(c.invoiceDate)) / 86400000)))) + '</b></div></div>' +
      '<div class="mt-14" style="display:flex;flex-wrap:wrap;gap:6px">' + C.findings(c).map(function (f) { return '<span class="badge neutral">' + A.safe(f) + '</span>'; }).join('') + '</div></div>' +

      '<div class="case-section"><div class="case-section-head"><div><div class="case-section-title">Agent plan</div>' +
      '<div class="case-section-sub">' + steps.length + ' tool steps · simulated SAP reads</div></div>' +
      '<div class="case-section-tools">' + A.statusBadge(status, entry) + '<span class="run-meta">' + done + '/' + steps.length + '</span></div></div>' +
      '<div class="agent-progress"><span style="width:' + pct + '%"></span></div>' +
      '<div class="agent-progress-label"><span>' + (status === 'running' ? 'Executing step ' + Math.min(done + 1, steps.length) + '…' : status === 'new' ? 'Waiting to run' : 'Run complete') + '</span><span>' + pct + '%</span></div>' +
      '<div class="agent-steps mt-14">' + plan + '</div></div>' +

      '<div class="case-section"><div class="case-section-head"><div><div class="case-section-title">' + A.safe(D.meta.recordTitle) + '</div>' +
      '<div class="case-section-sub">' + A.safe(D.meta.recordSub) + '</div></div></div>' +
      '<div class="evidence-list" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:7px">' + ev + '</div>' +
      '<div class="table-wrap mt-14"><table class="dtable"><thead><tr><th>Document</th><th class="r">Value</th><th>Status</th></tr></thead><tbody>' + recs + '</tbody></table></div></div>' +

      '<div class="case-section"><div class="case-section-head"><div><div class="case-section-title">' + A.safe(D.meta.draftTitle) + '</div>' +
      '<div class="case-section-sub">' + A.safe(D.meta.draftHint) + '</div></div></div>' +
      '<textarea class="draft-area" id="wbDraft" placeholder="Run the agent to generate a proposed resolution…" aria-label="Proposed resolution draft">' + A.safe(draft) + '</textarea>' +
      '<div class="draft-actions"><button class="btn sm" id="wbSaveDraft">' + A.icon('save') + ' Save draft</button>' +
      '<button class="btn sm" id="wbCopyDraft">' + A.icon('copy') + ' Copy</button>' +
      '<button class="btn sm ghost" id="wbResetDraft">' + A.icon('rotate-ccw') + ' Reset</button>' +
      '<span class="draft-note">Edits stay in this browser only.</span></div></div>' +

      '<div class="case-section"><div class="case-section-head"><div><div class="case-section-title">Case activity</div>' +
      '<div class="case-section-sub">Audit trail · deterministic sample</div></div><div class="case-section-tools"><span class="badge neutral">' + A.safe(c.id) + '</span></div></div>' +
      '<div class="activity-list">' + activity + '</div></div>' +

      '<div class="case-section" style="background:var(--panel-2)">' + actionButtons(c, status, conf) + '</div></div>';

    A.refreshIcons();
    bindCaseActions(c, status);
  }

  A.section('workbench', function () {
    if (!bound) {
      bound = true;
      var typeSel = A.byId('queueType');
      if (typeSel) {
        typeSel.innerHTML = '<option value="all">All types</option>' + C.typeStats('all', A.state.cases).map(function (t) {
          return '<option value="' + A.safe(t.type) + '">' + A.safe(t.type) + '</option>';
        }).join('');
      }
      A.qa('[data-qstatus]').forEach(function (b) {
        A.on(b, 'click', function () { A.state.filters.status = b.getAttribute('data-qstatus'); A.save(); paintQueue(); paintCase(); });
      });
      A.on(A.byId('queueType'), 'change', function () { A.state.filters.type = this.value; A.save(); paintQueue(); paintCase(); });
      A.on(A.byId('queueRisk'), 'change', function () { A.state.filters.risk = this.value; A.save(); paintQueue(); paintCase(); });
      A.on(A.byId('queueSearch'), 'input', function () { A.state.filters.q = this.value; A.save(); paintQueue(); paintCase(); });
      A.on(A.byId('wbSweep'), 'click', A.runBatch);
      A.on(A.byId('wbRefresh'), 'click', function () {
        A.toast('Queue refreshed', C.scopeLabel(A.state.entityId) + ' · ' + A.queue().filter(function (c) { return C.isOpen(c.status); }).length + ' open cases.', 'info');
        paintQueue(); paintCase();
      });
    }
    A.state.filters.status = A.state.filters.status || 'open';
    paintQueue();
    paintCase();
  });
})();
