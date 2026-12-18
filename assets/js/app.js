window.AgentApp = (function () {
  'use strict';
  var D = window.AGD, C = window.AGC;
  var M = D.meta;
  var App = {};

  App.byId = function (id) { return document.getElementById(id); };
  App.q = function (sel, root) { return (root || document).querySelector(sel); };
  App.qa = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  App.html = function (id, str) { var el = typeof id === 'string' ? App.byId(id) : id; if (el) el.innerHTML = str; return el; };
  App.on = function (el, ev, fn) { if (el) el.addEventListener(ev, fn); };
  App.safe = function (s) {
    return String(s === null || s === undefined ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  };
  App.icon = function (name, cls) { return '<i data-lucide="' + name + '"' + (cls ? ' class="' + cls + '"' : '') + '></i>'; };
  App.refreshIcons = function () { if (window.lucide && window.lucide.createIcons) window.lucide.createIcons(); };
  App.money = C.money; App.pct = C.pct; App.num = C.num;

  App.NAV = [
    { id: 'overview', label: 'Agent Overview', icon: 'layout-dashboard' },
    { id: 'workbench', label: 'Workbench', icon: 'bot' },
    { id: 'runs', label: 'Agent Runs', icon: 'activity' },
    { id: 'policies', label: 'Guardrails', icon: 'shield-check' },
    { id: 'copilot', label: 'Copilot', icon: 'sparkles' }
  ];
  App.sections = {};
  App.section = function (id, fn) { App.sections[id] = fn; };
  App.pageTitle = function (id) { var n = App.NAV.find(function (x) { return x.id === id; }); return n ? n.label : 'Agent Overview'; };

  var DEFAULTS = {
    entityId: 'all', theme: 'dark', collapsed: false, view: 'overview',
    chat: [], readAlerts: [], cases: {}, runs: [], drafts: {}, activeCase: null,
    filters: { status: 'open', q: '', type: 'all', risk: 'all' },
    settings: { autoApprove: false, strictHighRisk: true, autoThreshold: 95 },
    lastRefresh: 'Updated just now'
  };
  App.state = JSON.parse(JSON.stringify(DEFAULTS));

  App.load = function () {
    try {
      var raw = localStorage.getItem(M.store);
      if (raw) {
        var saved = JSON.parse(raw);
        App.state = Object.assign({}, App.state, saved);
        App.state.filters = Object.assign({}, DEFAULTS.filters, saved.filters || {});
        App.state.settings = Object.assign({}, DEFAULTS.settings, saved.settings || {});
        App.state.cases = saved.cases || {};
        App.state.runs = Array.isArray(saved.runs) ? saved.runs : [];
        App.state.drafts = saved.drafts || {};
      }
    } catch (e) { /* private mode */ }
    Object.keys(App.state.cases).forEach(function (id) {
      if (App.state.cases[id] && App.state.cases[id].status === 'running') {
        App.state.cases[id].status = 'ready';
        App.state.cases[id].stepIndex = 99;
      }
    });
    if (!D.entities.some(function (e) { return e.id === App.state.entityId; })) App.state.entityId = 'all';
    var hash = (location.hash || '').replace('#', '');
    if (App.NAV.some(function (n) { return n.id === hash; })) App.state.view = hash;
    if (!App.NAV.some(function (n) { return n.id === App.state.view; })) App.state.view = 'overview';
    document.documentElement.setAttribute('data-theme', App.state.theme);
    document.body.classList.toggle('collapsed', !!App.state.collapsed);
  };
  App.save = function () { try { localStorage.setItem(M.store, JSON.stringify(App.state)); } catch (e) { /* ignore */ } };
  App.reset = function () {
    try { localStorage.removeItem(M.store); } catch (e) { /* ignore */ }
    location.replace(location.pathname);
  };

  App.caseState = function (id) { return App.state.cases[id] || null; };
  App.statusOf = function (c) { var s = App.state.cases[c.id]; return s ? s.status : 'new'; };
  App.statusLabel = function (status, entry) {
    if (entry && entry.auto && status === 'approved') return M.statusLabels.auto || 'Auto-approved';
    return M.statusLabels[status] || status;
  };
  App.statusTone = function (status) {
    return status === 'approved' ? 'green' : status === 'ready' ? 'amber' : status === 'running' ? 'cyan' :
      status === 'rejected' ? 'red' : status === 'escalated' ? 'red' : 'neutral';
  };
  App.statusBadge = function (status, entry) {
    return '<span class="badge ' + App.statusTone(status) + '">' + App.safe(App.statusLabel(status, entry)) + '</span>';
  };
  App.confidence = function (c) {
    var s = App.state.cases[c.id];
    return s && s.confidence ? s.confidence : c.confidence;
  };
  App.confidenceClass = function (v) { return v >= 90 ? '' : v >= 78 ? 'medium' : 'low'; };
  App.confidenceHtml = function (v) {
    return '<span class="confidence ' + App.confidenceClass(v) + '"><span class="confidence-bar"><span style="width:' + Math.round(v) + '%"></span></span>' + Math.round(v) + '%</span>';
  };

  App.queue = function () { return C.queue(App.state.entityId, App.state.cases); };
  App.openCases = function () {
    return App.queue().filter(function (c) { return ['new', 'running', 'ready'].indexOf(c.status) >= 0; });
  };
  App.activeCase = function () {
    var list = App.queue();
    var c = list.find(function (x) { return x.id === App.state.activeCase; });
    return c || list[0] || null;
  };

  App.renderSidebar = function () {
    var k = C.kpis(App.state.entityId, App.state.cases);
    var open = k.open, unread = C.alerts(App.state.entityId, App.state.cases).length;
    var pct = C.clamp(k.automationRate, 2, 100);
    var h = '<a class="brand" href="../index.html" aria-label="FPA AI — all financial tools" title="FPA AI — all financial tools">' +
      '<span class="brand-logo"><img src="assets/images/fpa-logo-transparent.png" alt="FPA AI"></span>' +
      '<span class="brand-text"><span class="brand-name">' + App.safe(M.name) + '</span>' +
      '<span class="brand-tag">' + App.safe(M.tag) + '</span></span></a>' +
      '<div class="sidebar-scroll">';
    h += '<div class="nav-group"><div class="nav-group-label">Agent workspace</div>';
    App.NAV.slice(0, 4).forEach(function (n) {
      h += '<button class="nav-item' + (n.id === App.state.view ? ' active' : '') + '" data-nav="' + n.id + '" title="' + n.label + '"' +
        (n.id === App.state.view ? ' aria-current="page"' : '') + '>' + App.icon(n.icon) + '<span class="nav-label">' + n.label + '</span>' +
        (n.id === 'workbench' && open ? '<span class="nav-badge">' + open + '</span>' : '') + '</button>';
    });
    h += '</div><div class="nav-group"><div class="nav-group-label">Intelligence</div>' +
      '<button class="nav-item' + (App.state.view === 'copilot' ? ' active' : '') + '" data-nav="copilot" title="Agent copilot">' +
      App.icon('sparkles') + '<span class="nav-label">Copilot</span></button></div></div>';
    h += '<div class="side-card"><div class="sc-top"><span class="dot"></span> Agent health</div>' +
      '<div class="sc-main">' + open + ' <small style="font-size:12px;color:var(--muted)">open cases</small></div>' +
      '<div class="sc-sub">' + k.ready + ' ready · ' + C.pct(k.automationRate, 0) + ' agent-eligible</div>' +
      '<div class="sc-bar"><span style="width:' + pct.toFixed(1) + '%"></span></div></div>';
    h += '<div class="sidebar-foot">' +
      '<a class="nav-item" href="../index.html" title="All finance tools">' + App.icon('layout-grid') + '<span class="nav-label">All finance tools</span></a>' +
      '<button class="nav-item" id="collapseBtn" title="Collapse sidebar">' + App.icon('panel-left-close') + '<span class="nav-label">Collapse sidebar</span></button></div>';
    App.html('sidebar', h);
    App.qa('[data-nav]').forEach(function (b) { App.on(b, 'click', function () { App.go(b.getAttribute('data-nav')); }); });
    App.on(App.byId('collapseBtn'), 'click', function () {
      App.state.collapsed = !App.state.collapsed;
      document.body.classList.toggle('collapsed', App.state.collapsed);
      App.save();
      setTimeout(function () { window.dispatchEvent(new Event('resize')); }, 240);
    });
    App.refreshIcons();
  };

  App.renderTopbar = function () {
    var entOpts = D.entities.map(function (e) {
      return '<option value="' + e.id + '"' + (e.id === App.state.entityId ? ' selected' : '') + '>' + App.safe(e.short) + '</option>';
    }).join('');
    var h = '<button class="icon-btn mobile-menu-btn" id="mobileMenu" aria-label="Open navigation">' + App.icon('menu') + '</button>' +
      '<div class="ctx-bar"><select class="ctx-select" id="ctxEntity" aria-label="' + App.safe(M.entityLabel) + '">' + entOpts + '</select>' +
      '<span class="ctx-date hide-lg">' + App.icon('calendar-days') + ' ' + D.todayLong + '</span></div>' +
      '<div class="topbar-right"><span class="demo-chip hide-sm">' + App.icon('shield-check') + ' Sample data</span>' +
      '<button class="icon-btn" id="aiBtn" aria-label="Open agent copilot" title="Agent copilot">' + App.icon('sparkles') + '</button>' +
      '<button class="icon-btn" id="notifBtn" aria-label="Alerts" title="Agent alerts">' + App.icon('bell') + '<span class="dot-badge" id="notifCount">0</span></button>' +
      '<button class="icon-btn" id="themeBtn" aria-label="Toggle theme" title="Light / dark">' + App.icon(App.state.theme === 'dark' ? 'sun' : 'moon') + '</button>' +
      '<button class="user-chip" id="userChip" aria-label="User menu"><span class="avatar">MC</span><span><span class="uc-name">Megan Caldwell</span><span class="uc-role">Chief Financial Officer</span></span>' + App.icon('chevron-down') + '</button></div>';
    App.html('topbar', h);
    App.on(App.byId('ctxEntity'), 'change', function () {
      App.state.entityId = this.value;
      App.state.activeCase = null;
      App.save(); App.renderSidebar(); App.renderContext(); App.go(App.state.view, true); App.updateNotifCount();
      App.toast('Scope changed', C.scopeLabel(App.state.entityId) + ' · agent queue recalculated.', 'info');
    });
    App.on(App.byId('themeBtn'), 'click', App.toggleTheme);
    App.on(App.byId('aiBtn'), 'click', function () { App.copilot.toggle(); });
    App.on(App.byId('notifBtn'), 'click', App.openAlerts);
    App.on(App.byId('userChip'), 'click', App.openUserMenu);
    App.on(App.byId('mobileMenu'), 'click', function () { document.body.classList.toggle('nav-open'); });
    App.refreshIcons(); App.updateNotifCount();
  };

  App.updateNotifCount = function () {
    var el = App.byId('notifCount'); if (!el) return;
    var n = C.alerts(App.state.entityId, App.state.cases).length;
    el.textContent = n; el.style.display = n ? 'grid' : 'none';
  };
  App.toggleTheme = function () {
    App.state.theme = App.state.theme === 'dark' ? 'light' : 'dark';
    App.save(); document.documentElement.setAttribute('data-theme', App.state.theme);
    App.renderTopbar(); App.renderContext(); App.go(App.state.view, true);
  };

  App.renderContext = function () {
    var ent = C.entity(App.state.entityId);
    var h = '<div><span class="context-org">' + App.safe(D.org.name.toUpperCase()) + '</span>' +
      '<span class="context-sep"> / </span><span>' + App.safe(ent.name) + '</span>' +
      '<span class="context-sep"> / </span><span>' + App.safe(App.pageTitle(App.state.view)) + '</span>' +
      '<span class="context-sep"> / </span><span class="num">' + App.safe(M.contextTag || 'SAP S/4HANA · simulated') + '</span></div>' +
      '<div class="context-right"><span><span class="live-dot"></span> ' + App.safe(App.state.lastRefresh) + '</span>' +
      '<span class="hide-sm">' + App.icon('shield-check') + ' Human approval gates active</span>' +
      '<span class="hide-md">' + App.safe(D.org.entityType) + '</span></div>';
    App.html('contextbar', h); App.refreshIcons();
  };

  App.go = function (id, force) {
    if (!App.sections[id]) id = 'overview';
    if (!force && App.state.view === id && App.byId('view-' + id) && App.byId('view-' + id).classList.contains('active')) return;
    App.state.view = id;
    App.qa('.view').forEach(function (v) { v.classList.toggle('active', v.id === 'view-' + id); });
    App.qa('[data-nav]').forEach(function (b) {
      var on = b.getAttribute('data-nav') === id;
      b.classList.toggle('active', on);
      if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
    App.renderContext();
    document.title = App.pageTitle(id) + ' · ' + M.titleSuffix;
    try { App.sections[id](); } catch (e) { console.error(e); App.toast('Could not render page', String(e.message || e), 'error'); }
    App.refreshIcons(); App.save();
    if (location.hash !== '#' + id) history.replaceState(null, '', '#' + id);
    document.body.classList.remove('nav-open');
  };

  App.refresh = function (advance) {
    App.renderSidebar(); App.renderContext(); App.updateNotifCount();
    if (advance !== false && App.state.activeCase) {
      var active = App.queue().find(function (c) { return c.id === App.state.activeCase; });
      if (!active) App.state.activeCase = null;
    }
    if (App.sections[App.state.view]) App.sections[App.state.view]();
    App.refreshIcons();
  };

  App.toast = function (title, text, kind) {
    var stack = App.byId('toastStack');
    if (!stack) { stack = document.createElement('div'); stack.id = 'toastStack'; stack.className = 'toast-stack'; document.body.appendChild(stack); }
    var icons = { success: 'check-circle-2', error: 'x-circle', info: 'info', warn: 'alert-triangle' };
    var el = document.createElement('div'); el.className = 'toast ' + (kind || 'info');
    el.innerHTML = App.icon(icons[kind] || 'info') + '<div><div class="toast-title">' + App.safe(title) + '</div>' +
      (text ? '<div class="toast-text">' + App.safe(text) + '</div>' : '') + '</div>';
    stack.appendChild(el); App.refreshIcons();
    setTimeout(function () {
      el.style.transition = 'opacity .25s ease, transform .25s ease';
      el.style.opacity = '0'; el.style.transform = 'translateY(8px)';
      setTimeout(function () { el.remove(); }, 260);
    }, 4400);
  };

  App.closeOverlay = function () { var root = App.byId('overlayRoot'); if (root) root.innerHTML = ''; };
  function ensureOverlay() {
    var root = App.byId('overlayRoot');
    if (!root) { root = document.createElement('div'); root.id = 'overlayRoot'; document.body.appendChild(root); }
    return root;
  }
  App.drawer = function (opts) {
    var root = ensureOverlay();
    root.innerHTML = '<div class="overlay" id="overlayBg"><aside class="drawer" role="dialog" aria-modal="true" aria-label="' +
      App.safe(opts.title || 'Details') + '"><div class="drawer-head"><div style="flex:1"><div class="drawer-title">' +
      App.safe(opts.title || '') + '</div>' + (opts.sub ? '<div class="drawer-sub">' + opts.sub + '</div>' : '') +
      '</div><button class="icon-btn" id="drawerClose" aria-label="Close">' + App.icon('x') + '</button></div>' +
      '<div class="drawer-body">' + (opts.body || '') + '</div>' +
      (opts.footer ? '<div class="drawer-foot">' + opts.footer + '</div>' : '') + '</aside></div>';
    App.refreshIcons();
    App.on(App.byId('overlayBg'), 'click', function (e) { if (e.target === this) App.closeOverlay(); });
    App.on(App.byId('drawerClose'), 'click', App.closeOverlay);
    return root;
  };
  App.modal = function (opts) {
    var root = ensureOverlay();
    root.innerHTML = '<div class="modal-wrap" id="overlayBg"><div class="modal" role="dialog" aria-modal="true">' +
      '<div class="modal-head"><div style="flex:1"><div class="drawer-title">' + App.safe(opts.title || '') + '</div>' +
      (opts.sub ? '<div class="drawer-sub">' + opts.sub + '</div>' : '') + '</div><button class="icon-btn" id="drawerClose" aria-label="Close">' + App.icon('x') + '</button></div>' +
      '<div class="modal-body">' + (opts.body || '') + '</div>' + (opts.footer ? '<div class="modal-foot">' + opts.footer + '</div>' : '') + '</div></div>';
    App.refreshIcons();
    App.on(App.byId('overlayBg'), 'click', function (e) { if (e.target === this) App.closeOverlay(); });
    App.on(App.byId('drawerClose'), 'click', App.closeOverlay);
    return root;
  };
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') App.closeOverlay();
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'j') { e.preventDefault(); App.copilot.toggle(); }
  });

  App.openAlerts = function () {
    var list = C.alerts(App.state.entityId, App.state.cases);
    var tone = { danger: 'red', warn: 'amber', info: 'cyan' };
    var body = list.length ? list.map(function (a) {
      return '<div class="insight ' + (tone[a.tone] || 'cyan') + '"><div class="insight-ico">' + App.icon(a.tone === 'danger' ? 'alert-octagon' : 'alert-triangle') + '</div>' +
        '<div style="flex:1"><div class="insight-title">' + App.safe(a.title) + '</div><div class="insight-text">' + App.safe(a.meta) + '</div>' +
        (a.caseId ? '<div class="insight-meta"><button class="badge cyan" data-case-open="' + a.caseId + '">Open case ' + App.icon('arrow-right') + '</button></div>' : '') + '</div></div>';
    }).join('') : '<div class="empty-state">' + App.icon('shield-check') + '<div>No agent exceptions right now.</div></div>';
    App.drawer({
      title: 'Agent alerts', sub: C.entity(App.state.entityId).name + ' · ' + D.todayLong,
      body: body, footer: '<button class="btn" id="markRead">Mark all read</button><button class="btn primary" id="closeAlerts">Done</button>'
    });
    App.qa('[data-case-open]').forEach(function (b) {
      App.on(b, 'click', function () { var id = b.getAttribute('data-case-open'); App.closeOverlay(); App.state.activeCase = id; App.go('workbench'); });
    });
    App.on(App.byId('markRead'), 'click', function () {
      App.state.readAlerts = list.map(function (a, i) { return 'a' + i; });
      App.save(); App.closeOverlay(); App.renderSidebar(); App.updateNotifCount();
      App.toast('Alerts marked read', 'The badge clears for this session.', 'success');
    });
    App.on(App.byId('closeAlerts'), 'click', App.closeOverlay);
  };

  App.openUserMenu = function () {
    var k = C.kpis(App.state.entityId, App.state.cases);
    App.drawer({
      title: 'Megan Caldwell', sub: 'Chief Financial Officer · ' + D.org.name,
      body: '<div class="section-label">Agent session</div><div class="kv">' +
        '<span class="k">Reporting scope</span><span class="v">' + App.safe(C.entity(App.state.entityId).name) + '</span>' +
        '<span class="k">Open cases</span><span class="v">' + k.open + '</span>' +
        '<span class="k">Runs this session</span><span class="v">' + App.state.runs.length + '</span>' +
        '<span class="k">Auto-approve</span><span class="v">' + (App.state.settings.autoApprove ? 'On · ≥ ' + App.state.settings.autoThreshold + '%' : 'Off') + '</span></div>' +
        '<div class="section-label">Data</div><div class="disclaimer">' + App.icon('info') + '<span>' + App.safe(D.disclaimer) + '</span></div>',
      footer: '<button class="btn danger" id="resetState">' + App.icon('rotate-ccw') + ' Reset workspace</button><button class="btn primary" id="closeUser">Close</button>'
    });
    App.on(App.byId('closeUser'), 'click', App.closeOverlay);
    App.on(App.byId('resetState'), 'click', function () { App.reset(); });
  };

  App.csv = function (filename, headers, rows) {
    var lines = [headers.join(',')].concat(rows.map(function (r) {
      return r.map(function (c) {
        var s = String(c === null || c === undefined ? '' : c);
        return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
      }).join(',');
    }));
    var blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    var url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1200);
    App.toast('Export ready', filename, 'success');
  };
  App.print = function () { window.print(); };
  App.copy = function (text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { App.toast('Copied', 'Draft copied to clipboard.', 'success'); },
        function () { App.toast('Copy unavailable', 'Select the draft text manually.', 'warn'); });
    } else App.toast('Copy unavailable', 'Select the draft text manually.', 'warn');
  };

  App.kpiCard = function (o) {
    return '<div class="kpi" style="--kpi-accent:' + (o.accent || 'var(--cyan)') + ';--kpi-dim:' + (o.dim || 'var(--cyan-dim)') + '">' +
      '<div class="kpi-top"><span class="kpi-ico">' + App.icon(o.icon || 'activity') + '</span><span class="kpi-label">' + App.safe(o.label) + '</span></div>' +
      '<div class="kpi-value">' + o.value + (o.unit ? ' <small>' + App.safe(o.unit) + '</small>' : '') + '</div>' +
      '<div class="kpi-meta">' + (o.meta || '') + '</div>' +
      (o.sparkId ? '<div class="kpi-spark"><canvas id="' + o.sparkId + '"></canvas></div>' : '') + '</div>';
  };
  App.kpiGrid = function (id, cards) { App.html(id, cards.join('')); App.refreshIcons(); };
  App.insightList = function (id, list) {
    App.html(id, list.map(function (i) {
      return '<div class="insight ' + (i.tone || 'cyan') + '"><div class="insight-ico">' + App.icon(i.icon || 'sparkles') + '</div>' +
        '<div style="flex:1"><div class="insight-title">' + App.safe(i.title) + '</div><div class="insight-text">' + App.safe(i.text) + '</div></div></div>';
    }).join(''));
    App.refreshIcons();
  };
  App.empty = function (id, text, icon) {
    App.html(id, '<div class="empty-state">' + App.icon(icon || 'inbox') + '<div>' + App.safe(text) + '</div></div>');
    App.refreshIcons();
  };

  App.selectCase = function (id) {
    App.state.activeCase = id; App.save();
    if (App.state.view !== 'workbench') App.go('workbench');
    else { App.sections.workbench(); App.refreshIcons(); }
  };

  App.runCase = function (id) {
    var c = C.caseById(id); if (!c) return;
    var current = App.caseState(id);
    if (current && current.status === 'running') return App.toast('Agent already running', 'Wait for the current run to complete.', 'warn');
    if (current && current.status === 'approved') return App.toast('Case already resolved', 'Reopen the case before running the agent again.', 'info');
    var steps = C.steps(c);
    var confidence = C.confidence(c);
    var runId = 'RUN-' + String(Date.now()).slice(-6);
    var run = {
      id: runId, caseId: id, title: c.title, type: c.type, entity: c.entity, amount: c.amount,
      confidence: confidence, status: 'Running', outcome: 'Running', duration: 0,
      at: Date.now(), startedAt: Date.now(), steps: steps.map(function (s) { return Object.assign({}, s, { status: 'pending' }); })
    };
    App.state.runs.unshift(run);
    if (App.state.runs.length > 60) App.state.runs = App.state.runs.slice(0, 60);
    App.state.cases[id] = { status: 'running', runId: runId, startedAt: Date.now(), stepIndex: 0, confidence: confidence };
    App.save();
    App.renderSidebar(); App.updateNotifCount();
    if (App.state.view === 'workbench') { App.sections.workbench(); App.refreshIcons(); }
    App.toast('Agent run started', c.id + ' · ' + steps.length + ' tool steps queued.', 'info');

    var i = 0;
    function tick() {
      var live = App.state.cases[id];
      if (!live || live.runId !== runId) return;
      i += 1;
      live.stepIndex = i;
      if (run.steps[i - 1]) run.steps[i - 1].status = 'done';
      run.duration = Math.round((Date.now() - run.startedAt) / 100) / 10;
      if (i < steps.length) {
        App.save();
        if (App.state.view === 'workbench') { App.sections.workbench(); App.refreshIcons(); }
        setTimeout(tick, 520);
        return;
      }
      var s = App.state.settings;
      var auto = !!s.autoApprove && confidence >= Number(s.autoThreshold) &&
        c.amount <= D.policy.maxAutoValue && !(s.strictHighRisk && c.risk === 'High');
      App.state.cases[id] = {
        status: auto ? 'approved' : 'ready', runId: runId, confidence: confidence,
        stepIndex: steps.length, at: Date.now(), auto: auto
      };
      run.status = 'Completed';
      run.outcome = auto ? 'Auto-approved' : (c.risk === 'High' && s.strictHighRisk ? 'Review required' : 'Ready for review');
      run.duration = Math.round((Date.now() - run.startedAt) / 100) / 10;
      App.save();
      App.toast(auto ? 'Agent auto-approved case' : 'Agent completed — review ready',
        c.id + ' · ' + Math.round(confidence) + '% confidence · ' + (auto ? M.approvedVerb : M.pendingVerb) + '.', auto ? 'success' : 'info');
      App.refresh(false);
    }
    setTimeout(tick, 440);
  };

  App.nextOpenCase = function (skipId) {
    var next = App.openCases().find(function (c) { return c.id !== skipId; });
    return next ? next.id : null;
  };

  App.approve = function (id) {
    var c = C.caseById(id); if (!c) return;
    var entry = App.caseState(id) || {};
    var confidence = entry.confidence || C.confidence(c);
    App.state.cases[id] = Object.assign({}, entry, { status: 'approved', at: Date.now(), auto: false, confidence: confidence });
    var run = App.state.runs.find(function (r) { return r.caseId === id; });
    if (run) { run.outcome = 'Approved'; run.status = 'Completed'; }
    App.state.activeCase = App.nextOpenCase(id);
    App.save();
    App.toast('Decision recorded', c.id + ' ' + M.approvedVerb + ' · human approval logged.', 'success');
    App.refresh(true);
  };

  App.reject = function (id) {
    var c = C.caseById(id); if (!c) return;
    var entry = App.caseState(id) || {};
    App.state.cases[id] = Object.assign({}, entry, { status: 'rejected', at: Date.now(), auto: false });
    var run = App.state.runs.find(function (r) { return r.caseId === id; });
    if (run) run.outcome = 'Rejected';
    App.state.activeCase = App.nextOpenCase(id);
    App.save(); App.toast('Case rejected', c.id + ' returned to the exception queue.', 'warn'); App.refresh(true);
  };

  App.escalate = function (id) {
    var c = C.caseById(id); if (!c) return;
    var entry = App.caseState(id) || {};
    App.state.cases[id] = Object.assign({}, entry, { status: 'escalated', at: Date.now(), auto: false });
    var run = App.state.runs.find(function (r) { return r.caseId === id; });
    if (run) run.outcome = 'Escalated';
    App.state.activeCase = App.nextOpenCase(id);
    App.save(); App.toast('Case escalated', c.id + ' routed to the finance control owner.', 'warn'); App.refresh(true);
  };

  App.reopen = function (id) {
    var c = C.caseById(id); if (!c) return;
    var entry = App.caseState(id) || {};
    App.state.cases[id] = { status: entry.stepIndex ? 'ready' : 'new', confidence: entry.confidence || C.confidence(c), stepIndex: entry.stepIndex || 0 };
    App.state.activeCase = id;
    App.save(); App.toast('Case reopened', c.id + ' returned to the workbench.', 'info'); App.refresh(true);
  };

  App.saveDraft = function (id) {
    var el = App.byId('wbDraft'); if (!el) return;
    App.state.drafts[id] = el.value;
    App.save(); App.toast('Draft saved', 'Stored locally for this case.', 'success');
  };

  App.runBatch = function () {
    var targets = App.openCases().filter(function (c) { return c.status === 'new'; });
    if (!targets.length) return App.toast('Nothing to run', 'All open cases already have an agent result.', 'info');
    var s = App.state.settings;
    var total = targets.length;
    var idx = 0;
    App.modal({
      title: 'Agent sweep', sub: total + ' open cases · simulated tool calls',
      body: '<div id="sweepBody"><div class="agent-progress"><span id="sweepBar" style="width:2%"></span></div>' +
        '<div class="agent-progress-label"><span id="sweepStage">Reading queue…</span><span id="sweepCount">0 / ' + total + '</span></div></div>',
      footer: '<button class="btn" id="sweepCancel">Cancel</button>'
    });
    App.on(App.byId('sweepCancel'), 'click', App.closeOverlay);
    var timer = setInterval(function () {
      idx += 1;
      var c = targets[idx - 1];
      if (c) {
        var steps = C.steps(c);
        var confidence = C.confidence(c);
        var auto = !!s.autoApprove && confidence >= Number(s.autoThreshold) &&
          c.amount <= D.policy.maxAutoValue && !(s.strictHighRisk && c.risk === 'High');
        App.state.cases[c.id] = { status: auto ? 'approved' : 'ready', confidence: confidence, stepIndex: steps.length, at: Date.now(), auto: auto };
        App.state.runs.unshift({
          id: 'RUN-' + String(Date.now()).slice(-6), caseId: c.id, title: c.title, type: c.type,
          entity: c.entity, amount: c.amount, confidence: confidence, status: 'Completed',
          outcome: auto ? 'Auto-approved' : 'Ready for review', duration: 1.2,
          at: Date.now(), startedAt: Date.now(), steps: steps.map(function (x) { return Object.assign({}, x, { status: 'done' }); })
        });
      }
      var bar = App.byId('sweepBar'), stage = App.byId('sweepStage'), count = App.byId('sweepCount');
      if (bar) bar.style.width = Math.max(2, Math.round(idx / total * 100)) + '%';
      if (count) count.textContent = idx + ' / ' + total;
      if (stage) stage.textContent = c ? 'Reviewing ' + c.id + ' · ' + c.type : 'Finalising…';
      if (idx >= total) {
        clearInterval(timer);
        App.state.runs = App.state.runs.slice(0, 60);
        App.save();
        setTimeout(function () {
          App.closeOverlay();
          App.refresh(false);
          var autoCount = targets.filter(function (x) { return App.caseState(x.id) && App.caseState(x.id).auto; }).length;
          App.toast('Agent sweep complete', total + ' cases triaged · ' + autoCount + ' auto-approved · ' + (total - autoCount) + ' ready for review.', 'success');
        }, 420);
      }
    }, 380);
  };

  App.copilot = (function () {
    var open = false;
    function bubble(msg, isUser) {
      if (isUser) return '<div class="msg user"><span class="msg-avatar">' + App.icon('user') + '</span><div class="msg-bubble">' + App.safe(msg) + '</div></div>';
      return '<div class="msg"><span class="msg-avatar">' + App.icon('sparkles') + '</span><div class="msg-bubble"><b>' + App.safe(msg.title) + '</b>' + App.safe(msg.text) +
        (msg.metrics && msg.metrics.length ? '<div class="msg-metrics">' + msg.metrics.map(function (m) {
          return '<span class="msg-metric"><small>' + App.safe(m.label) + '</small><b>' + App.safe(m.value) + '</b></span>';
        }).join('') + '</div>' : '') +
        (msg.note ? '<div class="msg-note">' + App.safe(msg.note) + '</div>' : '') + '</div></div>';
    }
    function answer(q) {
      try { return C.copilotReply(q, App.state.entityId, App.state.cases); }
      catch (e) { return { title: 'Could not compute that', text: 'Ask about the queue, exceptions, duplicate cases, confidence, value at risk or guardrails.', metrics: [] }; }
    }
    function welcome() {
      if (App.state.chat.length) return;
      App.state.chat.push({ user: false, data: C.copilotWelcome(App.state.entityId, App.state.cases) });
    }
    function chatHtml() {
      welcome();
      return App.state.chat.map(function (m) { return bubble(m.user ? m.text : m.data, m.user); }).join('');
    }
    function paintDock() {
      var body = App.byId('copilotBody'); if (!body) return;
      body.innerHTML = chatHtml(); body.scrollTop = body.scrollHeight; App.refreshIcons();
    }
    function paintPage() {
      var body = App.byId('copilotPageBody'); if (!body) return;
      body.innerHTML = chatHtml(); body.scrollTop = body.scrollHeight; App.refreshIcons();
    }
    function paint() { paintDock(); paintPage(); }
    function send(q) {
      q = (q || '').trim(); if (!q) return;
      App.state.chat.push({ user: true, text: q });
      App.state.chat.push({ user: false, data: answer(q) });
      if (App.state.chat.length > 40) App.state.chat = App.state.chat.slice(-40);
      App.save(); paint();
    }
    function renderDock() {
      var host = App.byId('copilotHost'); if (!host) return;
      if (!open) {
        host.innerHTML = '<button class="copilot-fab" id="copilotFab" aria-label="Open agent copilot">' + App.icon('sparkles') + '</button>';
        App.refreshIcons();
        App.on(App.byId('copilotFab'), 'click', function () { open = true; renderDock(); });
        return;
      }
      var chips = D.copilotPrompts.slice(0, 4).map(function (p) {
        return '<button class="chip" data-prompt="' + App.safe(p) + '">' + App.safe(p) + '</button>';
      }).join('');
      host.innerHTML = '<div class="copilot-dock" role="dialog" aria-label="Agent copilot">' +
        '<div class="copilot-head"><span class="copilot-orb">' + App.icon('sparkles') + '</span>' +
        '<div style="flex:1"><div class="copilot-name">' + App.safe(M.copilotName) + '</div>' +
        '<div class="copilot-sub"><span class="live-dot"></span> Deterministic · computed in your browser</div></div>' +
        '<button class="icon-btn" id="copilotClear" title="Clear chat" aria-label="Clear chat">' + App.icon('eraser') + '</button>' +
        '<button class="icon-btn" id="copilotClose" title="Close" aria-label="Close copilot">' + App.icon('x') + '</button></div>' +
        '<div class="copilot-body" id="copilotBody"></div><div class="copilot-chips">' + chips + '</div>' +
        '<div class="copilot-input"><input id="copilotText" placeholder="' + App.safe(M.copilotPlaceholder || 'Ask about the queue, exceptions or confidence…') + '" aria-label="Ask the agent copilot">' +
        '<button class="send-btn" id="copilotSend" aria-label="Send">' + App.icon('arrow-up') + '</button></div></div>';
      App.refreshIcons(); paintDock();
      App.on(App.byId('copilotClose'), 'click', function () { open = false; renderDock(); });
      App.on(App.byId('copilotClear'), 'click', function () { App.state.chat = []; App.save(); paint(); });
      App.on(App.byId('copilotSend'), 'click', function () { var i = App.byId('copilotText'); send(i ? i.value : ''); if (i) i.value = ''; });
      App.on(App.byId('copilotText'), 'keydown', function (e) { if (e.key === 'Enter') { send(this.value); this.value = ''; } });
      App.qa('.chip', host).forEach(function (b) { App.on(b, 'click', function () { send(b.getAttribute('data-prompt')); }); });
      var inp = App.byId('copilotText'); if (inp) inp.focus();
    }
    var pageBound = false;
    function renderPage() {
      var chipsHost = App.byId('copilotPageChips');
      if (chipsHost) {
        chipsHost.innerHTML = D.copilotPrompts.map(function (p) {
          return '<button class="chip" data-prompt="' + App.safe(p) + '">' + App.safe(p) + '</button>';
        }).join('');
      }
      paintPage();
      if (pageBound) return;
      pageBound = true;
      App.on(App.byId('copilotPageSend'), 'click', function () { var i = App.byId('copilotPageText'); send(i ? i.value : ''); if (i) i.value = ''; });
      App.on(App.byId('copilotPageText'), 'keydown', function (e) { if (e.key === 'Enter') { send(this.value); this.value = ''; } });
      App.on(chipsHost, 'click', function (e) {
        var b = e.target.closest('[data-prompt]');
        if (b) send(b.getAttribute('data-prompt'));
      });
      App.on(App.byId('copilotPageClear'), 'click', function () { App.state.chat = []; App.save(); paint(); });
    }
    return {
      toggle: function () { open = !open; renderDock(); },
      render: function () { renderDock(); },
      renderPage: renderPage,
      paint: paint,
      isOpen: function () { return open; }
    };
  })();

  App.boot = function () {
    App.load(); App.renderSidebar(); App.renderTopbar(); App.renderContext();
    var foot = App.byId('pageFooter');
    if (foot) {
      foot.innerHTML = App.icon('info') + '<span>' + App.safe(D.disclaimer) + '</span>' +
        '<span style="margin-left:auto" class="num">' + App.safe(D.org.fiscalYear) + ' · ' + App.safe(D.org.hq) + '</span>';
      App.refreshIcons();
    }
    var host = document.createElement('div'); host.id = 'copilotHost'; document.body.appendChild(host);
    App.copilot.render();
    App.go(App.state.view, true);
  };

  document.addEventListener('DOMContentLoaded', function () { App.boot(); });
  window.addEventListener('hashchange', function () {
    var id = (location.hash || '').replace('#', '');
    if (id && App.sections[id] && id !== App.state.view) App.go(id, true);
  });
  return App;
})();
