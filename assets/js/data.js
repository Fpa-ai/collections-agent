window.AGD = {
  meta: {
    key: 'collections',
    name: 'Collections Outreach Agent',
    tag: 'Autonomous AR follow-up',
    titleSuffix: 'FPA AI · Collections Outreach Agent',
    store: 'fpa.collectionsagent.state.v1',
    contextTag: 'SAP FI-AR · simulated',
    entityLabel: 'Company code',
    queueTitle: 'Collections outreach queue',
    queueSub: 'Overdue invoices needing customer contact',
    recordTitle: 'Customer, invoice & dunning history',
    recordSub: 'AR and outreach evidence pulled from SAP',
    draftTitle: 'Proposed outreach',
    draftHint: 'Editable before sending. Nothing leaves the browser or writes back to SAP in this prototype.',
    actionRun: 'Run agent',
    actionApprove: 'Approve & send',
    actionReject: 'Suppress',
    actionEscalate: 'Escalate',
    actionReopen: 'Reopen case',
    approvedVerb: 'sent and logged in SAP',
    pendingVerb: 'ready to send',
    copilotName: 'Collections Copilot',
    copilotPlaceholder: 'Ask about overdue AR, promises, risk or guardrails…',
    valueLabel: 'overdue AR',
    caseRefLabel: 'Invoice',
    dueLabel: 'due',
    amountLabel: 'Overdue amount',
    dateLabel: 'Invoice date',
    docRefLabel: 'Collection ref',
    matchLabel: 'Outreach evidence',
    documentsLabel: 'Customer & AR documents',
    approvalAction: 'sending outreach for invoice',
    approvalWhere: 'and logging it in SAP',
    confirmLabel: 'Confirm & send',
    statusLabels: {
      new: 'No outreach', running: 'Agent running', ready: 'Ready to send',
      approved: 'Outreach sent', rejected: 'Suppressed', escalated: 'Escalated', auto: 'Auto-sent'
    }
  },
  org: {
    name: 'SAPBDC Consulting LLC',
    entityType: 'US GAAP · USD group currency',
    fiscalYear: 'FY2026',
    hq: 'Austin, TX'
  },
  todayLong: 'Monday, 9 November 2026',
  todayISO: '2026-11-09',
  disclaimer: 'Prototype with deterministic sample data. Agent runs, customer outreach and SAP logging are simulated in the browser — no email, ERP connection or write-back occurs.',
  policy: {
    maxAutoValue: 75000,
    tolerancePct: 2,
    dualApprovalValue: 50000,
    duplicateWindowDays: 90,
    highRiskAuto: false
  },
  copilotPrompts: [
    'What needs outreach today?',
    'Show broken promises',
    'Which accounts are highest risk?',
    'Summarize overdue AR'
  ],
  entities: [
    { id: 'all', name: 'Group scope', short: 'Group scope' },
    { id: '1000', name: 'SAPBDC US · 1000', short: 'US · 1000' },
    { id: '2000', name: 'SAPBDC Canada · 2000', short: 'Canada · 2000' },
    { id: '3000', name: 'SAPBDC UK · 3000', short: 'UK · 3000' },
    { id: '4000', name: 'SAPBDC Germany · 4000', short: 'Germany · 4000' },
    { id: '5000', name: 'SAPBDC APAC · 5000', short: 'APAC · 5000' }
  ],
  trend: [
    { label: 'W40', open: 34, resolved: 28 },
    { label: 'W41', open: 37, resolved: 32 },
    { label: 'W42', open: 31, resolved: 35 },
    { label: 'W43', open: 39, resolved: 41 },
    { label: 'W44', open: 36, resolved: 44 },
    { label: 'W45', open: 28, resolved: 47 }
  ],
  cases: [
    {
      id: 'COL-4101', title: 'Broken promise to pay $84,600', vendor: 'Alder Creek Retail', vendorId: 'C-20884',
      entity: '1000', type: 'Broken promise', po: 'COL-1001', invoice: '9003120', gr: 'DUN-4',
      amount: 84600, amountUsd: 84600, currency: 'USD', invoiceDate: '2026-08-09', dueDate: '2026-09-08',
      ageDays: 62, risk: 'High', confidence: 92, owner: 'Marcus Bell',
      summary: 'Customer committed to pay by 2026-11-01 and missed the commitment by eight days. The invoice remains fully open and no new date is recorded.',
      recommendation: 'Send a firm promise follow-up with the commitment history, request payment within five business days and copy the account executive.', action: 'Send firm payment follow-up', rootCause: 'Customer broke a written promise-to-pay without explanation.',
      findings: ['Promise date 2026-11-01 missed', 'No partial payment received', 'Two reminders already sent'],
      extraLabel: 'Days past due', extraValue: '62 days',
      evidence: [
        { label: 'Overdue amount', value: '$84,600.00', tone: '', icon: 'receipt' },
        { label: 'Days past due', value: '62 days', tone: 'red', icon: 'clock' },
        { label: 'Promise date', value: '2026-11-01 · missed', tone: 'red', icon: 'calendar-x' },
        { label: 'Last contact', value: '2026-10-28 · email', tone: 'amber', icon: 'mail' },
        { label: 'Dunning level', value: 'Level 4 · final', tone: 'red', icon: 'bell-ring' },
        { label: 'Payment history', value: 'Previously on time', tone: 'green', icon: 'history' }
      ],
      records: [
        { doc: 'Open invoice', ref: '9003120', amount: '$84,600.00', status: 'Overdue', tone: 'red' },
        { doc: 'Promise to pay', ref: 'PTP-5541', amount: '$84,600.00', status: 'Broken', tone: 'red' },
        { doc: 'Dunning history', ref: 'DUN-4', amount: '4 letters', status: 'Exhausted', tone: 'amber' }
      ],
      steps: [
        { title: 'Read collections queue', tool: 'SAP FI-AR', detail: 'Loaded invoice 9003120 from the broken-promise rule.', result: 'Promise missed · 62 days overdue' },
        { title: 'Review promise history', tool: 'Collections history', detail: 'Retrieved the written commitment and prior contact trail.', result: 'Promise PTP-5541 broken' },
        { title: 'Assess contact strategy', tool: 'Outreach planner', detail: 'Compared escalation options with the customer risk profile.', result: 'Firm follow-up · account executive copy' },
        { title: 'Draft customer outreach', tool: 'Message composer', detail: 'Prepared an email referencing the promise and new deadline.', result: 'Outreach drafted' }
      ],
      draft: 'Subject: Overdue invoice 9003120 — payment commitment missed\n\nDear Alder Creek Retail,\n\nInvoice 9003120 for $84,600.00 was due on 8 September 2026. Your team committed to pay by 1 November 2026, but the payment has not been received.\n\nPlease confirm a payment date within five business days. We value the relationship and would like to resolve this without further escalation, but the account is now at dunning level 4 and may be placed on credit hold if the balance remains open.\n\nKind regards,\nMarcus Bell\nAccounts Receivable'
    },
    {
      id: 'COL-4102', title: 'High-value account unreachable for 95 days', vendor: 'Vantage Hospitality', vendorId: 'C-20194',
      entity: '1000', type: 'No contact', po: 'COL-1002', invoice: '9002988', gr: 'DUN-3',
      amount: 132900, amountUsd: 132900, currency: 'USD', invoiceDate: '2026-07-07', dueDate: '2026-08-06',
      ageDays: 95, risk: 'High', confidence: 78, owner: 'Marcus Bell',
      summary: 'Four emails and three calls have gone unanswered. The account represents 9% of US overdue AR and has no active dispute or payment plan.',
      recommendation: 'Escalate to the account executive and send a final notice with a seven-day deadline before credit hold.', action: 'Escalate and send final notice', rootCause: 'Customer stopped responding after the second dunning letter.',
      findings: ['7 contact attempts · no response', 'No dispute recorded', 'No promise to pay'],
      extraLabel: 'Days past due', extraValue: '95 days',
      evidence: [
        { label: 'Overdue amount', value: '$132,900.00', tone: '', icon: 'receipt' },
        { label: 'Days past due', value: '95 days', tone: 'red', icon: 'clock' },
        { label: 'Contact attempts', value: '7 · no response', tone: 'red', icon: 'phone-off' },
        { label: 'Last contact', value: '2026-09-22 · call', tone: 'amber', icon: 'phone' },
        { label: 'Dispute', value: 'None recorded', tone: 'green', icon: 'message-square' },
        { label: 'AR exposure', value: '9% of US overdue', tone: 'red', icon: 'pie-chart' }
      ],
      records: [
        { doc: 'Open invoice', ref: '9002988', amount: '$132,900.00', status: 'Overdue', tone: 'red' },
        { doc: 'Dunning history', ref: 'DUN-3', amount: '3 letters', status: 'No response', tone: 'red' },
        { doc: 'Contact log', ref: 'CALL-7701', amount: '7 attempts', status: 'Unanswered', tone: 'amber' }
      ],
      steps: [
        { title: 'Read collections queue', tool: 'SAP FI-AR', detail: 'Loaded invoice 9002988 from the no-contact rule.', result: '95 days overdue · no response' },
        { title: 'Review contact trail', tool: 'Collections history', detail: 'Checked calls, emails and dunning responses.', result: '7 attempts · no reply' },
        { title: 'Score account risk', tool: 'Risk model', detail: 'Measured exposure and relationship importance.', result: 'High risk · 9% of US overdue' },
        { title: 'Draft escalation notice', tool: 'Message composer', detail: 'Prepared final notice and account executive escalation.', result: 'Final notice drafted' }
      ],
      draft: 'Subject: Final notice — invoice 9002988 for $132,900.00\n\nDear Vantage Hospitality,\n\nInvoice 9002988 for $132,900.00 was due on 6 August 2026 and is now 95 days overdue. We have contacted your team seven times without response.\n\nPlease pay the balance or provide a firm payment plan within seven days. If we do not hear from you, the account will be escalated to your account executive and placed on credit hold. We would prefer to resolve this directly.\n\nKind regards,\nMarcus Bell\nAccounts Receivable'
    },
    {
      id: 'COL-4103', title: 'Partial payment left $46,200 open', vendor: 'Blue Harbor Foods', vendorId: 'C-20306',
      entity: '1000', type: 'Partial payment', po: 'COL-1003', invoice: '9003211', gr: 'DUN-2',
      amount: 46200, amountUsd: 46200, currency: 'USD', invoiceDate: '2026-08-23', dueDate: '2026-09-22',
      ageDays: 47, risk: 'Medium', confidence: 88, owner: 'Renee Alvarez',
      summary: 'Customer paid 40% of the invoice without a payment plan. The remaining $46,200 is 47 days overdue and no follow-up has been sent.',
      recommendation: 'Offer a two-installment plan for the remaining balance with the first payment due in 10 days.', action: 'Offer two-installment plan', rootCause: 'Customer made a goodwill partial payment but did not commit to a schedule.',
      findings: ['40% paid · $30,800 received', 'No payment plan on file', 'No dispute on remaining balance'],
      extraLabel: 'Days past due', extraValue: '47 days',
      evidence: [
        { label: 'Overdue amount', value: '$46,200.00', tone: '', icon: 'receipt' },
        { label: 'Original invoice', value: '$77,000.00', tone: 'green', icon: 'file-text' },
        { label: 'Amount paid', value: '$30,800.00 · 40%', tone: 'green', icon: 'banknote' },
        { label: 'Days past due', value: '47 days', tone: 'amber', icon: 'clock' },
        { label: 'Payment plan', value: 'None', tone: 'red', icon: 'calendar-x' },
        { label: 'Dispute', value: 'None recorded', tone: 'green', icon: 'message-square' }
      ],
      records: [
        { doc: 'Open invoice', ref: '9003211', amount: '$46,200.00', status: 'Part paid', tone: 'amber' },
        { doc: 'Partial receipt', ref: 'RCPT-88410', amount: '$30,800.00', status: 'Applied', tone: 'green' },
        { doc: 'Dunning history', ref: 'DUN-2', amount: '2 letters', status: 'Sent', tone: 'amber' }
      ],
      steps: [
        { title: 'Read collections queue', tool: 'SAP FI-AR', detail: 'Loaded invoice 9003211 from the partial-payment rule.', result: '40% paid · $46,200 open' },
        { title: 'Reconcile payment history', tool: 'AR ledger', detail: 'Matched the partial receipt and confirmed the open balance.', result: 'No plan or dispute recorded' },
        { title: 'Design payment plan', tool: 'Outreach planner', detail: 'Calculated two installments within the customer risk profile.', result: 'Two-installment plan proposed' },
        { title: 'Draft plan offer', tool: 'Message composer', detail: 'Prepared a customer email with the plan and first due date.', result: 'Plan outreach drafted' }
      ],
      draft: 'Subject: Payment plan for the remaining balance on invoice 9003211\n\nDear Blue Harbor Foods,\n\nThank you for the partial payment of $30,800.00 against invoice 9003211. The remaining balance is $46,200.00.\n\nWe can offer a two-installment plan: $23,100.00 due 19 November 2026 and $23,100.00 due 3 December 2026. Please confirm the plan so we can update the account and pause further dunning.\n\nKind regards,\nRenee Alvarez\nAccounts Receivable'
    },
    {
      id: 'COL-4104', title: 'Customer disputes campaign scope on $28,400', vendor: 'Summit Media Group', vendorId: 'C-20640',
      entity: '1000', type: 'Disputed invoice', po: 'COL-1004', invoice: '9003302', gr: 'DUN-1',
      amount: 28400, amountUsd: 28400, currency: 'USD', invoiceDate: '2026-09-02', dueDate: '2026-10-02',
      ageDays: 38, risk: 'High', confidence: 71, owner: 'Renee Alvarez',
      summary: 'Customer disputes the out-of-scope digital placements billed on the invoice. No dispute case is open in SAP and dunning is still active.',
      recommendation: 'Pause dunning, open a dispute case and route the matter to the account manager for scope review.', action: 'Pause dunning and open dispute', rootCause: 'Campaign scope change was not reflected in the change order or invoice.',
      findings: ['Dispute raised by customer', 'No dispute case in SAP', 'Dunning still active'],
      extraLabel: 'Days past due', extraValue: '38 days',
      evidence: [
        { label: 'Overdue amount', value: '$28,400.00', tone: '', icon: 'receipt' },
        { label: 'Dispute amount', value: '$11,600.00 · disputed', tone: 'red', icon: 'message-square-warning' },
        { label: 'Dispute case', value: 'Not opened', tone: 'red', icon: 'folder-x' },
        { label: 'Dunning', value: 'Active · level 1', tone: 'amber', icon: 'bell-ring' },
        { label: 'Account manager', value: 'K. Nguyen', tone: 'cyan', icon: 'user-check' },
        { label: 'Payment history', value: 'Usually on time', tone: 'green', icon: 'history' }
      ],
      records: [
        { doc: 'Open invoice', ref: '9003302', amount: '$28,400.00', status: 'Disputed', tone: 'red' },
        { doc: 'Change order', ref: 'CO-2290', amount: '$11,600.00', status: 'Pending', tone: 'amber' },
        { doc: 'Dunning history', ref: 'DUN-1', amount: '1 letter', status: 'Active', tone: 'amber' }
      ],
      steps: [
        { title: 'Read collections queue', tool: 'SAP FI-AR', detail: 'Loaded invoice 9003302 from the dispute keyword rule.', result: 'Dispute mentioned in contact log' },
        { title: 'Check dispute records', tool: 'Dispute management', detail: 'Searched for an open dispute case and change order.', result: 'No dispute case · pending change order' },
        { title: 'Assess dunning risk', tool: 'Risk model', detail: 'Evaluated the risk of aggressive outreach during a dispute.', result: 'Pause dunning · high relationship risk' },
        { title: 'Draft internal routing', tool: 'Outreach planner', detail: 'Prepared dispute case and account manager task.', result: 'Dispute routing drafted' }
      ],
      draft: 'Subject: Invoice 9003302 — scope review requested\n\nDear Summit Media Group,\n\nWe understand you have questions about $11,600.00 of digital placements billed on invoice 9003302. We have paused dunning while we review the campaign scope with your account manager, Kim Nguyen.\n\nWe will confirm the validated amount and any required credit within five business days. Please send any supporting campaign reports to help us resolve this quickly.\n\nKind regards,\nRenee Alvarez\nAccounts Receivable'
    },
    {
      id: 'COL-4105', title: 'Largest overdue account at 105 days', vendor: 'Orion Industrial', vendorId: 'C-20071',
      entity: '1000', type: 'High-value overdue', po: 'COL-1005', invoice: '9002711', gr: 'DUN-3',
      amount: 245000, amountUsd: 245000, currency: 'USD', invoiceDate: '2026-06-08', dueDate: '2026-07-08',
      ageDays: 105, risk: 'High', confidence: 85, owner: 'Daniel Okafor',
      summary: 'The largest single overdue invoice in the group. Customer has paid nothing, ignored three dunning letters and has no active dispute.',
      recommendation: 'Escalate to the CFO and account executive, request a call within 48 hours and prepare a credit-hold recommendation.', action: 'Executive escalation', rootCause: 'Customer cash constraints; no response to standard collections.',
      findings: ['Largest overdue invoice in group', 'No payment or dispute', '3 dunning letters ignored'],
      extraLabel: 'Days past due', extraValue: '105 days',
      evidence: [
        { label: 'Overdue amount', value: '$245,000.00', tone: '', icon: 'receipt' },
        { label: 'Days past due', value: '105 days', tone: 'red', icon: 'clock' },
        { label: 'Payments received', value: '$0.00', tone: 'red', icon: 'banknote' },
        { label: 'Dispute', value: 'None', tone: 'green', icon: 'message-square' },
        { label: 'Last contact', value: '2026-08-30 · letter', tone: 'amber', icon: 'mail' },
        { label: 'Credit limit', value: '$300,000 · 82% used', tone: 'red', icon: 'gauge' }
      ],
      records: [
        { doc: 'Open invoice', ref: '9002711', amount: '$245,000.00', status: 'Overdue', tone: 'red' },
        { doc: 'Dunning history', ref: 'DUN-3', amount: '3 letters', status: 'Ignored', tone: 'red' },
        { doc: 'Credit profile', ref: 'C-20071', amount: '$300,000 limit', status: '82% used', tone: 'red' }
      ],
      steps: [
        { title: 'Read collections queue', tool: 'SAP FI-AR', detail: 'Loaded invoice 9002711 from the high-value rule.', result: '$245,000 · 105 days' },
        { title: 'Review account exposure', tool: 'Credit management', detail: 'Checked limit utilisation and payment history.', result: '82% of credit limit used' },
        { title: 'Assess escalation path', tool: 'Outreach planner', detail: 'Compared executive escalation with standard dunning.', result: 'CFO escalation recommended' },
        { title: 'Draft executive brief', tool: 'Message composer', detail: 'Prepared a concise escalation brief and call request.', result: 'Escalation drafted' }
      ],
      draft: 'Subject: Urgent — $245,000 overdue on invoice 9002711\n\nDear Orion Industrial,\n\nInvoice 9002711 for $245,000.00 has been overdue since 8 July 2026. We have sent three dunning letters and received no payment or response.\n\nWe are escalating this account to our CFO and your account executive. Please arrange a call within 48 hours to discuss payment or a secured plan. Until the balance is resolved, the account is at risk of credit hold.\n\nKind regards,\nDaniel Okafor\nAccounts Receivable'
    },
    {
      id: 'COL-4106', title: 'Dunning exhausted at level 4', vendor: 'Kestrel Design Studio', vendorId: 'C-20775',
      entity: '1000', type: 'Dunning exhausted', po: 'COL-1006', invoice: '9002604', gr: 'DUN-4',
      amount: 18900, amountUsd: 18900, currency: 'USD', invoiceDate: '2026-05-12', dueDate: '2026-06-11',
      ageDays: 120, risk: 'High', confidence: 82, owner: 'Daniel Okafor',
      summary: 'All four dunning levels are complete and the customer has not responded. The invoice is a candidate for external collections or write-off review.',
      recommendation: 'Send a final demand with a 10-day deadline and prepare the external collections referral pack.', action: 'Final demand before referral', rootCause: 'Customer has stopped trading correspondence after dunning level 3.',
      findings: ['Dunning level 4 complete', 'No response in 60 days', 'Small balance · referral threshold met'],
      extraLabel: 'Days past due', extraValue: '120 days',
      evidence: [
        { label: 'Overdue amount', value: '$18,900.00', tone: '', icon: 'receipt' },
        { label: 'Days past due', value: '120 days', tone: 'red', icon: 'clock' },
        { label: 'Dunning level', value: '4 · exhausted', tone: 'red', icon: 'bell-off' },
        { label: 'Last response', value: '2026-07-18', tone: 'amber', icon: 'mail' },
        { label: 'Referral threshold', value: 'Met', tone: 'red', icon: 'gavel' },
        { label: 'Dispute', value: 'None', tone: 'green', icon: 'message-square' }
      ],
      records: [
        { doc: 'Open invoice', ref: '9002604', amount: '$18,900.00', status: 'Overdue', tone: 'red' },
        { doc: 'Dunning history', ref: 'DUN-4', amount: '4 levels', status: 'Exhausted', tone: 'red' },
        { doc: 'Contact log', ref: 'COL-1006', amount: 'No reply', status: 'Silent', tone: 'amber' }
      ],
      steps: [
        { title: 'Read collections queue', tool: 'SAP FI-AR', detail: 'Loaded invoice 9002604 from the dunning-exhausted rule.', result: '120 days · level 4' },
        { title: 'Review dunning trail', tool: 'Collections history', detail: 'Confirmed all four letters were sent and delivered.', result: 'No customer response' },
        { title: 'Assess referral criteria', tool: 'Risk model', detail: 'Compared balance with external referral thresholds.', result: 'Referral threshold met' },
        { title: 'Draft final demand', tool: 'Message composer', detail: 'Prepared final demand and referral pack outline.', result: 'Final demand drafted' }
      ],
      draft: 'Subject: Final demand — invoice 9002604 for $18,900.00\n\nDear Kestrel Design Studio,\n\nInvoice 9002604 for $18,900.00 is 120 days overdue. We have completed all four dunning levels without response.\n\nThis is a final demand. Please pay the full balance within 10 days. If payment is not received, we will refer the account to external collections and suspend future credit terms.\n\nKind regards,\nDaniel Okafor\nAccounts Receivable'
    },
    {
      id: 'COL-4107', title: 'Payment plan installment missed', vendor: 'Harbor Point Retail', vendorId: 'C-20452',
      entity: '1000', type: 'Payment plan', po: 'COL-1007', invoice: '9003099', gr: 'DUN-2',
      amount: 32500, amountUsd: 32500, currency: 'USD', invoiceDate: '2026-08-15', dueDate: '2026-09-14',
      ageDays: 55, risk: 'Medium', confidence: 90, owner: 'Renee Alvarez',
      summary: 'Customer is on an approved three-installment plan but missed the second payment. The plan remains active and the first installment was paid on time.',
      recommendation: 'Send a plan reminder with a seven-day grace period and confirm whether the customer needs a revised schedule.', action: 'Send plan reminder', rootCause: 'Second installment missed; no customer explanation on file.',
      findings: ['Installment 1 paid on time', 'Installment 2 missed by 6 days', 'Plan still active'],
      extraLabel: 'Days past due', extraValue: '55 days',
      evidence: [
        { label: 'Plan balance', value: '$32,500.00', tone: '', icon: 'receipt' },
        { label: 'Installments', value: '3 × $16,250', tone: 'cyan', icon: 'list-ordered' },
        { label: 'Paid', value: '1 of 3 · on time', tone: 'green', icon: 'check-check' },
        { label: 'Missed', value: 'Installment 2 · 6 days', tone: 'amber', icon: 'calendar-x' },
        { label: 'Grace period', value: '7 days', tone: 'cyan', icon: 'timer' },
        { label: 'Plan status', value: 'Active', tone: 'green', icon: 'file-check-2' }
      ],
      records: [
        { doc: 'Open invoice', ref: '9003099', amount: '$32,500.00', status: 'On plan', tone: 'amber' },
        { doc: 'Payment plan', ref: 'PLAN-2210', amount: '3 installments', status: 'Active', tone: 'green' },
        { doc: 'Installment', ref: 'INST-2', amount: '$16,250.00', status: 'Missed', tone: 'red' }
      ],
      steps: [
        { title: 'Read collections queue', tool: 'SAP FI-AR', detail: 'Loaded invoice 9003099 from the payment-plan rule.', result: 'Installment 2 missed' },
        { title: 'Review plan performance', tool: 'Collections history', detail: 'Checked installment dates, amounts and payment record.', result: '1 paid · 1 missed · plan active' },
        { title: 'Assess customer intent', tool: 'Outreach planner', detail: 'Compared the gentle reminder with plan cancellation.', result: 'Reminder with grace period' },
        { title: 'Draft plan reminder', tool: 'Message composer', detail: 'Prepared a supportive reminder with a revised-date option.', result: 'Reminder drafted' }
      ],
      draft: 'Subject: Payment plan reminder — invoice 9003099\n\nDear Harbor Point Retail,\n\nThe second installment of $16,250.00 on your payment plan for invoice 9003099 was due on 3 November 2026 and has not been received. The plan remains active, and we can offer a seven-day grace period.\n\nPlease confirm when the installment will be paid, or let us know if you need to revise the remaining schedule. We would like to keep the plan in place.\n\nKind regards,\nRenee Alvarez\nAccounts Receivable'
    },
    {
      id: 'COL-4108', title: 'Credit hold account owes CA$67,300', vendor: 'Meridian Supply Co', vendorId: 'C-30788',
      entity: '2000', type: 'Credit hold', po: 'COL-1008', invoice: 'CA-88214', gr: 'DUN-3',
      amount: 67300, amountUsd: 49300, currency: 'CAD', invoiceDate: '2026-07-27', dueDate: '2026-08-26',
      ageDays: 73, risk: 'Medium', confidence: 86, owner: 'Sofia Tremblay',
      summary: 'Account is on credit hold with new orders blocked. The customer has not responded to the hold notice and the overdue balance remains unchanged.',
      recommendation: 'Send a credit-hold reminder with the exact clearance amount and a 10-day payment deadline.', action: 'Send credit-hold reminder', rootCause: 'Customer exceeded credit exposure and did not respond to the hold notice.',
      findings: ['New orders blocked', 'Balance unchanged for 30 days', 'No payment plan'],
      extraLabel: 'Days past due', extraValue: '73 days',
      evidence: [
        { label: 'Overdue amount', value: 'CA$67,300.00', tone: '', icon: 'receipt' },
        { label: 'Credit status', value: 'Hold · orders blocked', tone: 'red', icon: 'lock' },
        { label: 'Days past due', value: '73 days', tone: 'red', icon: 'clock' },
        { label: 'Last payment', value: '2026-09-28', tone: 'amber', icon: 'banknote' },
        { label: 'Hold notice', value: 'Sent · no response', tone: 'red', icon: 'mail-x' },
        { label: 'Cleared amount', value: 'CA$67,300 required', tone: 'cyan', icon: 'wallet' }
      ],
      records: [
        { doc: 'Open invoice', ref: 'CA-88214', amount: 'CA$67,300.00', status: 'Overdue', tone: 'red' },
        { doc: 'Credit master', ref: 'C-30788', amount: 'Hold', status: 'Blocked', tone: 'red' },
        { doc: 'Dunning history', ref: 'DUN-3', amount: '3 letters', status: 'Sent', tone: 'amber' }
      ],
      steps: [
        { title: 'Read collections queue', tool: 'SAP FI-AR', detail: 'Loaded invoice CA-88214 from the credit-hold rule.', result: '73 days overdue · hold active' },
        { title: 'Review credit status', tool: 'Credit management', detail: 'Checked exposure, hold date and order block.', result: 'New orders blocked' },
        { title: 'Assess clearance path', tool: 'Outreach planner', detail: 'Calculated the amount needed to release the hold.', result: 'Full CA$67,300 clearance' },
        { title: 'Draft hold reminder', tool: 'Message composer', detail: 'Prepared a customer reminder with clearance steps.', result: 'Hold reminder drafted' }
      ],
      draft: 'Subject: Credit hold on your account — CA$67,300 outstanding\n\nDear Meridian Supply Co,\n\nYour account is currently on credit hold and new orders are blocked because invoice CA-88214 for CA$67,300.00 is 73 days overdue.\n\nPlease pay CA$67,300.00 within 10 days to clear the hold and restore normal ordering. If you need a payment plan, contact us immediately so we can review the account before the deadline.\n\nKind regards,\nSofia Tremblay\nAccounts Receivable'
    },
    {
      id: 'COL-4109', title: 'Second broken promise on £91,200 balance', vendor: 'Westgate Logistics Ltd', vendorId: 'C-30288',
      entity: '3000', type: 'Broken promise', po: 'COL-1009', invoice: 'UK-44120', gr: 'DUN-4',
      amount: 91200, amountUsd: 115900, currency: 'GBP', invoiceDate: '2026-08-11', dueDate: '2026-09-10',
      ageDays: 60, risk: 'High', confidence: 89, owner: 'Amelia Clarke',
      summary: 'Customer has broken two payment commitments in six weeks. Both promises were recorded by email; no payment has been received.',
      recommendation: 'Escalate to the finance director, suspend further promises and set a 48-hour payment deadline with credit-hold notice.', action: 'Escalate and set deadline', rootCause: 'Repeated promise-to-pay behaviour without any cash received.',
      findings: ['2 promises broken in 6 weeks', '£0 received against invoice', 'Dunning level 4 reached'],
      extraLabel: 'Days past due', extraValue: '60 days',
      evidence: [
        { label: 'Overdue amount', value: '£91,200.00', tone: '', icon: 'receipt' },
        { label: 'Promises broken', value: '2 · both by email', tone: 'red', icon: 'calendar-x' },
        { label: 'Cash received', value: '£0.00', tone: 'red', icon: 'banknote' },
        { label: 'Days past due', value: '60 days', tone: 'red', icon: 'clock' },
        { label: 'Dunning level', value: '4 · exhausted', tone: 'red', icon: 'bell-off' },
        { label: 'Account owner', value: 'Finance director', tone: 'amber', icon: 'user-check' }
      ],
      records: [
        { doc: 'Open invoice', ref: 'UK-44120', amount: '£91,200.00', status: 'Overdue', tone: 'red' },
        { doc: 'Promise to pay', ref: 'PTP-6091', amount: '£91,200.00', status: 'Broken ×2', tone: 'red' },
        { doc: 'Dunning history', ref: 'DUN-4', amount: '4 letters', status: 'Exhausted', tone: 'amber' }
      ],
      steps: [
        { title: 'Read collections queue', tool: 'SAP FI-AR', detail: 'Loaded invoice UK-44120 from the repeated broken-promise rule.', result: '2 promises · 60 days overdue' },
        { title: 'Review commitment history', tool: 'Collections history', detail: 'Retrieved both promise emails and payment records.', result: 'No cash received' },
        { title: 'Assess escalation options', tool: 'Risk model', detail: 'Weighed further promises against credit-hold escalation.', result: 'Escalation · 48-hour deadline' },
        { title: 'Draft escalation email', tool: 'Message composer', detail: 'Prepared a finance-director escalation with deadline.', result: 'Escalation drafted' }
      ],
      draft: 'Subject: Escalation — invoice UK-44120, two payment commitments missed\n\nDear Westgate Logistics Ltd,\n\nInvoice UK-44120 for £91,200.00 is 60 days overdue. Your team has committed to payment twice and neither commitment was met. No funds have been received.\n\nWe are escalating the account to our finance director. Please pay the full balance within 48 hours or contact us immediately with a secured payment plan. Without a response, we will place the account on credit hold and review further recovery options.\n\nKind regards,\nAmelia Clarke\nAccounts Receivable'
    },
    {
      id: 'COL-4110', title: 'First reminder on $9,450 balance', vendor: 'Maple & Main', vendorId: 'C-20990',
      entity: '1000', type: 'No contact', po: 'COL-1010', invoice: '9003340', gr: 'DUN-1',
      amount: 9450, amountUsd: 9450, currency: 'USD', invoiceDate: '2026-09-08', dueDate: '2026-10-08',
      ageDays: 31, risk: 'Low', confidence: 94, owner: 'Marcus Bell',
      summary: 'Invoice is 31 days overdue and no reminder has been sent. The customer has a clean payment history and no disputes.',
      recommendation: 'Send a standard first reminder with the invoice copy and payment link.', action: 'Send first reminder', rootCause: 'Invoice simply missed; customer has a clean payment record.',
      findings: ['No prior reminders', 'Clean 3-year payment history', 'No dispute'],
      extraLabel: 'Days past due', extraValue: '31 days',
      evidence: [
        { label: 'Overdue amount', value: '$9,450.00', tone: '', icon: 'receipt' },
        { label: 'Days past due', value: '31 days', tone: 'amber', icon: 'clock' },
        { label: 'Dunning level', value: '1 · first reminder', tone: 'cyan', icon: 'bell' },
        { label: 'Payment history', value: 'Clean · 3 years', tone: 'green', icon: 'history' },
        { label: 'Dispute', value: 'None', tone: 'green', icon: 'message-square' },
        { label: 'Contact', value: 'ap@mapleandmain.com', tone: 'green', icon: 'mail' }
      ],
      records: [
        { doc: 'Open invoice', ref: '9003340', amount: '$9,450.00', status: 'Overdue', tone: 'amber' },
        { doc: 'Dunning history', ref: 'DUN-1', amount: 'Not sent', status: 'Pending', tone: 'amber' },
        { doc: 'Customer master', ref: 'C-20990', amount: '$9,450.00', status: 'Active', tone: 'green' }
      ],
      steps: [
        { title: 'Read collections queue', tool: 'SAP FI-AR', detail: 'Loaded invoice 9003340 from the no-contact rule.', result: '31 days overdue · no reminder' },
        { title: 'Review payment history', tool: 'AR ledger', detail: 'Checked prior payments and disputes for the customer.', result: 'Clean history · no dispute' },
        { title: 'Select outreach tone', tool: 'Outreach planner', detail: 'Chose a standard first reminder for a low-risk account.', result: 'Standard reminder approved' },
        { title: 'Draft reminder', tool: 'Message composer', detail: 'Prepared a friendly first reminder with payment details.', result: 'Reminder drafted' }
      ],
      draft: 'Subject: Friendly reminder — invoice 9003340 for $9,450.00\n\nDear Maple & Main,\n\nOur records show that invoice 9003340 for $9,450.00 was due on 8 October 2026. We have not yet received payment and wanted to send a friendly reminder.\n\nA copy of the invoice and payment details are attached. If payment has already been sent, please disregard this note and share the remittance so we can apply it.\n\nKind regards,\nMarcus Bell\nAccounts Receivable'
    },
    {
      id: 'COL-4111', title: 'Discount dispute leaves $15,800 open', vendor: 'Northline Traders', vendorId: 'C-20130',
      entity: '1000', type: 'Partial payment', po: 'COL-1011', invoice: '9003260', gr: 'DUN-2',
      amount: 15800, amountUsd: 15800, currency: 'USD', invoiceDate: '2026-08-28', dueDate: '2026-09-27',
      ageDays: 42, risk: 'Medium', confidence: 83, owner: 'Renee Alvarez',
      summary: 'Customer deducted a 2% early-payment discount that was not offered on this invoice. The balance is 42 days overdue.',
      recommendation: 'Send a deduction explanation, request the missing $15,800 and offer to review the discount terms.', action: 'Request deduction support', rootCause: 'Customer applied a discount that is not part of the invoice terms.',
      findings: ['2% discount taken · $1,600', 'Discount not on invoice', 'No credit note requested'],
      extraLabel: 'Days past due', extraValue: '42 days',
      evidence: [
        { label: 'Overdue amount', value: '$15,800.00', tone: '', icon: 'receipt' },
        { label: 'Original invoice', value: '$17,400.00', tone: 'green', icon: 'file-text' },
        { label: 'Deduction', value: '$1,600.00 · 9.2%', tone: 'red', icon: 'percent' },
        { label: 'Discount terms', value: 'Not offered', tone: 'red', icon: 'file-x-2' },
        { label: 'Days past due', value: '42 days', tone: 'amber', icon: 'clock' },
        { label: 'Payment history', value: '1 prior deduction', tone: 'amber', icon: 'history' }
      ],
      records: [
        { doc: 'Open invoice', ref: '9003260', amount: '$15,800.00', status: 'Part paid', tone: 'amber' },
        { doc: 'Remittance', ref: 'RA-99120', amount: '$15,800.00', status: 'Deduction', tone: 'red' },
        { doc: 'Invoice terms', ref: 'NET30', amount: 'No discount', status: 'Standard', tone: 'green' }
      ],
      steps: [
        { title: 'Read collections queue', tool: 'SAP FI-AR', detail: 'Loaded invoice 9003260 from the deduction rule.', result: '$1,600 deduction identified' },
        { title: 'Validate discount terms', tool: 'Contract lookup', detail: 'Checked invoice terms and prior discount agreements.', result: 'No discount offered' },
        { title: 'Assess deduction validity', tool: 'Outreach planner', detail: 'Compared the claim with customer history and credit notes.', result: 'Deduction unsupported' },
        { title: 'Draft deduction query', tool: 'Message composer', detail: 'Prepared a request for discount support and payment.', result: 'Deduction query drafted' }
      ],
      draft: 'Subject: Invoice 9003260 — discount deduction requires support\n\nDear Northline Traders,\n\nThank you for the recent payment against invoice 9003260. Your remittance includes a $1,600.00 early-payment discount, but this invoice was issued on standard net-30 terms without a discount offer.\n\nPlease send the agreement supporting the deduction or pay the remaining $15,800.00 within 10 days. If the terms were changed by a separate agreement, we will review and update the account.\n\nKind regards,\nRenee Alvarez\nAccounts Receivable'
    },
    {
      id: 'COL-4112', title: 'Quality complaint disputes €54,700', vendor: 'Alpine Interiors GmbH', vendorId: 'C-40668',
      entity: '4000', type: 'Disputed invoice', po: 'COL-1012', invoice: 'DE-99120', gr: 'DUN-2',
      amount: 54700, amountUsd: 59076, currency: 'EUR', invoiceDate: '2026-08-04', dueDate: '2026-09-03',
      ageDays: 66, risk: 'High', confidence: 76, owner: 'Lena Hoffmann',
      summary: 'Customer claims defective materials and has withheld the full invoice. No quality case or credit memo is open in SAP.',
      recommendation: 'Pause dunning, open a quality complaint and route to operations for inspection before any collection action.', action: 'Pause dunning · quality review', rootCause: 'Customer quality complaint not logged in the SAP quality or dispute workflow.',
      findings: ['Full invoice withheld', 'No quality case in SAP', 'Dunning level 2 active'],
      extraLabel: 'Days past due', extraValue: '66 days',
      evidence: [
        { label: 'Overdue amount', value: '€54,700.00', tone: '', icon: 'receipt' },
        { label: 'Dispute', value: 'Quality complaint', tone: 'red', icon: 'message-square-warning' },
        { label: 'Quality case', value: 'Not opened', tone: 'red', icon: 'folder-x' },
        { label: 'Dunning', value: 'Active · level 2', tone: 'amber', icon: 'bell-ring' },
        { label: 'Last contact', value: '2026-10-30 · email', tone: 'amber', icon: 'mail' },
        { label: 'Account manager', value: 'M. Weber', tone: 'cyan', icon: 'user-check' }
      ],
      records: [
        { doc: 'Open invoice', ref: 'DE-99120', amount: '€54,700.00', status: 'Disputed', tone: 'red' },
        { doc: 'Quality complaint', ref: 'QC-4421', amount: '€54,700.00', status: 'Not opened', tone: 'red' },
        { doc: 'Dunning history', ref: 'DUN-2', amount: '2 letters', status: 'Active', tone: 'amber' }
      ],
      steps: [
        { title: 'Read collections queue', tool: 'SAP FI-AR', detail: 'Loaded invoice DE-99120 from the dispute keyword rule.', result: 'Quality complaint raised' },
        { title: 'Check quality records', tool: 'Quality management', detail: 'Searched for inspection, return or credit records.', result: 'No quality case exists' },
        { title: 'Assess collection risk', tool: 'Risk model', detail: 'Weighed dunning against relationship and quality risk.', result: 'Pause dunning · inspect first' },
        { title: 'Draft internal routing', tool: 'Outreach planner', detail: 'Prepared quality case and account manager task.', result: 'Quality routing drafted' }
      ],
      draft: 'Subject: Invoice DE-99120 — quality review and dunning pause\n\nDear Alpine Interiors GmbH,\n\nWe understand you have concerns about the materials supplied against invoice DE-99120 for €54,700.00. We have paused dunning while our operations team reviews the quality complaint with your account manager, Martin Weber.\n\nWe will arrange an inspection and confirm the validated amount or any credit within seven business days. Please share the affected batch details and photos to help us resolve this quickly.\n\nKind regards,\nLena Hoffmann\nAccounts Receivable'
    },
    {
      id: 'COL-4113', title: 'Pre-legal account at 135 days', vendor: 'Pacific Rim Imports', vendorId: 'C-50330',
      entity: '5000', type: 'Dunning exhausted', po: 'COL-1013', invoice: 'SG-55120', gr: 'DUN-4',
      amount: 112400, amountUsd: 83500, currency: 'SGD', invoiceDate: '2026-05-28', dueDate: '2026-06-27',
      ageDays: 135, risk: 'High', confidence: 88, owner: 'Wei Ling Tan',
      summary: 'Account has completed dunning and is ready for legal referral. Customer has made one small payment and then stopped responding.',
      recommendation: 'Send the final legal demand with a 14-day deadline and prepare the referral pack for external counsel.', action: 'Final demand · legal referral', rootCause: 'Customer stopped paying after a small goodwill instalment.',
      findings: ['Dunning level 4 complete', 'One partial payment then silence', 'Legal referral threshold met'],
      extraLabel: 'Days past due', extraValue: '135 days',
      evidence: [
        { label: 'Overdue amount', value: 'S$112,400.00', tone: '', icon: 'receipt' },
        { label: 'Days past due', value: '135 days', tone: 'red', icon: 'clock' },
        { label: 'Dunning', value: 'Level 4 · exhausted', tone: 'red', icon: 'bell-off' },
        { label: 'Partial payment', value: 'S$8,000 · 2026-07-15', tone: 'amber', icon: 'banknote' },
        { label: 'Legal threshold', value: 'Met', tone: 'red', icon: 'gavel' },
        { label: 'Last contact', value: '2026-08-02 · email', tone: 'red', icon: 'mail-x' }
      ],
      records: [
        { doc: 'Open invoice', ref: 'SG-55120', amount: 'S$112,400.00', status: 'Overdue', tone: 'red' },
        { doc: 'Dunning history', ref: 'DUN-4', amount: '4 letters', status: 'Exhausted', tone: 'red' },
        { doc: 'Legal review', ref: 'LEG-8810', amount: 'S$112,400.00', status: 'Ready', tone: 'amber' }
      ],
      steps: [
        { title: 'Read collections queue', tool: 'SAP FI-AR', detail: 'Loaded invoice SG-55120 from the dunning-exhausted rule.', result: '135 days · legal threshold met' },
        { title: 'Review dunning and payments', tool: 'Collections history', detail: 'Checked all letters, calls and the partial payment.', result: 'One payment · then silence' },
        { title: 'Confirm referral readiness', tool: 'Risk model', detail: 'Validated legal criteria and outstanding documentation.', result: 'Referral pack ready' },
        { title: 'Draft legal demand', tool: 'Message composer', detail: 'Prepared a final demand with a 14-day deadline.', result: 'Legal demand drafted' }
      ],
      draft: 'Subject: Final legal demand — invoice SG-55120 for S$112,400.00\n\nDear Pacific Rim Imports,\n\nInvoice SG-55120 for S$112,400.00 is 135 days overdue. Despite four dunning letters and a partial payment of S$8,000.00 in July, the balance remains outstanding and your team has stopped responding.\n\nThis is a final legal demand. Please pay S$112,400.00 within 14 days. If payment is not received, we will refer the account to external counsel without further notice.\n\nKind regards,\nWei Ling Tan\nAccounts Receivable'
    },
    {
      id: 'COL-4114', title: 'Restructuring plan needs revision', vendor: 'Crescent Brands GmbH', vendorId: 'C-40551',
      entity: '4000', type: 'Payment plan', po: 'COL-1014', invoice: 'DE-98440', gr: 'DUN-2',
      amount: 78900, amountUsd: 85212, currency: 'EUR', invoiceDate: '2026-07-12', dueDate: '2026-08-11',
      ageDays: 88, risk: 'Medium', confidence: 91, owner: 'Lena Hoffmann',
      summary: 'Customer is on a restructuring plan but has requested a longer schedule. Two of five installments have been paid on time.',
      recommendation: 'Offer a revised six-month plan with a modest upfront payment and document the new schedule.', action: 'Offer revised plan', rootCause: 'Customer requested plan extension due to a restructuring process.',
      findings: ['2 of 5 installments paid', 'Customer requested extension', 'No security provided yet'],
      extraLabel: 'Days past due', extraValue: '88 days',
      evidence: [
        { label: 'Plan balance', value: '€78,900.00', tone: '', icon: 'receipt' },
        { label: 'Installments paid', value: '2 of 5 · on time', tone: 'green', icon: 'check-check' },
        { label: 'Extension request', value: 'Received 2026-11-03', tone: 'amber', icon: 'file-clock' },
        { label: 'Proposed schedule', value: '6 months', tone: 'cyan', icon: 'calendar' },
        { label: 'Upfront payment', value: '€8,000 proposed', tone: 'amber', icon: 'wallet' },
        { label: 'Security', value: 'Not provided', tone: 'red', icon: 'shield-question' }
      ],
      records: [
        { doc: 'Open invoice', ref: 'DE-98440', amount: '€78,900.00', status: 'On plan', tone: 'amber' },
        { doc: 'Payment plan', ref: 'PLAN-9012', amount: '5 installments', status: 'Revision needed', tone: 'amber' },
        { doc: 'Customer request', ref: 'EXT-2201', amount: '€78,900.00', status: 'Pending', tone: 'amber' }
      ],
      steps: [
        { title: 'Read collections queue', tool: 'SAP FI-AR', detail: 'Loaded invoice DE-98440 from the payment-plan rule.', result: 'Extension request received' },
        { title: 'Review plan performance', tool: 'Collections history', detail: 'Checked installments, payment dates and customer request.', result: '2 of 5 paid on time' },
        { title: 'Model revised schedule', tool: 'Outreach planner', detail: 'Calculated a six-month schedule with an upfront payment.', result: 'Revised plan drafted' },
        { title: 'Draft plan proposal', tool: 'Message composer', detail: 'Prepared a customer email documenting the new terms.', result: 'Plan proposal drafted' }
      ],
      draft: 'Subject: Revised payment plan for invoice DE-98440\n\nDear Crescent Brands GmbH,\n\nThank you for your request to extend the payment plan on invoice DE-98440. You have paid two of the five installments on time, and we would like to support the restructuring process.\n\nWe propose a six-month plan with an upfront payment of €8,000.00 and the remaining €70,900.00 spread evenly across six installments. Please confirm the schedule within five business days so we can document the revised terms and keep the account in good standing.\n\nKind regards,\nLena Hoffmann\nAccounts Receivable'
    }
  ]
};
