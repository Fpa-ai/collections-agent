window.AGC = (function () {
  'use strict';
  var D = window.AGD;
  var C = {};
  var OPEN = ['new', 'running', 'ready'];
  var RANK = { new: 0, running: 1, ready: 2, escalated: 3, approved: 4, rejected: 5 };

  C.clamp = function (n, lo, hi) { return Math.max(lo, Math.min(hi, Number(n) || 0)); };
  C.num = function (n, d) { return Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }); };
  C.money = function (n, currency, compact) {
    var cur = currency || 'USD';
    try {
      return new Intl.NumberFormat('en-US', {
        style: 'currency', currency: cur, notation: compact ? 'compact' : 'standard',
        maximumFractionDigits: compact ? 1 : 2, minimumFractionDigits: compact ? 0 : 2
      }).format(Number(n) || 0);
    } catch (e) { return '$' + C.num(n, 0); }
  };
  C.money0 = function (n, currency) {
    try { return new Intl.NumberFormat('en-US', { style: 'currency', currency: currency || 'USD', maximumFractionDigits: 0 }).format(Number(n) || 0); }
    catch (e) { return '$' + C.num(n, 0); }
  };
  C.pct = function (n, d) { return Number(n || 0).toFixed(d === undefined ? 1 : d) + '%'; };
  C.dateShort = function (iso) {
    var d = new Date(iso + 'T00:00:00');
    if (isNaN(d.getTime())) return iso || '—';
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };
  C.usd = function (c) { return Number(c.amountUsd || c.amount) || 0; };
  C.entity = function (id) { return D.entities.find(function (e) { return e.id === id; }) || D.entities[0]; };
  C.scopeLabel = function (id) { return C.entity(id).name; };
  C.caseById = function (id) { return D.cases.find(function (c) { return c.id === id; }); };
  C.riskRank = function (risk) { return risk === 'High' ? 0 : risk === 'Medium' ? 1 : 2; };
  C.riskTone = function (risk) { return risk === 'High' ? 'red' : risk === 'Medium' ? 'amber' : 'green'; };
  C.isOpen = function (status) { return OPEN.indexOf(status) >= 0; };

  C.queue = function (entityId, caseState) {
    return D.cases.filter(function (c) { return entityId === 'all' || c.entity === entityId; })
      .map(function (c) {
        var s = (caseState && caseState[c.id]) || null;
        return Object.assign({}, c, { status: s && s.status ? s.status : 'new', entry: s, confidenceNow: s && s.confidence ? s.confidence : c.confidence });
      }).sort(function (a, b) {
        var ra = RANK[a.status] === undefined ? 9 : RANK[a.status];
        var rb = RANK[b.status] === undefined ? 9 : RANK[b.status];
        if (ra !== rb) return ra - rb;
        if (OPEN.indexOf(a.status) >= 0 && OPEN.indexOf(b.status) >= 0) {
          var rk = C.riskRank(a.risk) - C.riskRank(b.risk);
          if (rk !== 0) return rk;
        }
        return C.usd(b) - C.usd(a);
      });
  };

  C.eligible = function (c, settings) {
    var s = settings || { autoApprove: true, strictHighRisk: true, autoThreshold: 95 };
    var threshold = Number(s.autoThreshold || 95);
    return !!s.autoApprove && Number(c.confidenceNow || c.confidence) >= threshold &&
      C.usd(c) <= D.policy.maxAutoValue && !(s.strictHighRisk && c.risk === 'High');
  };
  C.autoApproveCount = function (entityId, caseState, settings) {
    return C.queue(entityId, caseState).filter(function (c) { return OPEN.indexOf(c.status) >= 0 && C.eligible(c, settings); }).length;
  };

  C.kpis = function (entityId, caseState) {
    var q = C.queue(entityId, caseState);
    var open = q.filter(function (c) { return OPEN.indexOf(c.status) >= 0; });
    var ready = q.filter(function (c) { return c.status === 'ready'; });
    var high = open.filter(function (c) { return c.risk === 'High'; });
    var approved = q.filter(function (c) { return c.status === 'approved'; });
    var auto = approved.filter(function (c) { return c.entry && c.entry.auto; });
    var eligible = open.filter(function (c) { return C.eligible(c, { autoApprove: true, strictHighRisk: true, autoThreshold: 95 }); });
    var openValue = open.reduce(function (s, c) { return s + C.usd(c); }, 0);
    var avgConf = open.length ? open.reduce(function (s, c) { return s + c.confidenceNow; }, 0) / open.length : 0;
    return {
      total: q.length, open: open.length, ready: ready.length, highRisk: high.length,
      approved: approved.length, autoApproved: auto.length,
      decided: q.filter(function (c) { return ['approved', 'rejected', 'escalated'].indexOf(c.status) >= 0; }).length,
      eligible: eligible.length, openValue: openValue, avgConfidence: avgConf,
      automationRate: open.length ? eligible.length / open.length * 100 : 0,
      highRiskValue: high.reduce(function (s, c) { return s + C.usd(c); }, 0),
      touched: approved.length + ready.length,
      rejected: q.filter(function (c) { return c.status === 'rejected'; }).length,
      escalated: q.filter(function (c) { return c.status === 'escalated'; }).length
    };
  };

  C.typeStats = function (entityId, caseState) {
    var map = {};
    C.queue(entityId, caseState).forEach(function (c) {
      if (!map[c.type]) map[c.type] = { type: c.type, count: 0, open: 0, value: 0, conf: 0, matched: 0 };
      var t = map[c.type];
      t.count += 1; t.conf += c.confidenceNow;
      if (OPEN.indexOf(c.status) >= 0) { t.open += 1; t.value += C.usd(c); }
      if (c.status === 'ready' || c.status === 'approved') t.matched += 1;
    });
    return Object.keys(map).map(function (k) {
      var t = map[k];
      return { type: t.type, count: t.count, open: t.open, value: t.value, matched: t.matched, avgConfidence: t.count ? t.conf / t.count : 0 };
    }).sort(function (a, b) { return b.open - a.open || b.value - a.value; });
  };

  C.entityStats = function (caseState) {
    return D.entities.filter(function (e) { return e.id !== 'all'; }).map(function (e) {
      var q = C.queue(e.id, caseState);
      var open = q.filter(function (c) { return OPEN.indexOf(c.status) >= 0; });
      return {
        id: e.id, name: e.name, short: e.short, open: open.length,
        value: open.reduce(function (s, c) { return s + C.usd(c); }, 0),
        high: open.filter(function (c) { return c.risk === 'High'; }).length,
        eligible: open.filter(function (c) { return C.eligible(c, { autoApprove: true, strictHighRisk: true, autoThreshold: 95 }); }).length,
        ready: q.filter(function (c) { return c.status === 'ready'; }).length
      };
    });
  };

  C.confidence = function (c) { return Number(c.confidence) || 0; };
  C.steps = function (c) { return c.steps || []; };
  C.records = function (c) { return c.records || []; };
  C.findings = function (c) { return c.findings || []; };
  C.evidence = function (c) { return c.evidence || []; };
  C.draft = function (c) { return c.draft || ''; };

  C.activity = function (c, entry) {
    var rows = [];
    rows.push({ text: 'Invoice ' + c.invoice + ' entered the collections queue at ' + c.ageDays + ' days past due', time: c.ageDays + 'd ago', tone: '' });
    if (entry && entry.status === 'running') rows.push({ text: 'Agent is working through the outreach plan', time: 'now', tone: 'amber' });
    if (entry && entry.stepIndex) rows.push({ text: 'Agent run completed at ' + Math.round(entry.confidence || c.confidence) + '% confidence', time: 'today', tone: 'green' });
    if (entry && entry.status === 'ready') rows.push({ text: 'Outreach ready · human approval gate', time: 'today', tone: 'amber' });
    if (entry && entry.status === 'approved') rows.push({ text: entry.auto ? 'Auto-sent within guardrails and logged in SAP' : 'Outreach approved and sent in SAP by ' + (c.owner || 'controller'), time: 'today', tone: 'green' });
    if (entry && entry.status === 'rejected') rows.push({ text: 'Outreach suppressed and returned to the collections queue', time: 'today', tone: 'red' });
    if (entry && entry.status === 'escalated') rows.push({ text: 'Escalated to the finance control owner', time: 'today', tone: 'red' });
    rows.push({ text: 'Customer ' + c.vendor + ' was invoiced on ' + C.dateShort(c.invoiceDate), time: c.ageDays + 'd ago', tone: '' });
    return rows;
  };

  C.alerts = function (entityId, caseState) {
    var q = C.queue(entityId, caseState).filter(function (c) { return OPEN.indexOf(c.status) >= 0; });
    var out = [];
    var high = q.filter(function (c) { return c.risk === 'High'; });
    if (high.length) out.push({
      title: high.length + ' high-risk overdue invoice' + (high.length === 1 ? '' : 's') + ' need a human decision',
      meta: C.money0(high.reduce(function (s, c) { return s + C.usd(c); }, 0)) + ' overdue · broken promises, disputes and pre-legal accounts',
      tone: 'danger', caseId: high[0].id
    });
    var promise = q.filter(function (c) { return c.type === 'Broken promise'; });
    if (promise.length) out.push({
      title: promise.length + ' broken promise' + (promise.length === 1 ? '' : 's') + ' on file',
      meta: C.money0(promise.reduce(function (s, c) { return s + C.usd(c); }, 0)) + ' committed but unpaid · escalate or set a hard deadline',
      tone: 'warn', caseId: promise[0].id
    });
    var ready = q.filter(function (c) { return c.status === 'ready'; });
    if (ready.length) out.push({
      title: ready.length + ' outreach draft' + (ready.length === 1 ? '' : 's') + ' ready for approval',
      meta: 'Agent plan complete · human approval gate before sending',
      tone: 'info', caseId: ready[0].id
    });
    var dispute = q.filter(function (c) { return c.type === 'Disputed invoice'; });
    if (dispute.length) out.push({
      title: dispute.length + ' disputed invoice' + (dispute.length === 1 ? '' : 's') + ' should pause dunning',
      meta: C.money0(dispute.reduce(function (s, c) { return s + C.usd(c); }, 0)) + ' withheld · open dispute or quality review required',
      tone: 'warn', caseId: dispute[0].id
    });
    var legal = q.filter(function (c) { return c.type === 'Dunning exhausted'; });
    if (legal.length) out.push({
      title: legal.length + ' dunning-exhausted account' + (legal.length === 1 ? '' : 's'),
      meta: C.money0(legal.reduce(function (s, c) { return s + C.usd(c); }, 0)) + ' ready for final demand or external referral',
      tone: 'danger', caseId: legal[0].id
    });
    var low = q.filter(function (c) { return c.confidenceNow < 78; }).sort(function (a, b) { return a.confidenceNow - b.confidenceNow; });
    if (low.length) out.push({
      title: 'Lowest confidence: ' + Math.round(low[0].confidenceNow) + '% on ' + low[0].id,
      meta: low[0].type + ' · ' + low[0].vendor + ' · review dispute and contact evidence manually',
      tone: 'warn', caseId: low[0].id
    });
    return out;
  };

  C.insights = function (entityId, caseState) {
    var k = C.kpis(entityId, caseState);
    var q = C.queue(entityId, caseState).filter(function (c) { return OPEN.indexOf(c.status) >= 0; });
    var top = q.slice().sort(function (a, b) { return C.usd(b) - C.usd(a); })[0];
    var low = q.slice().sort(function (a, b) { return a.confidenceNow - b.confidenceNow; })[0];
    var promise = q.filter(function (c) { return c.type === 'Broken promise'; });
    var dispute = q.filter(function (c) { return c.type === 'Disputed invoice'; });
    return [
      {
        title: k.ready ? k.ready + ' outreach draft' + (k.ready === 1 ? '' : 's') + ' ready to send' : 'No outreach waiting for approval',
        text: k.ready ? C.money(k.openValue, 'USD', true) + ' overdue across ' + k.open + ' invoices; ' + k.ready + ' already have a drafted agent plan.' : 'Run the agent sweep to triage the remaining overdue invoices.',
        tone: k.ready ? 'amber' : 'green', icon: k.ready ? 'clipboard-check' : 'shield-check'
      },
      {
        title: k.highRisk + ' high-risk overdue invoice' + (k.highRisk === 1 ? '' : 's'),
        text: C.money(k.highRiskValue, 'USD', true) + ' in broken promises, disputes and pre-legal accounts. These can never auto-send.',
        tone: 'red', icon: 'shield-alert'
      },
      {
        title: promise.length ? promise.length + ' broken promise' + (promise.length === 1 ? '' : 's') : 'No broken promises',
        text: promise.length ? 'Repeated commitments need a hard deadline and account-executive escalation rather than another reminder.' : 'No customer has missed a recorded payment commitment.',
        tone: promise.length ? 'amber' : 'green', icon: 'calendar-x'
      },
      dispute.length ? {
        title: dispute.length + ' dispute' + (dispute.length === 1 ? '' : 's') + ' blocking collections',
        text: C.money0(dispute.reduce(function (s, c) { return s + C.usd(c); }, 0)) + ' withheld. Pause dunning and route to the account manager before any outreach.',
        tone: 'amber', icon: 'message-square-warning'
      } : low ? {
        title: 'Confidence floor · ' + Math.round(low.confidenceNow) + '%',
        text: low.id + ' (' + low.type.toLowerCase() + ') is the weakest case; validate ' + low.vendor + ' evidence before sending.',
        tone: low.confidenceNow < 78 ? 'red' : 'cyan', icon: 'scan-search'
      } : {
        title: 'Largest overdue invoice · ' + (top ? top.id : '—'),
        text: top ? C.money(top.amount, top.currency) + ' ' + top.vendor + ' · ' + top.type.toLowerCase() + ' · ' + top.risk.toLowerCase() + ' risk.' : 'No open overdue invoices.',
        tone: 'cyan', icon: 'trending-up'
      }
    ];
  };

  C.answerMetrics = function (entityId, caseState) {
    var k = C.kpis(entityId, caseState);
    return [
      { label: 'Overdue', value: String(k.open) },
      { label: 'AR', value: C.money0(k.openValue) },
      { label: 'Ready', value: String(k.ready) },
      { label: 'Avg conf.', value: Math.round(k.avgConfidence) + '%' }
    ];
  };

  C.copilotWelcome = function (entityId, caseState) {
    var k = C.kpis(entityId, caseState);
    return {
      title: 'I can work the collections queue for ' + C.scopeLabel(entityId) + '.',
      text: 'I read overdue invoices, dunning history and customer promises, then draft outreach and explain confidence and guardrails. Nothing sends without a human decision.',
      metrics: C.answerMetrics(entityId, caseState),
      note: k.open + ' overdue invoices · ' + k.ready + ' ready to send · ' + k.highRisk + ' high risk.'
    };
  };

  C.copilotReply = function (qRaw, entityId, caseState) {
    var q = String(qRaw || '').toLowerCase();
    var k = C.kpis(entityId, caseState);
    var queue = C.queue(entityId, caseState).filter(function (c) { return OPEN.indexOf(c.status) >= 0; });
    var metrics = C.answerMetrics(entityId, caseState);

    if (/promise|broken|commit/.test(q)) {
      var promise = queue.filter(function (c) { return c.type === 'Broken promise'; });
      return {
        title: promise.length ? promise.length + ' broken promise' + (promise.length === 1 ? '' : 's') : 'No broken promises in scope',
        text: promise.length ? promise.map(function (c) { return c.id + ' · ' + c.vendor + ' · ' + C.money(c.amount, c.currency) + ' · ' + Math.round(c.confidenceNow) + '% confidence'; }).join(' ') +
          ' These need a hard deadline and escalation rather than another soft reminder.' : 'No recorded payment commitments have been missed in this scope.',
        metrics: promise.length ? [{ label: 'Broken', value: String(promise.length) }, { label: 'AR', value: C.money0(promise.reduce(function (s, c) { return s + C.usd(c); }, 0)) }, { label: 'Auto-send', value: 'Blocked' }] : metrics,
        note: 'Repeated broken promises are a hard stop for autonomous outreach.'
      };
    }
    if (/dispute|quality|complaint|withheld/.test(q)) {
      var dispute = queue.filter(function (c) { return c.type === 'Disputed invoice'; });
      return {
        title: dispute.length ? dispute.length + ' disputed invoice' + (dispute.length === 1 ? '' : 's') : 'No disputed invoices in scope',
        text: dispute.length ? dispute.map(function (c) { return c.id + ' · ' + c.vendor + ' · ' + C.money(c.amount, c.currency) + ' · ' + c.action; }).join(' ') +
          ' Pause dunning and route to the account manager before sending any collection message.' : 'No customer disputes or quality complaints are open in this scope.',
        metrics: dispute.length ? [{ label: 'Disputes', value: String(dispute.length) }, { label: 'AR', value: C.money0(dispute.reduce(function (s, c) { return s + C.usd(c); }, 0)) }, { label: 'Dunning', value: 'Pause' }] : metrics,
        note: 'Disputed balances always stop for human and account-manager review.'
      };
    }
    if (/confidence|lowest|weak/.test(q)) {
      var low = queue.slice().sort(function (a, b) { return a.confidenceNow - b.confidenceNow; })[0];
      return {
        title: low ? 'Lowest confidence is ' + Math.round(low.confidenceNow) + '%' : 'No low-confidence cases',
        text: low ? low.id + ' (' + low.type + ') at ' + low.vendor + '. ' + low.summary + ' Recommended next step: ' + low.action + '.' : 'The queue has no open invoices.',
        metrics: low ? [{ label: 'Case', value: low.id }, { label: 'Confidence', value: Math.round(low.confidenceNow) + '%' }, { label: 'Risk', value: low.risk }, { label: 'AR', value: C.money0(C.usd(low)) }] : metrics,
        note: 'Cases below the confidence floor always require manual evidence review.'
      };
    }
    if (/approve|approval|ready|send|today/.test(q)) {
      var ready = queue.filter(function (c) { return c.status === 'ready'; });
      return {
        title: ready.length ? ready.length + ' outreach draft' + (ready.length === 1 ? '' : 's') + ' ready to send' : 'Nothing is waiting for approval',
        text: ready.length ? ready.map(function (c) { return c.id + ' · ' + c.title + ' · ' + C.money(c.amount, c.currency) + ' · ' + Math.round(c.confidenceNow) + '%'; }).join(' ') +
          ' Open a case to approve, suppress or escalate the outreach.' : 'Run the agent sweep first; completed outreach plans will appear here for a human decision.',
        metrics: [{ label: 'Ready', value: String(ready.length) }, { label: 'Overdue', value: String(k.open) }, { label: 'High risk', value: String(k.highRisk) }],
        note: 'Sending is simulated; no email or SAP write-back occurs in this prototype.'
      };
    }
    if (/dunning|legal|exhaust|referral/.test(q)) {
      var legal = queue.filter(function (c) { return c.type === 'Dunning exhausted'; });
      return {
        title: legal.length ? legal.length + ' dunning-exhausted account' + (legal.length === 1 ? '' : 's') : 'No dunning-exhausted accounts',
        text: legal.length ? legal.map(function (c) { return c.id + ' · ' + c.vendor + ' · ' + C.money(c.amount, c.currency) + ' · ' + c.action; }).join(' ') +
          ' Prepare a final demand and referral pack before the legal deadline.' : 'No accounts have completed all dunning levels in this scope.',
        metrics: legal.length ? [{ label: 'Accounts', value: String(legal.length) }, { label: 'AR', value: C.money0(legal.reduce(function (s, c) { return s + C.usd(c); }, 0)) }, { label: 'Stage', value: 'Final demand' }] : metrics,
        note: 'External collections referrals require a final human-approved demand.'
      };
    }
    if (/value|risk|exposure|summary|summar|queue|open|overdue|ar/.test(q)) {
      var high = queue.filter(function (c) { return c.risk === 'High'; });
      var top = queue.slice().sort(function (a, b) { return C.usd(b) - C.usd(a); })[0];
      return {
        title: C.money0(k.openValue) + ' of receivables is overdue',
        text: k.open + ' invoices across ' + (entityId === 'all' ? D.entities.length - 1 + ' company codes' : C.scopeLabel(entityId)) +
          '. ' + high.length + ' are high risk (' + C.money0(k.highRiskValue) + '). ' +
          (top ? 'Largest invoice is ' + top.id + ' · ' + top.vendor + ' · ' + C.money(top.amount, top.currency) + '.' : ''),
        metrics: metrics,
        note: 'Overdue value uses group USD equivalents for cross-currency comparability.'
      };
    }
    if (/guardrail|polic|autonom|auto|threshold|limit/.test(q)) {
      return {
        title: 'Autonomy is capped by three guardrails',
        text: 'Outreach can auto-send only when all three pass: confidence at or above the threshold, USD value at or below ' +
          C.money0(D.policy.maxAutoValue) + ', and no high-risk flag while the strict control is enabled. ' +
          'The current queue has ' + C.autoApproveCount(entityId, caseState, { autoApprove: true, strictHighRisk: true, autoThreshold: 95 }) + ' cases eligible under the default policy.',
        metrics: [{ label: 'Value cap', value: C.money0(D.policy.maxAutoValue) }, { label: 'Default floor', value: '95%' }, { label: 'High risk', value: 'Blocked' }],
        note: 'Guardrails are configurable on the Guardrails page.'
      };
    }
    if (/entity|company|country|region/.test(q)) {
      var ents = C.entityStats(caseState).filter(function (e) { return e.open > 0; }).sort(function (a, b) { return b.value - a.value; });
      return {
        title: 'Overdue AR by company code',
        text: ents.map(function (e) { return e.short + ' · ' + e.open + ' invoices · ' + C.money0(e.value) + ' · ' + e.high + ' high risk'; }).join(' '),
        metrics: [{ label: 'Company codes', value: String(ents.length) }, { label: 'Overdue', value: String(k.open) }, { label: 'Largest', value: ents[0] ? ents[0].short : '—' }],
        note: 'Use the company code selector in the top bar to narrow every page.'
      };
    }
    if (/type|root cause|cause|mix/.test(q)) {
      var types = C.typeStats(entityId, caseState).filter(function (t) { return t.open > 0; }).slice(0, 4);
      return {
        title: 'Top collections root causes',
        text: types.map(function (t) { return t.type + ' · ' + t.open + ' open · ' + C.money0(t.value) + ' · ' + Math.round(t.avgConfidence) + '% avg'; }).join(' '),
        metrics: [{ label: 'Types', value: String(types.length) }, { label: 'Open', value: String(k.open) }, { label: 'Avg conf.', value: Math.round(k.avgConfidence) + '%' }],
        note: 'Root-cause mix drives where the agent can safely send outreach.'
      };
    }
    return {
      title: 'Here is the current collections picture',
      text: k.open + ' invoices are overdue for ' + C.scopeLabel(entityId) + ', worth ' + C.money0(k.openValue) + '. ' +
        k.ready + ' have outreach ready, ' + k.highRisk + ' are high risk, and average confidence is ' +
        Math.round(k.avgConfidence) + '%. Ask me about broken promises, disputes, confidence, approvals or guardrails.',
      metrics: metrics,
      note: 'Try: "What needs outreach today?" or "Show broken promises".'
    };
  };

  return C;
})();
