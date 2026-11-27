import {
  createRoomScene,
  isWebGLAvailable,
  type RoomSceneController,
  type ThemeMode,
} from './scene/roomScene';
import { render2DFallback } from './ui/fallback2d';
import { createModalController, type SectionId } from './ui/modals';

const experienceEl = document.getElementById('experience');
const canvas = document.getElementById('experience-canvas') as HTMLCanvasElement | null;

const loadingScreen = document.getElementById('loading-screen');
const progressBar = document.getElementById('loading-progress-bar');
const progressText = document.getElementById('loading-progress-text');
const statusText = document.getElementById('loading-status-text');
const enterRoomBtn = document.getElementById('enter-room-btn') as HTMLButtonElement | null;
const enterMutedBtn = document.getElementById('enter-muted-btn') as HTMLButtonElement | null;

const hud = document.getElementById('hud');
const hudBrandBtn = document.getElementById('hud-brand-btn');
const navPills = Array.from(
  document.querySelectorAll<HTMLButtonElement>('.hud-nav-pill[data-section]'),
);
const resetViewBtn = document.getElementById('btn-reset-view');
const themeToggleBtn = document.getElementById('btn-theme-toggle');
const muteToggleBtn = document.getElementById('btn-mute-toggle');
const mode2DBtn = document.getElementById('btn-2d-mode');

const fallback2D = document.getElementById('fallback-2d');

let sceneController: RoomSceneController | null = null;
let is2DActive = false;
let hasEnteredRoom = false;

const setActiveNavPill = (activeSection: SectionId | null): void => {
  navPills.forEach((pill) => {
    const section = pill.dataset.section as SectionId | undefined;
    pill.classList.toggle('is-active', section !== undefined && section === activeSection);
  });
};

const syncThemeButton = (mode: ThemeMode): void => {
  if (!themeToggleBtn) return;
  themeToggleBtn.textContent = mode === 'dark' ? 'Night' : 'Day';
  themeToggleBtn.classList.toggle('is-active', mode === 'light');
};

const syncMuteButton = (muted: boolean): void => {
  if (!muteToggleBtn) return;
  muteToggleBtn.textContent = muted ? 'Muted' : 'Audio';
  muteToggleBtn.classList.toggle('is-active', muted);
};

const modalController = createModalController({
  onOpen: (sectionId) => {
    setActiveNavPill(sectionId);
    sceneController?.setInteractionPaused(true);
    sceneController?.focusSection(sectionId);
  },
  onClose: () => {
    setActiveNavPill(null);
    if (!is2DActive && hasEnteredRoom) {
      sceneController?.setInteractionPaused(false);
    }
    sceneController?.resetView();
  },
});

const openSection = (sectionId: SectionId): void => {
  if (is2DActive) return;
  modalController.open(sectionId);
};

const enter2DMode = (allowSwitchBackTo3D: boolean): void => {
  is2DActive = true;
  if (modalController.isOpen()) {
    modalController.close();
  }
  sceneController?.setInteractionPaused(true);
  sceneController?.setRenderPaused(true);

  if (loadingScreen) loadingScreen.hidden = true;
  if (experienceEl) experienceEl.hidden = true;
  if (hud) hud.hidden = true;

  if (fallback2D) {
    render2DFallback(
      fallback2D,
      allowSwitchBackTo3D ? () => exit2DMode() : undefined,
    );
    fallback2D.hidden = false;
  }
};

const exit2DMode = (): void => {
  if (!sceneController) {
    init3DExperience();
    return;
  }

  is2DActive = false;
  if (fallback2D) fallback2D.hidden = true;
  if (experienceEl) experienceEl.hidden = false;
  if (hud) hud.hidden = !hasEnteredRoom;

  sceneController.setRenderPaused(false);
  if (hasEnteredRoom) {
    sceneController.setInteractionPaused(false);
  }
};

const handleEnterRoom = (muted: boolean): void => {
  if (hasEnteredRoom || !sceneController) return;
  hasEnteredRoom = true;

  sceneController.setMuted(muted);
  syncMuteButton(muted);
  sceneController.startMusic();
  sceneController.setInteractionPaused(false);

  if (loadingScreen) {
    loadingScreen.classList.add('is-fading');
    window.setTimeout(() => {
      loadingScreen.hidden = true;
    }, 500);
  }

  if (hud) {
    hud.hidden = false;
  }

  sceneController.playIntro();
};

