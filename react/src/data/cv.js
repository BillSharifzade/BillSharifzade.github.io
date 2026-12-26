import { cvContacts } from './contacts.js'
import { MINTAKA } from './mintaka.js'

export const profile = {
  name: 'Sharifzoda Bilol',
  role: 'Backend Architect · Founder of Mintaka',
  summary:
    'Backend architect with deep expertise in systems engineering across fintech, high-load platforms, ' +
    'and applied AI. I build robust, maintainable, and efficient solutions, with a focus on low-level ' +
    'programming, ML, blockchain, and architecting large-scale systems from scratch.',
  contacts: cvContacts,
}

export function contactLine(c) {
  return c.bare ? c.value : `${c.label}: ${c.value}`
}

export const skills = [
  { cat: 'Python', list: 'NumPy/Pandas, Django & FastAPI, TensorFlow' },
  { cat: 'Web', list: 'React & React Native, TypeScript, Next.js' },
  { cat: 'Low-level', list: 'C (OpenGL, Vulkan), Zig, Assembly' },
  { cat: 'Linux', list: 'Arch/Gentoo/Kali, Kernel/Systemd/Syscalls, Unix Philosophy' },
  { cat: 'Rust', list: 'Axum, Actix, Tauri, Ratatui, Tokio' },
  { cat: 'Go', list: 'Chi, pgx, service APIs' },
  { cat: 'Security & Crypto', list: 'AppSec, Cryptography, Network Security' },
  { cat: 'Performance', list: 'Grafana k6, load testing, production benchmarking' },
]

