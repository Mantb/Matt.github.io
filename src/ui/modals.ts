import { PROFILE, PROJECTS, SKILLS } from '../data/portfolio';

export type SectionId = 'about' | 'projects' | 'skills' | 'contact';

export interface ModalOptions {
  onOpen?: (sectionId: SectionId) => void;
  onClose?: () => void;
}

export interface ModalController {
  open(sectionId: SectionId, projectId?: string): void;
  close(): void;
  isOpen(): boolean;
  getCurrentSection(): SectionId | null;
  destroy(): void;
}

interface SectionMeta {
  kicker: string;
  title: string;
}

const SECTION_META: Record<SectionId, SectionMeta> = {
  about: {
    kicker: 'SYS_PROFILE // 01',
    title: 'About Matthaios',
  },
  projects: {
    kicker: 'BUILD_ARTIFACTS // 02',
    title: 'Featured Projects',
  },
  skills: {
    kicker: 'TECH_STACK // 03',
    title: 'Systems & Tooling Stack',
  },
  contact: {
    kicker: 'NET_SOCKET // 04',
    title: 'Contact & Links',
  },
};

export function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function highlightCodeSnippet(code: string): string {
  const escaped = escapeHtml(code);
  return escaped
    .replace(
      /\b(class|struct|return|void|int|for|if|else|const|static|inline)\b/g,
      '<span class="tok-kw">$1</span>',
    )
    .replace(
      /\b(nn\.Module|sched_class|pthread_mutex_lock|enqueue_task_grr|resolveMethod)\b/g,
      '<span class="tok-type">$1</span>',
    )
    .replace(/\b(\d+(?:\.\d+)?)\b/g, '<span class="tok-num">$1</span>');
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below
    }
  }

  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch {
    ok = false;
  }
  document.body.removeChild(textarea);
  return ok;
}

