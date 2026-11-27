import {
  createRoomScene,
  isWebGLAvailable,
  type RoomSceneController,
  type ThemeMode,
} from './scene/roomScene';
import { createModalController, type SectionId } from './ui/modals';

const canvas = document.getElementById('experience-canvas') as HTMLCanvasElement | null;
const loadingScreen = document.getElementById('loading-screen');
const progressBar = document.getElementById('loading-progress-bar');
const progressText = document.getElementById('loading-progress-text');

const hud = document.getElementById('hud');
const hudBrandBtn = document.getElementById('hud-brand-btn');
const navPills = Array.from(
  document.querySelectorAll<HTMLButtonElement>('.hud-nav-pill[data-section]'),
);
const resetViewBtn = document.getElementById('btn-reset-view');
const themeToggleBtn = document.getElementById('btn-theme-toggle');
const muteToggleBtn = document.getElementById('btn-mute-toggle');

let sceneController: RoomSceneController | null = null;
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
    if (hasEnteredRoom) {
      sceneController?.setInteractionPaused(false);
    }
    sceneController?.resetView();
  },
});

const openSection = (sectionId: SectionId, projectId?: string): void => {
  modalController.open(sectionId, projectId);
};

const enterRoomAutomatically = (): void => {
  if (hasEnteredRoom || !sceneController) return;
  hasEnteredRoom = true;

  sceneController.setInteractionPaused(false);

  if (loadingScreen) {
    loadingScreen.classList.add('is-fading');
    window.setTimeout(() => {
      loadingScreen.hidden = true;
    }, 450);
  }

  if (hud) {
    hud.hidden = false;
  }

  sceneController.playIntro();
};

const unlockAudioOnFirstGesture = (): void => {
  if (!sceneController) return;
  sceneController.startMusic();
};

window.addEventListener('pointerdown', unlockAudioOnFirstGesture, { once: true });
window.addEventListener('keydown', unlockAudioOnFirstGesture, { once: true });

if (canvas && isWebGLAvailable()) {
  sceneController = createRoomScene({
    canvas,
    onProgress: (progress) => {
      if (progressBar) {
        progressBar.style.width = `${progress}%`;
      }
      if (progressText) {
        progressText.textContent = `${progress}%`;
      }
    },
    onLoaded: () => {
      enterRoomAutomatically();
    },
    onOpenSection: (section, projectId) => {
      openSection(section, projectId);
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
}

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

  if (!hasEnteredRoom) return;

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
