(function () {
  'use strict';
  var A = window.AgentApp, D = window.AGD, C = window.AGC, X = window.AGCharts;

  A.section('overview', function () {
    var k = C.kpis(A.state.entityId, A.state.cases);
    var queue = A.queue();
    var open = queue.filter(function (c) { return C.isOpen(c.status); });
    var types = C.typeStats(A.state.entityId, A.state.cases).filter(function (t) { return t.open > 0; });

    A.html('ovBanner', '<span class="agent-orb">' + A.icon('bot') + '</span>' +
      '<div class="agent-banner-main"><div class="agent-banner-title">The agent has triaged ' + k.touched + ' of ' + k.total + ' overdue invoices this period</div>' +
      '<div class="agent-banner-sub">Autonomy is bounded by confidence, value and high-risk guardrails. Every outreach stops at a human approval gate before customer contact.</div></div>' +
      '<div class="agent-banner-stats">' +
      '<div class="agent-banner-stat"><small>Open</small><b>' + k.open + '</b></div>' +
      '<div class="agent-banner-stat"><small>Ready</small><b>' + k.ready + '</b></div>' +
      '<div class="agent-banner-stat"><small>High risk</small><b>' + k.highRisk + '</b></div>' +
      '<div class="agent-banner-stat"><small>Auto-eligible</small><b>' + k.eligible + '</b></div></div>');

    A.kpiGrid('ovKpi', [
      A.kpiCard({ label: 'Overdue invoices', value: String(k.open), icon: 'inbox', meta: '<span class="delta up">' + k.ready + ' ready</span> to send · ' + k.total + ' in scope' }),
      A.kpiCard({ label: 'Overdue AR', value: C.money(k.openValue, 'USD', true), icon: 'shield-alert', accent: 'var(--amber)', dim: 'var(--amber-dim)', meta: 'High-risk AR: <b>' + C.money0(k.highRiskValue) + '</b>' }),
      A.kpiCard({ label: 'Ready to send', value: String(k.ready), icon: 'clipboard-check', accent: 'var(--green)', dim: 'var(--green-dim)', meta: 'Outreach drafts awaiting human approval' }),
      A.kpiCard({ label: 'High-risk accounts', value: String(k.highRisk), icon: 'octagon-alert', accent: 'var(--red)', dim: 'var(--red-dim)', meta: 'Never auto-sent under strict policy' }),
      A.kpiCard({ label: 'Avg confidence', value: Math.round(k.avgConfidence) + '%', icon: 'gauge', accent: 'var(--violet)', dim: 'var(--violet-dim)', meta: 'Across ' + k.open + ' overdue invoices · floor 95% for auto-send' })
    ]);

    var labels = D.trend.map(function (t) { return t.label; });
    var openSeries = D.trend.map(function (t) { return t.open; });
    openSeries[openSeries.length - 1] = k.open;
    var resolvedSeries = D.trend.map(function (t) { return t.resolved; });
    resolvedSeries[resolvedSeries.length - 1] = Math.max(0, k.touched);
    X.line('ovTrend', {
      labels: labels,
      datasets: [
        { label: 'Overdue invoices', data: openSeries, color: X.theme().cyan, fill: true },
        { label: 'Outreach sent', data: resolvedSeries, color: X.theme().green, fill: false, dash: [5, 4] }
      ],
      yTick: function (v) { return v; }
    });
    A.html('ovTrendFoot', '<span>' + A.icon('activity') + ' Latest week reflects the live queue (' + k.open + ' overdue).</span>' +
      '<span style="margin-left:auto" class="num">W40–W45 · 2026</span>');
    A.refreshIcons();

    var mixLabels = types.slice(0, 7).map(function (t) { return t.type; });
    var mixData = types.slice(0, 7).map(function (t) { return t.open; });
    if (mixData.length) {
      X.doughnut('ovMix', { labels: mixLabels, data: mixData, legendPosition: 'right', cutout: '64%' });
    } else {
      X.destroy('ovMix');
    }
    A.html('ovMixFoot', types.length ? '<span>' + types.length + ' root causes across ' + k.open + ' overdue invoices.</span>' +
      '<span style="margin-left:auto" class="num">' + C.money0(k.openValue) + ' overdue</span>' :
      '<span>No overdue invoices in this scope.</span>');

    var priority = open.slice().sort(function (a, b) {
      var sa = (a.risk === 'High' ? 3 : a.risk === 'Medium' ? 2 : 1) * C.usd(a);
      var sb = (b.risk === 'High' ? 3 : b.risk === 'Medium' ? 2 : 1) * C.usd(b);
      return sb - sa;
    }).slice(0, 6);
    A.html('ovPriority', priority.length ? priority.map(function (c) {
      return '<div class="priority-row" data-priority="' + c.id + '"><div style="min-width:0;flex:1"><div class="priority-title">' + A.safe(c.title) + '</div>' +
        '<div class="priority-sub">' + A.safe(c.id + ' · ' + c.vendor + ' · ' + c.type) + ' ' + A.statusBadge(c.status, c.entry) + '</div></div>' +
        '<div class="priority-amount">' + C.money(c.amount, c.currency) + '</div></div>';
    }).join('') : '<div class="empty-state">' + A.icon('shield-check') + '<div>No overdue invoices in this scope.</div></div>');
    A.refreshIcons();
    A.qa('[data-priority]').forEach(function (row) {
      A.on(row, 'click', function () { A.selectCase(row.getAttribute('data-priority')); });
    });
    A.html('ovWorkbench', A.icon('arrow-right') + ' Workbench'); A.refreshIcons();

    A.insightList('ovInsights', C.insights(A.state.entityId, A.state.cases));

    var maxType = Math.max.apply(null, types.map(function (t) { return t.open; }).concat([1]));
    X.bar('ovTypes', {
      labels: types.map(function (t) { return t.type.replace(' invoice', '').replace(' variance', ' var.'); }),
      datasets: [{ label: 'Overdue', data: types.map(function (t) { return t.open; }), color: X.theme().violet }],
      yTick: function (v) { return v; }
    });
    void maxType;

    var ents = C.entityStats(A.state.cases);
    A.html(A.q('#ovEntityTable tbody'), ents.map(function (e) {
      var status = e.high ? 'High hold' : e.ready ? 'Review ready' : e.open ? 'Agent pending' : 'Clear';
      var tone = e.high ? 'red' : e.ready ? 'green' : e.open ? 'cyan' : 'neutral';
      return '<tr class="clickable" data-entity-row="' + e.id + '"><td class="cell-main">' + A.safe(e.name) + '</td>' +
        '<td class="r">' + e.open + '</td><td class="r">' + C.money0(e.value) + '</td><td class="r">' + e.high + '</td>' +
        '<td class="r">' + e.eligible + '</td><td><span class="badge ' + tone + '">' + status + '</span></td></tr>';
    }).join(''));
    A.qa('[data-entity-row]').forEach(function (tr) {
      A.on(tr, 'click', function () {
        A.state.entityId = tr.getAttribute('data-entity-row'); A.state.activeCase = null; A.save();
        A.renderTopbar(); A.renderSidebar(); A.go('overview', true);
        A.toast('Scope changed', C.scopeLabel(A.state.entityId) + ' · queue recalculated.', 'info');
      });
    });

    A.on(A.byId('ovWorkbench'), 'click', function () { A.go('workbench'); });
    A.on(A.byId('ovSweep'), 'click', A.runBatch);
    A.on(A.byId('ovCsv'), 'click', function () {
      A.csv('collections-exceptions-' + A.state.entityId + '.csv',
        ['Case', 'Invoice', 'Customer', 'Company code', 'Type', 'Risk', 'Amount', 'Currency', 'USD', 'Confidence', 'Status', 'Collection ref'],
        queue.map(function (c) {
          return [c.id, c.invoice, c.vendor, c.entity, c.type, c.risk, c.amount, c.currency, C.usd(c), Math.round(c.confidenceNow), A.statusLabel(c.status, c.entry), c.po];
        }));
    });
    A.on(A.byId('ovPrint'), 'click', A.print);
    A.on(A.byId('ovEntityCsv'), 'click', function () {
      A.csv('collections-entity-coverage.csv', ['Company code', 'Open', 'Value USD', 'High risk', 'Auto-eligible', 'Ready'],
        C.entityStats(A.state.cases).map(function (e) { return [e.name, e.open, Math.round(e.value), e.high, e.eligible, e.ready]; }));
    });
  });
})();
