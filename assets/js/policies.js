(function () {
  'use strict';
  var A = window.AgentApp, C = window.AGC, D = window.AGD;
  var bound = false;

  function policyCard(icon, tone, title, text, value) {
    return '<div class="policy-card"><span class="policy-ico ' + tone + '">' + A.icon(icon) + '</span>' +
      '<div style="flex:1;min-width:0"><b>' + A.safe(title) + '</b><p>' + A.safe(text) + '</p></div>' +
      '<span class="policy-value">' + A.safe(value) + '</span></div>';
  }

  function settingsHtml() {
    var s = A.state.settings;
    return '<div class="setting-row"><div class="setting-body"><div class="setting-title">Auto-approve within guardrails</div>' +
      '<div class="setting-sub">Let the agent approve resolutions without a human click when confidence, value and risk all pass. High-risk cases remain blocked.</div></div>' +
      '<label class="switch" title="Toggle auto-approve"><input type="checkbox" id="polAuto"' + (s.autoApprove ? ' checked' : '') + ' aria-label="Auto-approve within guardrails"><span></span></label></div>' +
      '<div class="setting-row"><div class="setting-body"><div class="setting-title">Strict high-risk control</div>' +
      '<div class="setting-sub">Hard stop for duplicate invoices, bank changes, no-PO invoices and compliance blocks. Recommended and enforced by policy.</div></div>' +
      '<label class="switch" title="Toggle strict high-risk control"><input type="checkbox" id="polStrict"' + (s.strictHighRisk ? ' checked' : '') + ' aria-label="Strict high-risk control"><span></span></label></div>' +
      '<div class="setting-row"><div class="setting-body"><div class="setting-title">Confidence floor</div>' +
      '<div class="setting-sub">Minimum agent confidence for auto-approval. Cases below the floor always stop for a human decision.</div></div>' +
      '<input class="threshold-input" id="polThreshold" type="number" min="60" max="100" step="1" value="' + Number(s.autoThreshold) + '" aria-label="Confidence floor">' +
      '<span class="policy-value" style="align-self:center">%</span></div>' +
      '<div class="setting-row"><div class="setting-body"><div class="setting-title">Value ceiling</div>' +
      '<div class="setting-sub">Hard-coded maximum invoice value for auto-posting. Above this amount the agent always routes to a human.</div></div>' +
      '<span class="policy-value">' + C.money0(D.policy.maxAutoValue) + '</span></div>';
  }

  function summaryHtml() {
    var s = A.state.settings;
    var k = C.kpis(A.state.entityId, A.state.cases);
    var eligible = C.autoApproveCount(A.state.entityId, A.state.cases, s);
    var blocked = k.open - eligible;
    return '<div class="agent-banner" style="background:var(--panel-2)"><span class="agent-orb" style="background:linear-gradient(150deg,var(--amber),var(--red))">' + A.icon('shield-check') + '</span>' +
      '<div class="agent-banner-main"><div class="agent-banner-title">' + (s.autoApprove ? 'Bounded autonomy is ON' : 'Human approval required for every case') + '</div>' +
      '<div class="agent-banner-sub">' + (s.autoApprove ? 'Auto-approve only when confidence ≥ ' + s.autoThreshold + '%, value ≤ ' + C.money0(D.policy.maxAutoValue) + (s.strictHighRisk ? ' and risk is not High.' : '; strict high-risk control is OFF.') : 'The agent can run and draft, but no case is approved without an explicit human decision.') + '</div></div>' +
      '<div class="agent-banner-stats"><div class="agent-banner-stat"><small>Eligible</small><b>' + eligible + '</b></div>' +
      '<div class="agent-banner-stat"><small>Blocked</small><b>' + blocked + '</b></div></div></div>' +
      '<div class="stat-row mt-14"><div class="stat-pill"><small>Open cases</small><b>' + k.open + '</b></div>' +
      '<div class="stat-pill"><small>High risk</small><b>' + k.highRisk + '</b></div>' +
      '<div class="stat-pill"><small>Ready</small><b>' + k.ready + '</b></div></div>' +
      '<div class="disclaimer mt-14">' + A.icon(s.strictHighRisk ? 'lock' : 'unlock') + '<span>' +
      (s.strictHighRisk ? 'High-risk categories cannot auto-approve. This control is the strongest brake on autonomy.' : 'Strict high-risk control is disabled — high-risk cases could auto-approve if confidence and value pass. This is not recommended.') + '</span></div>';
  }

  function rulesHtml() {
    return policyCard('gauge', 'amber', 'Confidence floor', 'Minimum confidence before autonomy can post. Below floor, human evidence review is mandatory.', A.state.settings.autoThreshold + '%') +
      policyCard('banknote', 'green', 'Value ceiling', 'Invoices above this USD equivalent always route to the controller queue.', C.money0(D.policy.maxAutoValue)) +
      policyCard('shield-alert', 'red', 'High-risk hard stop', 'Duplicate, bank-change, no-PO and compliance categories never auto-approve.', A.state.settings.strictHighRisk ? 'Enforced' : 'Off') +
      policyCard('users', 'cyan', 'Dual approval', 'Invoices at or above this value need two independent finance approvers.', C.money0(D.policy.dualApprovalValue)) +
      policyCard('scan-search', 'amber', 'Duplicate window', 'The agent scans this many days of invoice history before proposing a duplicate decision.', D.policy.duplicateWindowDays + ' days') +
      policyCard('percent', 'green', 'Match tolerance', 'Automatic match tolerance for price and currency variance on non-high-risk invoices.', D.policy.tolerancePct + '%');
  }

  function simHtml(showList) {
    var s = A.state.settings;
    var open = A.queue().filter(function (c) { return C.isOpen(c.status); });
    var eligible = open.filter(function (c) { return C.eligible(c, s); });
    var highBlocked = open.filter(function (c) { return s.strictHighRisk && c.risk === 'High'; });
    var valueBlocked = open.filter(function (c) { return C.usd(c) > D.policy.maxAutoValue; });
    var confBlocked = open.filter(function (c) { return c.confidenceNow < Number(s.autoThreshold); });
    var h = '<div class="stat-row"><div class="stat-pill"><small>Open cases</small><b>' + open.length + '</b></div>' +
      '<div class="stat-pill"><small>Auto-eligible</small><b>' + eligible.length + '</b></div>' +
      '<div class="stat-pill"><small>High-risk blocked</small><b>' + highBlocked.length + '</b></div></div>' +
      '<div class="mt-14" id="polSimResult">';
    if (!showList) {
      h += '<div class="disclaimer">' + A.icon('play') + '<span>Run the simulator to evaluate every open case against the current policy.</span></div>';
    } else {
      h += '<div class="section-label">Eligible cases</div>';
      h += eligible.length ? eligible.map(function (c) {
        return '<div class="priority-row"><div style="flex:1;min-width:0"><div class="priority-title">' + A.safe(c.id + ' · ' + c.vendor) + '</div>' +
          '<div class="priority-sub">' + A.safe(c.type) + ' · ' + Math.round(c.confidenceNow) + '% confidence</div></div>' +
          '<div class="priority-amount">' + C.money(c.amount, c.currency) + '</div></div>';
      }).join('') : '<div class="empty-state" style="padding:22px">' + A.icon('shield-check') + '<div>No open cases pass all guardrails.</div></div>';
      h += '<div class="section-label">Why cases are blocked</div>';
      var reasons = [];
      if (highBlocked.length) reasons.push(highBlocked.length + ' high-risk case' + (highBlocked.length === 1 ? '' : 's') + ' blocked by the hard stop');
      if (valueBlocked.length) reasons.push(valueBlocked.length + ' above the ' + C.money0(D.policy.maxAutoValue) + ' value ceiling');
      if (confBlocked.length) reasons.push(confBlocked.length + ' below the ' + s.autoThreshold + '% confidence floor');
      h += '<div class="disclaimer">' + A.icon('info') + '<span>' + (reasons.length ? reasons.join(' · ') + '.' : 'No additional blocks under the current policy.') + '</span></div>';
    }
    h += '</div>';
    return h;
  }

  A.section('policies', function () {
    function render(showList) {
      A.html('polSettings', settingsHtml());
      A.html('polSummary', summaryHtml());
      A.html('polRules', rulesHtml());
      A.html('polSim', simHtml(showList));
      A.refreshIcons();

      A.on(A.byId('polAuto'), 'change', function () {
        A.state.settings.autoApprove = this.checked; A.save();
        render(showList);
        A.toast(this.checked ? 'Bounded autonomy enabled' : 'Bounded autonomy disabled',
          this.checked ? 'Eligible cases may auto-post inside the guardrails.' : 'Every resolution now requires a human decision.', this.checked ? 'warn' : 'info');
      });
      A.on(A.byId('polStrict'), 'change', function () {
        A.state.settings.strictHighRisk = this.checked; A.save();
        render(showList);
        A.toast(this.checked ? 'High-risk hard stop enabled' : 'High-risk hard stop disabled',
          this.checked ? 'Duplicate, bank-change and compliance cases cannot auto-approve.' : 'High-risk cases may auto-post if confidence and value pass.', this.checked ? 'success' : 'warn');
      });
      A.on(A.byId('polThreshold'), 'change', function () {
        var v = C.clamp(Math.round(Number(this.value) || 95), 60, 100);
        A.state.settings.autoThreshold = v; A.save();
        render(showList);
        A.toast('Confidence floor updated', 'Auto-post now requires at least ' + v + '% confidence.', 'success');
      });
    }
    if (!bound) {
      bound = true;
      A.on(A.byId('polSimulate'), 'click', function () { render(true); A.toast('Simulation complete', 'Policy evaluated against the open queue.', 'success'); });
      A.on(A.byId('polPrint'), 'click', A.print);
    }
    render(false);
  });
})();
