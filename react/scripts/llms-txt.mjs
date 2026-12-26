/**
 * /llms.txt: the site as plain Markdown, for language models and for anyone
 * who would rather read text.
 *
 * The footer's "Ask an AI about me" links (src/data/askAi.js) point an
 * assistant here, so one request gives it the whole CV without running the
 * page. It is written from cv.js like the page, the <noscript> fallback and
 * the downloadable CV, so the four cannot drift apart. It states facts and
 * nothing else: no instructions to the reader.
 *
 * vite.config.js emits it next to robots.txt and sitemap.xml.
 */
import {
  profile,
  skills,
  experience,
  education,
  projects,
  certifications,
  interests,
  contactLine,
  certLine,
  dateLine,
} from '../src/data/cv.js'
import { CV_FORMATS } from '../src/data/cvFormats.js'
import { projectImpact, impactSources } from '../src/data/projectImpact.js'
import { rustPrograms } from '../src/data/rustPrograms.js'
import { MINTAKA } from '../src/data/mintaka.js'
import { SITE } from '../src/data/site.js'

const REPO = 'https://github.com/BillSharifzade/BillSharifzade.github.io'

const number = (n) => n.toLocaleString('en-US')

// One cell of a project's Impact view (src/data/projectImpact.js) as a line.
// The cells that are only pictures (the logos) say nothing in text.
function impactLine(cell) {
  switch (cell.kind) {
    case 'metric':
      return `${cell.label}: ${cell.prefix ?? ''}${number(cell.value)}${cell.suffix ?? ''} ${cell.note}`
    case 'dots':
      return `${cell.label} ${cell.figure} ${cell.note}`
    case 'fact':
      return `${cell.label}: ${cell.title}${cell.note ? ` (${cell.note})` : ''}`
    case 'lock':
      return `${cell.label}: ${cell.title.toLowerCase()}. ${cell.note}`
    case 'potential':
      return `${cell.label}: ${cell.status}`
    case 'flow':
      return `${cell.label}: ${cell.steps.join(' → ')}`
    case 'fanout':
      return `${cell.label}: ${cell.source} → ${cell.targets.join(', ')}`
    default:
      return null
  }
}

function contact(c) {
  const link = c.href?.startsWith('http') ? ` (${c.href})` : ''
  return `- ${contactLine(c)}${link}`
}

function job(exp) {
  const site = exp.site ? `\nCompany site: ${exp.site}` : ''
  const bullets = exp.bullets.map(([label, text]) => `- **${label}** ${text}`).join('\n')
  return `### ${exp.title}, ${exp.company}\n\n${dateLine(exp)}${site}\n\n${exp.desc}\n\n${bullets}`
}

function project(p) {
  const impact = (projectImpact[p.repo] ?? []).map(impactLine).filter(Boolean)
  const source = impactSources[p.repo]
  const lines = [
    `### ${p.name}`,
    '',
    `Stack: ${p.stack}`,
    '',
    p.desc,
    '',
    `- Code: ${p.href}`,
    ...(p.site ? [`- Live: ${p.site}`] : []),
    ...impact.map((line) => `- ${line}`),
    ...(source ? [`- Evidence (${source.text}): ${source.href}`] : []),
  ]
  return lines.join('\n')
}

function rustProgram(p) {
  return `- **[${p.repo}](${p.href})** (${p.kind}): ${p.blurb} ${p.proof}.`
}

function certification(c) {
  return `- ${certLine(c)}${c.href ? ` (${c.href})` : ''}`
}

export function renderLlmsTxt() {
  const files = CV_FORMATS.map((f) => `- [CV as ${f.label}](${SITE}${f.href.slice(1)})`).join('\n')
  const schools = education
    .map((ed) => `- ${ed.degree}, ${ed.school} (${ed.note ? `${ed.date} · ${ed.note}` : ed.date})`)
    .join('\n')

  return `# ${profile.name}

> ${profile.role}. ${profile.summary}

This is the plain-text version of ${SITE}, the portfolio and CV of ${profile.name} (given name Bilol, family name Sharifzoda; also written Bilal Sharifzade), a backend architect based in Dushanbe, Tajikistan. It is generated from the same data as the page and the downloadable CV.

## About this website

A single-page portfolio: an animated hero, skills, selected projects with their measured impact, projects in progress, the career so far, interests and contacts. It is built with React and Vite, pre-rendered to static HTML and hosted on GitHub Pages. The CV downloads (PDF, DOCX, XLSX, CSV, Markdown, text) are built at deploy time by a small Rust tool, from the same data as this file. Source: ${REPO}

## Contact

${profile.contacts.map(contact).join('\n')}
- ${MINTAKA.name}, the software studio he founded: ${MINTAKA.studio}

## Core stack

${skills.map((s) => `- **${s.cat}:** ${s.list}`).join('\n')}

## Experience

${experience.map(job).join('\n\n')}

## Selected projects

Ordered by impact. The figures are the ones the site shows in each project's Impact view.

${projects.map(project).join('\n\n')}

## Ten programs in Rust

Open source, each named after something in the sky. The figures come from each project's own documentation and were measured on one laptop.

${rustPrograms.map(rustProgram).join('\n')}

## Education

${schools}

## Certifications

${certifications.map(certification).join('\n')}

## Interests

${interests}

## Files

${files}
`
}
