import { PROFILE, PROJECTS, SKILLS } from '../data/portfolio';
import { copyTextToClipboard, escapeHtml, highlightCodeSnippet } from './modals';

/**
 * Renders the full 2D fallback portfolio into `container` for non-WebGL,
 * low-power, or mobile visitors, or when 2D Mode is toggled from the HUD.
 */
export function render2DFallback(
  container: HTMLElement,
  onSwitchTo3D?: () => void,
): void {
  const statsHtml = PROFILE.stats
    .map(
      (stat) => `
      <div class="stat-card">
        <span class="stat-value">${escapeHtml(stat.value)}</span>
        <span class="stat-label">${escapeHtml(stat.label)}</span>
      </div>`,
    )
    .join('');

  const bioHtml = PROFILE.bioParagraphs
    .map((paragraph) => `<p class="muted-text">${escapeHtml(paragraph)}</p>`)
    .join('');

  const skillsHtml = SKILLS.map((group) => {
    const tagsHtml = group.tags
      .map((tag, idx) => {
        const cls = idx < 2 ? 'tech-badge tech-badge-accent' : 'tech-badge';
        return `<span class="${cls}">${escapeHtml(tag)}</span>`;
      })
      .join('');

    return `
      <article class="skill-group-card">
        <h3 class="skill-group-title">${escapeHtml(group.title)}</h3>
        <p class="muted-text">${escapeHtml(group.description)}</p>
        <div class="badge-row">${tagsHtml}</div>
      </article>
    `;
  }).join('');

  const projectsHtml = PROJECTS.map((project) => {
    const bulletsHtml = project.bullets
      .map((bullet) => `<li>${escapeHtml(bullet)}</li>`)
      .join('');

    const stackHtml = project.stack
      .map((tech, idx) => {
        const cls = idx === 0 ? 'tech-badge tech-badge-accent' : 'tech-badge';
        return `<span class="${cls}">${escapeHtml(tech)}</span>`;
      })
      .join('');

    return `
      <article class="f2d-project-card">
        <div class="project-header">
          <div>
            <h3 class="project-name">${escapeHtml(project.title)}</h3>
            <p class="project-tagline">${escapeHtml(project.category)} &middot; ${escapeHtml(project.year)}</p>
          </div>
          <a
            class="project-link"
            href="${escapeHtml(project.repoUrl)}"
            target="_blank"
            rel="noopener noreferrer"
          >
            GitHub &#8599;
          </a>
        </div>

        <p class="muted-text">${escapeHtml(project.summary)}</p>

        <ul class="arch-list">${bulletsHtml}</ul>

        <div class="code-block-wrap">
          <div class="code-block-header">
            <span>key_symbol.src</span>
            <span>${escapeHtml(project.category)}</span>
          </div>
          <pre class="code-block"><code>${highlightCodeSnippet(project.snippet)}</code></pre>
        </div>

        <div class="badge-row">${stackHtml}</div>
      </article>
    `;
  }).join('');

  const switch3DBtnHtml = onSwitchTo3D
    ? `<button id="f2d-switch-3d-btn" class="hud-ctrl-btn hud-ctrl-accent" type="button">Enter 3D Room</button>`
    : '';

  container.innerHTML = `
    <header class="f2d-header">
      <div class="f2d-header-inner">
        <div class="hud-brand" style="cursor:default;">
          <span class="brand-glyph">&gt;_</span>
          <span class="brand-name">${escapeHtml(PROFILE.handle)}</span>
          <span class="brand-status" aria-hidden="true"></span>
        </div>

        <nav class="f2d-nav" aria-label="2D Portfolio Navigation">
          <a href="#f2d-about">About</a>
          <a href="#f2d-skills">Stack</a>
          <a href="#f2d-projects">Projects</a>
          <a href="#f2d-contact">Contact</a>
          ${switch3DBtnHtml}
        </nav>
      </div>
    </header>

    <div class="f2d-main">
      <section id="f2d-about" class="f2d-hero">
        <span class="f2d-kicker">${escapeHtml(PROFILE.eyebrow)}</span>
        <h1 class="f2d-title">${escapeHtml(PROFILE.name)} &mdash; ${escapeHtml(PROFILE.role)}</h1>
        <p class="f2d-subtitle">${escapeHtml(PROFILE.lede)}</p>

        <div class="stats-grid">${statsHtml}</div>

        <div class="terminal-card" style="display:flex;flex-direction:column;gap:12px;">
          ${bioHtml}
          <div class="badge-row">
            <span class="tech-badge tech-badge-accent">${escapeHtml(PROFILE.university)}</span>
            <span class="tech-badge">${escapeHtml(PROFILE.location)}</span>
            <span class="tech-badge">${escapeHtml(PROFILE.status)}</span>
          </div>
        </div>
      </section>

      <section id="f2d-skills" class="f2d-section">
        <h2 class="f2d-section-title">Systems &amp; Tooling Stack</h2>
        <div class="skills-groups">${skillsHtml}</div>
      </section>

      <section id="f2d-projects" class="f2d-section">
        <h2 class="f2d-section-title">Featured Projects</h2>
        <div class="f2d-projects-grid">${projectsHtml}</div>
      </section>

      <section id="f2d-contact" class="f2d-section">
        <h2 class="f2d-section-title">Contact</h2>
        <div class="contact-grid">
          <div class="contact-row">
            <div class="contact-meta">
              <span class="contact-label">Email</span>
              <span class="contact-value">${escapeHtml(PROFILE.email)}</span>
            </div>
            <button id="f2d-copy-email-btn" class="btn btn-primary" type="button">
              Copy Email
            </button>
          </div>

          <div class="contact-row">
            <div class="contact-meta">
              <span class="contact-label">GitHub</span>
              <span class="contact-value">${escapeHtml(PROFILE.github)}</span>
            </div>
            <a
              class="project-link"
              href="${escapeHtml(PROFILE.github)}"
              target="_blank"
              rel="noopener noreferrer"
            >
              Open Profile &#8599;
            </a>
          </div>
        </div>
      </section>
    </div>
  `;

  if (onSwitchTo3D) {
    const switchBtn = container.querySelector<HTMLButtonElement>('#f2d-switch-3d-btn');
    switchBtn?.addEventListener('click', () => onSwitchTo3D());
  }

  const copyBtn = container.querySelector<HTMLButtonElement>('#f2d-copy-email-btn');
  copyBtn?.addEventListener('click', async () => {
    const copied = await copyTextToClipboard(PROFILE.email);
    const original = 'Copy Email';
    copyBtn.textContent = copied ? 'Copied!' : PROFILE.email;
    window.setTimeout(() => {
      copyBtn.textContent = original;
    }, 1800);
  });
}