export function createModalController(options: ModalOptions = {}): ModalController {
  const backdrop = document.getElementById('modal-backdrop');
  const container = document.getElementById('modal-container');

  let openState = false;
  let currentSection: SectionId | null = null;
  let activeProjectIndex = 0;
  let closeTimer: number | null = null;

  const renderAbout = (): string => {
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
      .map((p) => `<p class="muted-text">${escapeHtml(p)}</p>`)
      .join('');

    return `
      <div class="terminal-card">
        <p class="section-subtitle">${escapeHtml(PROFILE.eyebrow)}</p>
        <p class="lead-text">${escapeHtml(PROFILE.lede)}</p>
      </div>

      <div class="stats-grid">${statsHtml}</div>

      <div class="terminal-card" style="display:flex;flex-direction:column;gap:12px;">
        <p class="section-subtitle">Background &amp; Focus</p>
        ${bioHtml}
        <div class="badge-row" style="margin-top:4px;">
          <span class="tech-badge tech-badge-accent">${escapeHtml(PROFILE.role)}</span>
          <span class="tech-badge">${escapeHtml(PROFILE.university)}</span>
          <span class="tech-badge">${escapeHtml(PROFILE.location)}</span>
        </div>
      </div>
    `;
  };

  const renderProjectDetail = (index: number): string => {
    const project = PROJECTS[index] ?? PROJECTS[0];
    if (!project) return '';

    const bulletsHtml = project.bullets
      .map((b) => `<li>${escapeHtml(b)}</li>`)
      .join('');

    const stackHtml = project.stack
      .map((tech, i) => {
        const cls = i === 0 ? 'tech-badge tech-badge-accent' : 'tech-badge';
        return `<span class="${cls}">${escapeHtml(tech)}</span>`;
      })
      .join('');

    const statusBadgeHtml =
      project.status === 'in-progress'
        ? '<span class="project-status-badge is-in-progress">In Progress</span>'
        : project.status === 'shipped'
          ? '<span class="project-status-badge is-shipped">Shipped</span>'
          : '';

    return `
      <div class="project-detail">
        <div class="project-header">
          <div>
            <div class="project-title-row">
              <h3 class="project-name">${escapeHtml(project.title)}</h3>
              ${statusBadgeHtml}
            </div>
            <p class="project-tagline">${escapeHtml(project.category)} &middot; ${escapeHtml(project.year)}</p>
          </div>
          <a
            class="project-link"
            href="${escapeHtml(project.repoUrl)}"
            target="_blank"
            rel="noopener noreferrer"
          >
            GitHub Repo &#8599;
          </a>
        </div>

        <p class="muted-text">${escapeHtml(project.summary)}</p>

        <div class="terminal-card">
          <p class="section-subtitle">Architecture &amp; Implementation</p>
          <ul class="arch-list">${bulletsHtml}</ul>
        </div>

        <div class="code-block-wrap">
          <div class="code-block-header">
            <span>key_symbol.src</span>
            <span>${escapeHtml(project.category)}</span>
          </div>
          <pre class="code-block"><code>${highlightCodeSnippet(project.snippet)}</code></pre>
        </div>

        <div class="badge-row">${stackHtml}</div>
      </div>
    `;
  };

  const renderProjects = (): string => {
    const tabsHtml = PROJECTS.map((project, idx) => {
      const activeCls = idx === activeProjectIndex ? ' is-active' : '';
      return `
        <button
          class="project-tab${activeCls}"
          type="button"
          data-project-index="${idx}"
        >
          ${escapeHtml(project.title.split('—')[0].trim())}
        </button>`;
    }).join('');

    return `
      <div class="project-tabs" role="tablist" aria-label="Projects">
        ${tabsHtml}
      </div>
      <div id="modal-project-panel">
        ${renderProjectDetail(activeProjectIndex)}
      </div>
    `;
  };

  const renderSkills = (): string => {
    const groupsHtml = SKILLS.map((group) => {
      const tagsHtml = group.tags
        .map((tag, i) => {
          const cls = i < 2 ? 'tech-badge tech-badge-accent' : 'tech-badge';
          return `<span class="${cls}">${escapeHtml(tag)}</span>`;
        })
        .join('');

      return `
        <div class="skill-group-card">
          <h3 class="skill-group-title">${escapeHtml(group.title)}</h3>
          <p class="muted-text">${escapeHtml(group.description)}</p>
          <div class="badge-row">${tagsHtml}</div>
        </div>
      `;
    }).join('');

    return `<div class="skills-groups">${groupsHtml}</div>`;
  };

  const renderContact = (): string => {
    return `
      <div class="terminal-card">
        <p class="lead-text">
          Available for systems engineering, compiler tooling, and low-level backend internships or roles.
        </p>
      </div>

      <div class="contact-grid">
        <div class="contact-row">
          <div class="contact-meta">
            <span class="contact-label">Email</span>
            <span class="contact-value">${escapeHtml(PROFILE.email)}</span>
          </div>
          <button id="modal-copy-email-btn" class="btn btn-primary" type="button">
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

        <div class="contact-row">
          <div class="contact-meta">
            <span class="contact-label">Location &amp; Status</span>
            <span class="contact-value">${escapeHtml(PROFILE.location)} &middot; ${escapeHtml(PROFILE.status)}</span>
          </div>
        </div>
      </div>
    `;
  };

  const bindSectionInteractions = (sectionId: SectionId): void => {
    if (!container) return;

    const closeBtn = container.querySelector<HTMLButtonElement>('#modal-close-btn');
    closeBtn?.addEventListener('click', () => controller.close());

    if (sectionId === 'projects') {
      const tabs = container.querySelectorAll<HTMLButtonElement>('.project-tab');
      const panel = container.querySelector<HTMLElement>('#modal-project-panel');
      tabs.forEach((tab) => {
        tab.addEventListener('click', () => {
          const idx = Number(tab.dataset.projectIndex ?? '0');
          if (Number.isNaN(idx) || idx < 0 || idx >= PROJECTS.length) return;
          activeProjectIndex = idx;
          tabs.forEach((t) => t.classList.remove('is-active'));
          tab.classList.add('is-active');
          if (panel) {
            panel.innerHTML = renderProjectDetail(idx);
          }
        });
      });
    }

    if (sectionId === 'contact') {
      const copyBtn = container.querySelector<HTMLButtonElement>('#modal-copy-email-btn');
      copyBtn?.addEventListener('click', async () => {
        const copied = await copyTextToClipboard(PROFILE.email);
        if (!copyBtn) return;
        const original = 'Copy Email';
        copyBtn.textContent = copied ? 'Copied!' : PROFILE.email;
        window.setTimeout(() => {
          copyBtn.textContent = original;
        }, 1800);
      });
    }
  };

  const render = (sectionId: SectionId): void => {
    if (!container) return;
    const meta = SECTION_META[sectionId];

    let bodyHtml = '';
    switch (sectionId) {
      case 'about':
        bodyHtml = renderAbout();
        break;
      case 'projects':
        bodyHtml = renderProjects();
        break;
      case 'skills':
        bodyHtml = renderSkills();
        break;
      case 'contact':
        bodyHtml = renderContact();
        break;
    }

    container.innerHTML = `
      <div class="modal-header">
        <div class="modal-title-wrap">
          <span class="modal-kicker">${escapeHtml(meta.kicker)}</span>
          <h2 id="modal-title" class="modal-title">${escapeHtml(meta.title)}</h2>
        </div>
        <button id="modal-close-btn" class="modal-close-btn" type="button" aria-label="Close modal">
          ESC &#10005;
        </button>
      </div>
      <div class="modal-body">
        ${bodyHtml}
      </div>
    `;

    bindSectionInteractions(sectionId);
  };

  const handleKeyDown = (event: KeyboardEvent): void => {
    if (event.key === 'Escape' && openState) {
      event.preventDefault();
      controller.close();
    }
  };

  const handleBackdropClick = (event: MouseEvent): void => {
    if (event.target === backdrop && openState) {
      controller.close();
    }
  };

  window.addEventListener('keydown', handleKeyDown);
  backdrop?.addEventListener('click', handleBackdropClick);

  const controller: ModalController = {
    open(sectionId: SectionId, projectId?: string): void {
      if (!backdrop || !container) return;
      if (closeTimer !== null) {
        window.clearTimeout(closeTimer);
        closeTimer = null;
      }

      if (sectionId === 'projects' && projectId) {
        const idx = PROJECTS.findIndex((p) => p.id === projectId);
        if (idx >= 0) {
          activeProjectIndex = idx;
        }
      }

      currentSection = sectionId;
      openState = true;
      render(sectionId);

      backdrop.hidden = false;
      requestAnimationFrame(() => {
        backdrop.classList.add('is-open');
      });

      options.onOpen?.(sectionId);
    },

    close(): void {
      if (!backdrop || !openState) return;
      openState = false;
      currentSection = null;
      backdrop.classList.remove('is-open');

      closeTimer = window.setTimeout(() => {
        if (!openState) {
          backdrop.hidden = true;
        }
        closeTimer = null;
      }, 240);

      options.onClose?.();
    },

    isOpen(): boolean {
      return openState;
    },

    getCurrentSection(): SectionId | null {
      return currentSection;
    },

    destroy(): void {
      window.removeEventListener('keydown', handleKeyDown);
      backdrop?.removeEventListener('click', handleBackdropClick);
      if (closeTimer !== null) {
        window.clearTimeout(closeTimer);
      }
    },
  };

  return controller;
}