const init3DExperience = (): void => {
  if (!canvas || !isWebGLAvailable()) {
    enter2DMode(false);
    return;
  }

  sceneController = createRoomScene({
    canvas,
    onProgress: (progress) => {
      if (progressBar) {
        progressBar.style.width = `${progress}%`;
      }
      if (progressText) {
        progressText.textContent = `${progress}%`;
      }
      if (statusText) {
        statusText.textContent = progress >= 100 ? 'READY' : 'MOUNTING_ASSETS';
      }
    },
    onLoaded: () => {
      if (enterRoomBtn) enterRoomBtn.disabled = false;
      if (enterMutedBtn) enterMutedBtn.disabled = false;
      if (statusText) statusText.textContent = 'SYSTEM_READY';
    },
    onWebGLError: () => {
      enter2DMode(false);
    },
    onOpenSection: (section) => {
      openSection(section);
    },
    onThemeChange: (mode) => {
      syncThemeButton(mode);
    },
    onMuteChange: (muted) => {
      syncMuteButton(muted);
    },
  });

  syncThemeButton(sceneController.getTheme());
  syncMuteButton(sceneController.isMuted());
};

// Loading screen actions
enterRoomBtn?.addEventListener('click', () => handleEnterRoom(false));
enterMutedBtn?.addEventListener('click', () => handleEnterRoom(true));

// HUD actions
hudBrandBtn?.addEventListener('click', () => {
  if (modalController.isOpen()) {
    modalController.close();
  } else {
    sceneController?.resetView();
  }
});

navPills.forEach((pill) => {
  pill.addEventListener('click', () => {
    const section = pill.dataset.section as SectionId | undefined;
    if (!section) return;
    if (modalController.isOpen() && modalController.getCurrentSection() === section) {
      modalController.close();
      return;
    }
    openSection(section);
  });
});

resetViewBtn?.addEventListener('click', () => {
  if (modalController.isOpen()) {
    modalController.close();
  } else {
    sceneController?.resetView();
  }
});

themeToggleBtn?.addEventListener('click', () => {
  if (!sceneController) return;
  const next: ThemeMode = sceneController.getTheme() === 'dark' ? 'light' : 'dark';
  sceneController.setTheme(next);
});

muteToggleBtn?.addEventListener('click', () => {
  if (!sceneController) return;
  sceneController.setMuted(!sceneController.isMuted());
});

mode2DBtn?.addEventListener('click', () => {
  enter2DMode(isWebGLAvailable());
});

// Keyboard shortcuts
window.addEventListener('keydown', (event: KeyboardEvent) => {
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  const target = event.target as HTMLElement | null;
  if (
    target &&
    (target.tagName === 'INPUT' ||
      target.tagName === 'TEXTAREA' ||
      target.isContentEditable)
  ) {
    return;
  }

  if (is2DActive || !hasEnteredRoom) return;

  switch (event.key) {
    case '1':
      openSection('about');
      break;
    case '2':
      openSection('projects');
      break;
    case '3':
      openSection('skills');
      break;
    case '4':
      openSection('contact');
      break;
    case 'r':
    case 'R':
      if (modalController.isOpen()) {
        modalController.close();
      } else {
        sceneController?.resetView();
      }
      break;
    case 'm':
    case 'M':
      if (sceneController) {
        sceneController.setMuted(!sceneController.isMuted());
      }
      break;
    case 'l':
    case 'L':
      if (sceneController) {
        const next: ThemeMode =
          sceneController.getTheme() === 'dark' ? 'light' : 'dark';
        sceneController.setTheme(next);
      }
      break;
    case 'Escape':
      if (modalController.isOpen()) {
        modalController.close();
      } else {
        sceneController?.resetView();
      }
      break;
  }
});

// Bootstrapping: respect ?mode=2d or WebGL availability
const params = new URLSearchParams(window.location.search);
const force2D = params.get('mode') === '2d';

if (force2D || !isWebGLAvailable()) {
  enter2DMode(isWebGLAvailable());
} else {
  init3DExperience();
}