export const experience = [
  {
    title: 'Head of Software Department',
    company: 'Azal Telecommunications',
    date: 'January 2026 - Present',
    type: 'Leadership',
    desc: 'Leading technical enablement and architecture for enterprise and government-scale systems, from corporate training to designing large-scale software from the ground up.',
    summary: 'Leading a department showed me that architecture is as much about people as about systems. Training teams, auditing mission-critical software and aligning stakeholders across borders sharpened how I explain hard technical decisions and back them with evidence.',
    bullets: [
      ['Corporate training:', 'Deliver corporate training on Unix philosophy, cybersecurity, and IT fundamentals across internal teams.'],
      ['Architecture:', 'Design and architect large-scale software systems, author technical specifications, and audit closed, mission-critical software.'],
      ['International reach:', 'Lead international meetings for B2G and B2B systems, aligning stakeholders across organizations.'],
    ],
  },
  {
    title: 'Founder',
    company: 'Mintaka',
    // The company's own site, linked from its name (site only: the exports
    // pick their fields in scripts/cv-json.mjs).
    site: MINTAKA.studio,
    date: 'December 2025 - Present',
    type: 'Founder',
    desc: 'Founded and lead a software company building efficient, reliable, and secure solutions with polished UI/UX for B2C, B2B, and B2G across platforms, systems, and SaaS.',
    summary: 'Founding Mintaka made me answerable for every layer at once: architecture, delivery, clients and the team. It turned performance work into a discipline of measuring before changing anything, and taught me that building engineers matters as much as building software.',
    bullets: [
      ['Performance engineering:', 'Rebuilt the platform of the state-owned enterprise Smart City (dsc.tj) from WordPress and PHP to Python and FastAPI, improving latency and throughput 50–70× — every change load-tested against production with Grafana k6.'],
      ['Constrained environments:', 'Optimized architecture, payload sizes, and network behaviour for low-end Android devices and the unstable, low-bandwidth connections common across the region.'],
      ['Product breadth:', 'Deliver end-to-end software across platforms, systems, and SaaS for B2C, B2B, and B2G clients.'],
      ['Leadership:', 'Built the practices for communicating with business and government stakeholders, dividing work across the team, and raising every engineer’s technical level.'],
    ],
  },
  {
    title: 'Backend Architect',
    company: 'Koinoti Nav',
    site: 'https://kit.tj/',
    date: 'October 2025 - Present',
    type: 'Engineering',
    desc: 'Build performant, secure, and scalable software with Rust and Next.js. Design high-load architectures for modern systems.',
    summary: 'Designing high-load systems around real enterprise processes showed me how much value well-built automation unlocks. Shipping a hardened Linux distribution deepened my conviction that security starts at the kernel, not at the firewall.',
    bullets: [
      ['Business automation:', 'Built 10+ large-scale systems automating core business processes for enterprise clients, reducing manual work by up to 80%.'],
      ['HR automation:', 'Led end-to-end optimization of the hiring platform, automating pipelines with AI-driven screening and onboarding flows that reduced hiring time from days to hours.'],
      ['Secure platforms:', 'Engineered a closed, security-first Linux distribution with a custom kernel for enterprise partners, giving them full control over their trusted computing base.'],
    ],
  },
  {
    title: 'Software Engineer',
    company: 'Milli Eats',
    date: 'June 2025 - January 2026',
    desc: 'Built a cross-platform mobile delivery app on a three-sided marketplace architecture (customer, courier, vendor), focused on performance and scalability.',
    summary: 'A three-sided marketplace taught me to think in real time, with customers, couriers and vendors all waiting on the same data. It made me fluent in designing for latency, unreliable mobile networks and native platforms together.',
    bullets: [
      ['High-load design:', 'Delivered a secure, high-performance architecture that improved delivery speeds by over 70% versus the prior system.'],
      ['Realtime stack:', 'Implemented GPS tracking and real-time update services with first-class native support on iOS and Android.'],
    ],
  },
  {
    title: 'Technical Instructor',
    company: 'TechnoHub',
    site: 'https://technohub.tj/',
    date: 'January 2025 - February 2026',
    desc: 'Taught programming, trained corporate teams, and developed software projects for enterprise clients.',
    summary: 'Teaching everything from Assembly to AI forced me to explain fundamentals precisely, and that precision now shapes how I write code and documentation. Training corporate teams showed me how technology actually changes the way an organisation works.',
    bullets: [
      ['Curriculum leadership:', 'Mentored cohorts across Python, JavaScript, C, Ruby, and Assembly, from beginner through advanced levels.'],
      ['Enterprise enablement:', 'Trained 55 Group, TGEM, Avesto, Koinoti Nav, and others to embed AI tooling into daily operations.'],
      ['Community impact:', 'Delivered presentations and events covering cybersecurity, AI, engineering, and IT essentials.'],
    ],
  },
  {
    title: 'AI Specialist',
    company: 'TAG Marketeer Agency',
    site: 'https://tag.tj/',
    date: 'February 2025 - March 2025',
    desc: 'Implemented AI solutions and automated marketing workflows, optimizing business processes through intelligent automation.',
    summary: 'Turning months of manual work into a single day showed me how quickly well-aimed automation pays for itself. It grounded my AI work in measurable business outcomes rather than demos.',
    bullets: [
      ['Data intelligence:', 'Built an AI product that analyzes large datasets into statistical, analytical, and predictive dashboards — replacing weekly manual reporting with live views and cutting reporting-to-decision time ~100×.'],
      ['Throughput gains:', 'Reduced multi-month manual workflows to a single day through targeted automation.'],
    ],
  },
  {
    title: 'Founder',
    company: 'Founders School Bootcamp',
    date: 'Autumn 2024 - Winter 2024',
    desc: 'Developed a startup concept, networked with industry experts, and gained entrepreneurial experience in tech innovation.',
    summary: 'A product that never launched still taught me more than many that did: how markets, persuasion and management really work. I left with a founder\'s resilience and lasting lessons from the mentors I worked with.',
    bullets: [
      ['Resilience:', 'Although the product never launched, turned the experience into deep lessons across social engineering, marketing, and business management.'],
      ['Leadership growth:', 'Strengthened leadership, negotiation, and networking skills while collaborating with influential mentors.'],
    ],
  },
  {
    title: 'Crypto Analyst',
    company: 'International Transactions',
    date: 'June 2023 - August 2023',
    desc: 'Processed and analyzed cryptocurrency transactions between various countries and Tajikistan, identifying financial patterns.',
    summary: 'Analysing cross-border crypto flows trained my eye for patterns in noisy financial data. It gave me a working understanding of blockchain systems from the transaction level up.',
    bullets: [
      ['Blockchain insight:', 'Developed a nuanced understanding of blockchain architecture and trading ecosystems.'],
      ['Pattern discovery:', 'Identified actionable trading patterns to guide cross-border transaction strategies.'],
    ],
  },
  {
    title: 'Financial Automation Developer',
    company: 'Micro-Credit Organization',
    date: 'June 2020 - November 2026',
    desc: 'Developed financial workflow automation systems, maintained existing infrastructure, and optimized operational processes.',
    summary: 'Years of automating a regulated financial business taught me that correctness and auditability come first. Writing scoring models and reports that auditors rely on made me careful, exact and pragmatic.',
    bullets: [
      ['Scoring models:', 'Authored 15+ mathematical formulas powering a robust, secure microcredit evaluation engine.'],
      ['Regulatory reporting:', 'Delivered automated reporting and analytics that satisfy stringent audit requirements, cutting regulatory report preparation ~1000× — from multi-day manual compilation to minutes.'],
    ],
  },
]

