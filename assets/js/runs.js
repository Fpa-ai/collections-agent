(function () {
  'use strict';
  var A = window.AgentApp, C = window.AGC;
  var bound = false;

  function scopedRuns() {
    return A.state.runs.filter(function (r) {
      return A.state.entityId === 'all' || r.entity === A.state.entityId;
    });
  }
  function outcomeTone(outcome) {
    if (!outcome) return 'cyan';
    if (/approved/i.test(outcome)) return 'green';
    if (/reject/i.test(outcome)) return 'red';
    if (/escalat/i.test(outcome)) return 'red';
    if (/review|required/i.test(outcome)) return 'amber';
    if (/running/i.test(outcome)) return 'cyan';
    return 'cyan';
  }
  function timeOf(ts) {
    if (!ts) return '—';
    var d = new Date(ts);
    return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  }

  function runDrawer(r) {
    var steps = (r.steps || []).map(function (s) {
      return '<div class="run-step"><span class="step-ico ' + (s.status === 'done' ? 'done' : '') + '">' + A.icon(s.status === 'done' ? 'check' : 'circle') + '</span>' +
        '<div class="step-body"><div class="step-title">' + A.safe(s.title) + ' <span class="step-tool">' + A.safe(s.tool) + '</span></div>' +
        '<div class="step-detail">' + A.safe(s.detail) + '</div>' +
        (s.result ? '<div class="step-result">' + A.safe(s.result) + '</div>' : '') + '</div></div>';
    }).join('');
    A.drawer({
      title: r.id, sub: r.title + ' · ' + r.caseId,
      body: '<div class="stat-row"><div class="stat-pill"><small>Amount</small><b>' + C.money(r.amount) + '</b></div>' +
        '<div class="stat-pill"><small>Confidence</small><b>' + Math.round(r.confidence) + '%</b></div>' +
        '<div class="stat-pill"><small>Duration</small><b>' + (r.duration || 0) + 's</b></div></div>' +
        '<div class="section-label">Outcome</div><div class="case-badges"><span class="run-outcome ' + outcomeTone(r.outcome) + '">' + A.safe(r.outcome || r.status) + '</span>' +
        '<span class="badge neutral">' + A.safe(r.type) + '</span><span class="badge neutral">' + A.safe(C.entity(r.entity).name) + '</span></div>' +
        '<div class="section-label">Tool plan</div><div class="run-steps">' + steps + '</div>' +
        '<div class="disclaimer mt-14">' + A.icon('info') + '<span>Simulated run. No SAP transaction was executed and no external model was called.</span></div>',
      footer: '<button class="btn" id="runClose">Close</button><button class="btn primary" id="runOpenCase">' + A.icon('bot') + ' Open case</button>'
    });
    A.on(A.byId('runClose'), 'click', A.closeOverlay);
    A.on(A.byId('runOpenCase'), 'click', function () {
      A.closeOverlay();
      if (C.caseById(r.caseId)) A.selectCase(r.caseId);
      else A.toast('Case unavailable', 'This case is outside the current data set.', 'warn');
    });
  }

  function paintTable() {
    var filter = A.state.runFilter || 'all';
    A.qa('[data-runfilter]').forEach(function (b) { b.classList.toggle('selected', b.getAttribute('data-runfilter') === filter); });
    var runs = scopedRuns().filter(function (r) { return filter === 'all' || r.status === filter; });
    var tbody = A.q('#runsTable tbody');
    if (!tbody) return;
    if (!runs.length) {
      tbody.innerHTML = '<tr><td colspan="7"><div class="empty-state" style="padding:46px 20px">' + A.icon('activity') +
        '<div>No agent runs in this scope yet. Open the workbench and run the agent on a case.</div></div></td></tr>';
      A.refreshIcons(); return;
    }
    tbody.innerHTML = runs.map(function (r) {
      return '<tr class="clickable" data-run="' + A.safe(r.id) + '"><td class="cell-main">' + A.safe(r.id) + '<div class="cell-sub">' + timeOf(r.at) + '</div></td>' +
        '<td><div class="cell-main">' + A.safe(r.caseId) + '</div><div class="cell-sub">' + A.safe(r.title) + '</div></td>' +
        '<td class="r">' + C.money(r.amount) + '</td>' +
        '<td class="r"><span class="confidence ' + A.confidenceClass(r.confidence) + '"><span class="confidence-bar"><span style="width:' + Math.round(r.confidence) + '%"></span></span>' + Math.round(r.confidence) + '%</span></td>' +
        '<td class="r">' + (r.duration || 0) + 's</td>' +
        '<td><span class="run-outcome ' + outcomeTone(r.outcome) + '">' + A.safe(r.outcome || r.status) + '</span></td>' +
        '<td class="r">' + A.icon('chevron-right') + '</td></tr>';
    }).join('');
    A.refreshIcons();
    A.qa('[data-run]').forEach(function (tr) {
      A.on(tr, 'click', function () {
        var r = A.state.runs.find(function (x) { return x.id === tr.getAttribute('data-run'); });
        if (r) runDrawer(r);
      });
    });
  }

  A.section('runs', function () {
    var runs = scopedRuns();
    var completed = runs.filter(function (r) { return r.status === 'Completed'; });
    var auto = runs.filter(function (r) { return /auto-approved/i.test(r.outcome || ''); });
    var avgConf = runs.length ? runs.reduce(function (s, r) { return s + (r.confidence || 0); }, 0) / runs.length : 0;
    var avgDur = completed.length ? completed.reduce(function (s, r) { return s + (r.duration || 0); }, 0) / completed.length : 0;
    A.kpiGrid('runsKpi', [
      A.kpiCard({ label: 'Agent runs', value: String(runs.length), icon: 'activity', meta: completed.length + ' completed · ' + (runs.length - completed.length) + ' active' }),
      A.kpiCard({ label: 'Auto-approved', value: String(auto.length), icon: 'zap', accent: 'var(--green)', dim: 'var(--green-dim)', meta: 'Within confidence and value guardrails' }),
      A.kpiCard({ label: 'Avg confidence', value: Math.round(avgConf) + '%', icon: 'gauge', accent: 'var(--violet)', dim: 'var(--violet-dim)', meta: 'Across all logged runs' }),
      A.kpiCard({ label: 'Avg duration', value: (avgDur ? avgDur.toFixed(1) : '0.0') + 's', icon: 'timer', accent: 'var(--amber)', dim: 'var(--amber-dim)', meta: 'Simulated tool-cycle time' })
    ]);

    if (!bound) {
      bound = true;
      A.qa('[data-runfilter]').forEach(function (b) {
        A.on(b, 'click', function () { A.state.runFilter = b.getAttribute('data-runfilter'); paintTable(); });
      });
      A.on(A.byId('runsCsv'), 'click', function () {
        A.csv('ap-agent-runs.csv', ['Run', 'Case', 'Title', 'Entity', 'Amount', 'Confidence', 'Duration', 'Status', 'Outcome', 'Started'],
          scopedRuns().map(function (r) {
            return [r.id, r.caseId, r.title, r.entity, r.amount, Math.round(r.confidence), r.duration, r.status, r.outcome, new Date(r.at).toISOString()];
          }));
      });
      A.on(A.byId('runsPrint'), 'click', A.print);
    }
    paintTable();
  });
})();
