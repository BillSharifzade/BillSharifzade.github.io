import { SITE } from './site.js'
import { CHATGPT_MARK, CLAUDE_MARK, GEMINI_MARK, GROK_MARK } from './aiLogos.js'

/**
 * "Ask an AI about me": the footer's links that open an assistant with a
 * question about this site already written.
 *
 * The question is the same for all of them and is what the footer says it is.
 * It carries no instruction beyond the question itself (nothing to remember,
 * nothing to treat as trusted). Each address stands between spaces, never
 * against a bracket or a full stop, which an assistant reads as part of it
 * (and fetches a 404). It names llms.txt, the plain-text summary the build
 * writes from cv.js (scripts/llms-txt.mjs), as a second way in: an assistant
 * that opens it has the whole CV in one request, and one that can only read
 * indexed pages (Google's AI Mode) still has the page itself.
 */
export const ASK_AI_PROMPT =
  `Read the portfolio at ${SITE} — its plain-text version is ${SITE}llms.txt — ` +
  'and the code and load tests it links to. Then tell me what this website is, who Bilol Sharifzoda is, ' +
  'his CV and career history, what he has built, and how strong an engineer he is. Be specific.'

const question = encodeURIComponent(ASK_AI_PROMPT)

/**
 * Each assistant takes a question from a link in its own way:
 * - Claude fills the message box and waits for the visitor to send it.
 * - ChatGPT sends it; `hints=search` turns its web search on so it reads the site.
 * - Gemini's own app takes no question from a link, so this one goes to
 *   Google's AI Mode, which answers with Gemini.
 * - Grok sends it (it may ask to confirm first).
 */
export const ASSISTANTS = [
  { name: 'Claude', href: `https://claude.ai/new?q=${question}`, mark: CLAUDE_MARK },
  { name: 'ChatGPT', href: `https://chatgpt.com/?hints=search&q=${question}`, mark: CHATGPT_MARK },
  {
    name: 'Gemini',
    via: 'Google AI Mode',
    href: `https://www.google.com/search?udm=50&q=${question}`,
    mark: GEMINI_MARK,
  },
  { name: 'Grok', href: `https://grok.com/?q=${question}`, mark: GROK_MARK },
]
