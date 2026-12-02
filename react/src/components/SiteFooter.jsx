import Icon from './Icon.jsx'
import VisitorCounter from './VisitorCounter.jsx'
import { ASSISTANTS } from '../data/askAi.js'
import { SPACE_APPS_TEAM } from '../data/cv.js'
import './SiteFooter.css'

// "Ask an AI about me": each link opens an assistant with the same question
// about this site already written (data/askAi.js). Plain links, so they work
// before the page's script has loaded. A group, not a <nav>: the bare `nav`
// selector is the page header's (index.css, and the custom cursor's scope).
function AskAi() {
  return (
    <div className="ask-ai" role="group" aria-labelledby="ask-ai-title">
      <p className="ask-ai__title" id="ask-ai-title">Ask an AI about me</p>
      <ul className="ask-ai__list">
        {ASSISTANTS.map((a) => (
          <li key={a.name}>
            <a
              className="ask-ai__link"
              href={a.href}
              target="_blank"
              rel="noopener noreferrer"
              title={a.via ? `${a.name}, through ${a.via}` : undefined}
              aria-label={`Ask ${a.name} about this site${a.via ? `, through ${a.via}` : ''} (opens in a new tab)`}
            >
              <span className="ask-ai__mark">
                <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                  <path fillRule="evenodd" d={a.mark} />
                </svg>
              </span>
              <span className="ask-ai__name">{a.name}</span>
              <span className="ask-ai__go" aria-hidden="true">↗</span>
            </a>
          </li>
        ))}
      </ul>
      <p className="ask-ai__note">
        Each one opens with the same question already written: who I am, what I’ve built and how good the work is.
      </p>
    </div>
  )
}

// The page's footer. Its base styles are in index.css (.footer, .secret-job).
export default function SiteFooter() {
  return (
    <footer className="footer">
      <div className="container">
        <AskAi />
        <p>&copy; 2026 Sharifzoda Bilol. Crafted with cutting-edge web technologies.</p>
        <p className="footer-certs">
          Cisco CCNA • Cisco Certified Instructor • Microsoft AZ-900 / AI-900 •{' '}
          <a className="footer-certs__link" href={SPACE_APPS_TEAM} target="_blank" rel="noopener noreferrer">
            <span className="footer-certs__text">NASA Space Apps</span>
            <span className="footer-certs__go" aria-hidden="true">↗</span>
            <span className="sr-only"> (our team’s page, opens in a new tab)</span>
          </a>
        </p>
        <div className="footer-tags">
          <a
            className="secret-job"
            href="https://bonnnieeee.github.io/"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="I also work as solar knight for my Bonnie"
          >
            <Icon name="heart" /> Secret job
            <span className="secret-job-tooltip">I also work as solar knight for my Bonnie</span>
          </a>
        </div>
        <VisitorCounter />
      </div>
    </footer>
  )
}