export function dateLine(exp) {
  return exp.type ? `${exp.date} · ${exp.type}` : exp.date
}

// Ordered by impact: revenue and users first.
export const projects = [
  {
    name: 'Competency Matrix Platform',
    href: 'https://github.com/BillSharifzade/HR_Progress',
    repo: 'HR_Progress',
    cover: 'hr-progress',
    icons: ['siGo', 'siPostgresql', 'siReact', 'siTypescript'],
    stack: 'Go (chi) \u00b7 PostgreSQL \u00b7 React \u00b7 TypeScript',
    blurb:
      'Multi-assessor scoring against a per-grade competency matrix, with the resulting gaps '
      + 'grouping people into shared training. The public code is the edition built for our own company.',
    desc:
      'Workforce development system for a large corporation: assessments scored by multiple assessors, a '
      + 'competency matrix with per-grade and per-department minimum thresholds, and learning groups '
      + 'formed from the gaps people share. Delivered to 25+ companies, each under its own brand; the public '
      + 'code is the edition built for our own company.',
  },  {
    name: 'Recruitment Automation Platform',
    href: 'https://github.com/BillSharifzade/Rust-Screenx-HR-Automatization',
    repo: 'Rust-Screenx-HR-Automatization',
    cover: 'screenx',
    icons: ['siRust', 'siPostgresql', 'siNextdotjs', 'siTelegram'],
    stack: 'Rust (Axum, Tokio, SQLx) \u00b7 PostgreSQL \u00b7 Next.js \u00b7 Telegram Mini App \u00b7 OpenAI',
    blurb:
      'Carries a candidate from registration through AI-generated testing to hire across an HR/ERP system, a '
      + 'Telegram bot and a Mini App, with background workers driving the AI queue and deadlines.',
    desc:
      'Recruitment platform bridging a corporate HR/ERP system, a Telegram bot, and a Telegram Mini App, '
      + 'automating the candidate lifecycle from registration through AI-generated testing to hire. Background '
      + 'workers drive the AI queue, webhook delivery, and deadline checks behind Argon2 + JWT auth and '
      + 'per-route rate limiting.',
  },  {
    name: 'TEK Electrical Marketplace',
    href: 'https://github.com/BillSharifzade/tek',
    repo: 'tek',
    cover: 'tek',
    icons: ['siRust', 'siPostgresql', 'siNextdotjs', 'siBun'],
    stack: 'Rust (Axum, Tokio, SQLx) \u00b7 PostgreSQL \u00b7 Next.js \u00b7 React \u00b7 Bun',
    blurb:
      'Online store and corporate site for an electrical-equipment supplier: per-account pricing, product variants '
      + 'on several axes, B2B invoicing, and orders synced to 1C and the CRM.',
    desc:
      'Marketplace and corporate website for the electrical-equipment supplier \u0422\u042d\u041a (tec.tj): a Rust/Axum API with '
      + 'per-account discount and cashback rules, multi-axis product variants with their own URLs and stock, cart '
      + 'estimates in Excel, B2B invoicing, a manager panel, catalogue import from 1C exports, and CRM, 1C and e-mail '
      + 'delivery through a transactional outbox. In load tests: ~37,500 rps cached, ~2,600 rps priced per account (p99 33 ms).',
  },
  {
    name: 'Mintaka Studio & Lab',
    href: MINTAKA.repo,
    repo: 'mintaka_web',
    site: MINTAKA.studio,
    // On the site only: the CV is three pages, and this would start a fourth.
    // Mintaka is on the CV as the Founder role.
    cv: false,
    cover: 'mintaka',
    icons: ['siRust', 'siWebassembly', 'siTypescript', 'siLetsencrypt'],
    stack: 'Rust (Axum, rustls, quinn, Maud) \u00b7 WebAssembly \u00b7 TypeScript \u00b7 HTTP/3 \u00b7 Fluent',
    blurb:
      'My studio\u2019s website, where every claim is measured in front of the visitor: a Rust server that spends '
      + 'under 50 \u00b5s on a request, a first screen under 14 kB, and a lab of live instruments you can attack yourself.',
    desc:
      'The website of Mintaka, the studio I founded, where every claim is measured live. Rust end to end: a '
      + 'generator that enforces a 14 kB first screen, an Axum + rustls server with post-quantum TLS and HTTP/3 that '
      + 'spends under 50 \u00b5s on a request at p99, and WebAssembly instruments \u2014 a fuzzer, city-scale routing '
      + 'and a queueing simulator.',
  },
  {
    name: 'Payment System',
    href: 'https://github.com/BillSharifzade/payment_system',
    repo: 'payment_system',
    cover: 'payment',
    icons: ['siRust', 'siPostgresql', 'siNatsdotio', 'siKotlin'],
    stack: 'Rust (axum, SQLx) \u00b7 PostgreSQL \u00b7 NATS JetStream \u00b7 Redis \u00b7 Kotlin (Compose) \u00b7 React',
    blurb:
      'A double-entry e-money core: integer money, idempotent transfers, tamper-evident ledger checkpoints and '
      + 'fingerprint payments, with an Android wallet and an admin console.',
    desc:
      'E-money backend on a double-entry ledger: currency-safe integer money with no floats, row-locked concurrent '
      + 'posting in PostgreSQL, idempotency keys that become transaction ids so a retry never posts twice, SHA-256 '
      + 'Merkle trees signed with Ed25519 for tamper-evident checkpoints, reconciliation, and an outbox relayed to NATS '
      + 'JetStream. Supports fingerprint payments with AES-GCM-sealed templates, and ships a Kotlin/Jetpack Compose '
      + 'customer app and a React admin console. In alpha.',
  },
  {
    name: 'Multi-Protocol API Framework',
    href: 'https://github.com/BillSharifzade/rs-apilib',
    repo: 'rs-apilib',
    cover: 'apiweave',
    icons: ['siRust', 'siGraphql', 'siJson', 'siOpenapiinitiative'],
    stack: 'Rust (hyper, Tokio, proc-macros) \u00b7 REST \u00b7 GraphQL \u00b7 RPC \u00b7 SOAP \u00b7 WS',
    blurb:
      'Declare an operation once; apiweave serves it as REST, GraphQL, JSON-RPC, SOAP, WebSocket and SSE '
      + 'from one handler \u2014 one schema, one error taxonomy, no codegen step.',
    desc:
      'apiweave: a three-crate Rust workspace where a single #[operation] declaration is projected onto every '
      + 'protocol a service needs \u2014 REST, JSON-RPC 2.0, GraphQL, SOAP 1.1/1.2, WebSocket and SSE \u2014 sharing one '
      + 'schema IR, one validation pass and one error taxonomy. Ships a hand-written GraphQL parser with SDL and '
      + 'introspection, WSDL and OpenAPI 3.1 generation, and derive macros, on a default build of 61 crates with '
      + 'zero *-sys dependencies.',
  },]

export function projectRepoLine(p) {
  return `github.com/BillSharifzade/${p.repo}`
}

export const education = [
  {
    degree: 'Bachelor of Computer Science',
    school: 'Russian-Tajik Slavonic University (RTSU)',
    date: '2021 - 2025',
    note: 'Completed',
  },
]

// The team's page on the Space Apps site (BilliBon, Dushanbe, 2026). The
// footer's "NASA Space Apps" and the certification below link to it.
export const SPACE_APPS_TEAM = 'https://www.spaceappschallenge.org/2026/find-a-team/billibon/'

// `href` is for the page and llms.txt only: the CV exports pick their fields
// in scripts/cv-json.mjs.
export const certifications = [
  { name: 'CCNA — Cisco Certified Network Associate', issuer: 'Cisco' },
  { name: 'Cisco Certified Instructor', issuer: 'Cisco' },
  { name: 'AZ-900: Azure Fundamentals', issuer: 'Microsoft' },
  { name: 'AI-900: Azure AI Fundamentals', issuer: 'Microsoft' },
  { name: 'Space Apps Challenge — Participant', issuer: 'NASA', href: SPACE_APPS_TEAM },
  { name: 'Cloud Skill Badges', issuer: 'Google Cloud' },
  { name: 'Engineering Certification', issuer: 'Anthropic' },
  { name: 'Engineering Certification', issuer: 'OpenAI' },
  { name: 'Instructor Certification', issuer: 'TechnoHub' },
]

export function certLine(c) {
  const head = c.issuer ? `${c.name} — ${c.issuer}` : c.name
  return c.year ? `${head}, ${c.year}` : head
}

export const interests =
  'Astrophysics · Mathematics · Chess · Card games · Bodybuilding · Guitar · Knitting · Poems · Philosophy'
