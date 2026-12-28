import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  Clock,
  CloudRain,
  Coffee,
  Command,
  List,
  Moon,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Sun,
  Sunrise,
  Volume2,
  VolumeX
} from 'lucide-react';
import type { DeskSection, Mood, ProfileData, QualityTier } from './types/profile';
import { DeskSceneCanvas } from './scene/DeskSceneCanvas';
import { DetailDrawer } from './components/DetailDrawer';
import { CommandPalette } from './components/CommandPalette';
import { ListView } from './components/ListView';
import { Toast } from './components/Toast';
import { deskAudio } from './utils/sound';
import {
  formatTimer,
  getMoodForLocalTime,
  MOOD_META,
  nextMood,
  nextQuality,
  QUALITY_META
} from './utils/format';

const HASH_TO_SECTION: Record<string, DeskSection> = {
  '#projects': 'laptop',
  '#skills': 'books',
  '#contact': 'phone',
  '#about': 'memo'
};

const SECTION_TO_HASH: Record<DeskSection, string> = {
  laptop: '#projects',
  books: '#skills',
  phone: '#contact',
  memo: '#about'
};

const FOCUS_DURATION_SECONDS = 25 * 60;

const DEFAULT_PROFILE: ProfileData = {
  profile: {
    name: 'Ayantika Acharya',
    role: "Student at St. Xavier's University",
    tagline: 'A sunlit desk of ideas, code, and experiments — built with curiosity and care.',
    location: 'Kolkata, India',
    availability: 'Available for work'
  },
  about: {
    headline: 'Curiosity, craft, and late-night prototypes.',
    bio: "I'm Ayantika Acharya, a student at St. Xavier's University exploring thoughtful web experiences, interactive interfaces, and creative engineering.",
    now: ['Edit public/profile.json to personalize your desk notes.'],
    facts: [
      { label: 'University', value: "St. Xavier's University" },
      { label: 'Status', value: 'Available for work' }
    ]
  },
  projects: [],
  skills: [],
  contact: []
};

function isWebGLSupported(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') || canvas.getContext('webgl'))
    );
  } catch {
    return false;
  }
}

export default function App() {
  const reducedMotion = useMemo(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    []
  );

  const [profileData, setProfileData] = useState<ProfileData>(DEFAULT_PROFILE);
  const [mood, setMood] = useState<Mood>('day');
  const [quality, setQuality] = useState<QualityTier>(() => {
    try {
      const saved = window.localStorage.getItem('desk-universe-quality');
      if (saved === 'lite' || saved === 'balanced' || saved === 'ultra') return saved;
    } catch {
      // ignore storage errors
    }
    return 'balanced';
  });
  const [activeSection, setActiveSection] = useState<DeskSection | null>(null);
  const [listOpen, setListOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [soundOn, setSoundOn] = useState(false);
  const [rainOn, setRainOn] = useState(false);
  const [hoverLabel, setHoverLabel] = useState<{ id: string; label: string } | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [hasWebGL, setHasWebGL] = useState(true);
  const [ready, setReady] = useState(false);

  // Focus timer (Coffee Mug)
  const [focusRunning, setFocusRunning] = useState(false);
  const [focusSeconds, setFocusSeconds] = useState(FOCUS_DURATION_SECONDS);
  const [focusVisible, setFocusVisible] = useState(false);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 2200);
  }, []);

  // Load profile.json
  useEffect(() => {
    const webgl = isWebGLSupported();
    setHasWebGL(webgl);
    if (!webgl) setListOpen(true);

    fetch('./profile.json')
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(`HTTP ${res.status}`))))
      .then((data: ProfileData) => {
        setProfileData(data);
        if (data.profile?.name) {
          document.title = `${data.profile.name} — Desk Universe`;
        }
      })
      .catch(() => {
        // Keep defaults gracefully
      })
      .finally(() => {
        window.setTimeout(() => setReady(true), reducedMotion ? 80 : 320);
      });
  }, [reducedMotion]);

  // Sync theme attribute on <html>
  useEffect(() => {
    document.documentElement.dataset.theme = mood;
  }, [mood]);

  // Sync body class for scrolling in plain list mode
  useEffect(() => {
    document.body.classList.toggle('list-open', listOpen);
  }, [listOpen]);

  // Deep-link URL hash sync
  useEffect(() => {
    const applyHash = () => {
      const target = HASH_TO_SECTION[window.location.hash.toLowerCase()];
      if (target) setActiveSection(target);
    };
    applyHash();
    window.addEventListener('hashchange', applyHash);
    return () => window.removeEventListener('hashchange', applyHash);
  }, []);

  // Focus countdown interval
  useEffect(() => {
    if (!focusRunning) return;
    const id = window.setInterval(() => {
      setFocusSeconds((prev) => {
        if (prev <= 1) {
          setFocusRunning(false);
          deskAudio.playChime();
          showToast('Focus session complete! Take a breather.');
          return FOCUS_DURATION_SECONDS;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [focusRunning, showToast]);

  const openSection = useCallback((section: DeskSection) => {
    deskAudio.playKeyClick(1.06);
    setActiveSection(section);
    setHoverLabel(null);
    window.history.replaceState(null, '', SECTION_TO_HASH[section]);
  }, []);

  const closeSection = useCallback(() => {
    deskAudio.playKeyClick(0.86);
    setActiveSection(null);
    window.history.replaceState(null, '', window.location.pathname + window.location.search);
  }, []);

  const cycleMood = useCallback(() => {
    setMood((prev) => {
      const next = nextMood(prev);
      deskAudio.playToggleClick();
      showToast(`Lighting: ${MOOD_META[next].label}`);
      return next;
    });
  }, [showToast]);

  const cycleQuality = useCallback(() => {
    setQuality((prev) => {
      const next = nextQuality(prev);
      try {
        window.localStorage.setItem('desk-universe-quality', next);
      } catch {
        // ignore storage errors
      }
      deskAudio.playKeyClick(next === 'ultra' ? 1.25 : next === 'balanced' ? 1.0 : 0.8);
      showToast(`${QUALITY_META[next].label} — ${QUALITY_META[next].desc}`);
      return next;
    });
  }, [showToast]);

  const syncTimeMood = useCallback(() => {
    const next = getMoodForLocalTime();
    setMood(next);
    deskAudio.playToggleClick();
    showToast(`Synced to local time: ${MOOD_META[next].label}`);
  }, [showToast]);

  const toggleSound = useCallback(() => {
    setSoundOn((prev) => {
      const next = !prev;
      deskAudio.setEnabled(next, rainOn);
      showToast(next ? 'Desk soundscape enabled' : 'Desk soundscape muted');
      return next;
    });
  }, [rainOn, showToast]);

  const toggleRain = useCallback(() => {
    setRainOn((prev) => {
      const next = !prev;
      deskAudio.setRain(next);
      showToast(next ? 'Window rain on' : 'Window rain off');
      return next;
    });
  }, [showToast]);

  const toggleFocus = useCallback(() => {
    setFocusVisible(true);
    setFocusRunning((prev) => {
      const next = !prev;
      deskAudio.playKeyClick(next ? 1.2 : 0.9);
      showToast(next ? 'Focus timer started (25m)' : 'Focus timer paused');
      return next;
    });
  }, [showToast]);

  const resetFocus = useCallback(() => {
    setFocusRunning(false);
    setFocusSeconds(FOCUS_DURATION_SECONDS);
    deskAudio.playKeyClick(0.8);
    showToast('Focus timer reset');
  }, [showToast]);

  const handleCopy = useCallback(
    async (text: string, label: string) => {
      try {
        await navigator.clipboard.writeText(text);
        deskAudio.playKeyClick(1.15);
        showToast(`Copied ${label}`);
      } catch {
        showToast(`${label}: ${text}`);
      }
    },
    [showToast]
  );

  const primaryEmail = useMemo(
    () =>
      profileData.contact.find((c) => c.label.toLowerCase().includes('email'))?.value ||
      'you@example.com',
    [profileData.contact]
  );

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput = target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA');

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((v) => !v);
        return;
      }

      if (inInput || paletteOpen) return;

      if (e.key === 'Escape') {
        if (listOpen && hasWebGL) setListOpen(false);
        else if (activeSection) closeSection();
      } else if (e.key === '1' && !listOpen) {
        openSection('laptop');
      } else if (e.key === '2' && !listOpen) {
        openSection('books');
      } else if (e.key === '3' && !listOpen) {
        openSection('phone');
      } else if (e.key === '4' && !listOpen) {
        openSection('memo');
      } else if (e.key.toLowerCase() === 'l') {
        cycleMood();
      } else if (e.key.toLowerCase() === 'q') {
        cycleQuality();
      } else if (e.key.toLowerCase() === 'r') {
        toggleRain();
      } else if (e.key.toLowerCase() === 'm') {
        toggleSound();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    paletteOpen,
    listOpen,
    hasWebGL,
    activeSection,
    openSection,
    closeSection,
    cycleMood,
    cycleQuality,
    toggleRain,
    toggleSound
  ]);

  const MoodIcon = mood === 'day' ? Sun : mood === 'sunset' ? Sunrise : Moon;

  return (
    <div className="relative h-full w-full overflow-hidden">
      {/* Loading Curtain */}
      <div
        className={`fixed inset-0 z-[100] grid place-items-center bg-[var(--bg)] transition-opacity duration-500 ${
          ready ? 'pointer-events-none invisible opacity-0' : 'opacity-100'
        }`}
        role="status"
        aria-live="polite"
      >
        <div className="flex flex-col items-center gap-3 px-6 text-center">
          <div className="animate-pulse-soft h-10 w-10 rounded-full bg-[var(--accent)]/20 p-2.5">
            <div className="h-full w-full rounded-full bg-[var(--accent)]" />
          </div>
          <h1 className="font-display m-0 text-3xl font-medium tracking-tight">
            {profileData.profile.name}
          </h1>
          <p className="m-0 text-sm text-[var(--ink-muted)]">Setting up the desk…</p>
        </div>
      </div>

      {/* Atmospheric Backdrop */}
      <div className="ambient-backdrop" aria-hidden="true">
        <div className="ambient-orb ambient-orb--key" />
        <div className="ambient-orb ambient-orb--fill" />
        <div className="ambient-orb ambient-orb--lamp" />
      </div>

      {/* 3D R3F Stage */}
      {hasWebGL && (
        <main className="relative h-screen w-screen" aria-label="Interactive 3D student desk">
          <DeskSceneCanvas
            mood={mood}
            quality={quality}
            rainEnabled={rainOn}
            profileData={profileData}
            activeSection={activeSection}
            focusRunning={focusRunning}
            reducedMotion={reducedMotion}
            onHoverChange={(id, label) => setHoverLabel(id ? { id, label } : null)}
            onSelectSection={openSection}
            onCycleMood={cycleMood}
            onToggleFocus={toggleFocus}
            onPlantRustle={() => {
              deskAudio.playLeafRustle();
            }}
          />

          {/* Subtle hover object label pill */}
          {hoverLabel && !activeSection && (
            <div className="glass-hud pointer-events-none fixed bottom-20 left-1/2 z-20 -translate-x-1/2 rounded-full px-3.5 py-1 text-xs font-semibold text-[var(--ink)]">
              {hoverLabel.label}
            </div>
          )}
        </main>
      )}

      {/* Top HUD */}
      <header className="pointer-events-none fixed top-0 right-0 left-0 z-20 flex items-center justify-between gap-2 p-5 max-md:p-3">
        <div className="glass-hud pointer-events-auto flex items-center gap-2.5 rounded-full px-3.5 py-2">
          <span className="h-2 w-2 rounded-full bg-[var(--accent)] shadow-[0_0_0_4px_var(--accent-soft)]" />
          <div className="leading-tight">
            <p className="m-0 text-sm font-bold">{profileData.profile.name}</p>
            <p className="m-0 text-[11px] text-[var(--ink-muted)] max-sm:hidden">
              {profileData.profile.role}
            </p>
          </div>
        </div>

        <nav className="pointer-events-auto flex items-center gap-1.5" aria-label="Controls">
          {/* Focus mini pill when shown */}
          {focusVisible && (
            <div className="glass-hud flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold tabular-nums">
              <Coffee size={13} className="text-[var(--accent)]" />
              <span>{formatTimer(focusSeconds)}</span>
              <button
                type="button"
                onClick={toggleFocus}
                aria-label={focusRunning ? 'Pause focus timer' : 'Resume focus timer'}
                className="grid h-6 w-6 cursor-pointer place-items-center rounded-full bg-[var(--glass-tint)] hover:bg-[var(--glass-item-hover)]"
              >
                {focusRunning ? <Pause size={11} /> : <Play size={11} />}
              </button>
              <button
                type="button"
                onClick={resetFocus}
                aria-label="Reset focus timer"
                className="grid h-6 w-6 cursor-pointer place-items-center rounded-full bg-[var(--glass-tint)] hover:bg-[var(--glass-item-hover)]"
              >
                <RotateCcw size={11} />
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            title="Command palette (Ctrl+K)"
            className="glass-hud flex h-10 cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-semibold text-[var(--ink)] transition-transform hover:-translate-y-0.5 max-sm:hidden"
          >
            <Command size={14} />
            <span className="font-mono-code opacity-70">K</span>
          </button>

          <button
            type="button"
            onClick={toggleRain}
            aria-label={rainOn ? 'Turn rain off' : 'Turn rain on'}
            title="Toggle window rain (R)"
            className={`glass-hud grid h-10 w-10 cursor-pointer place-items-center rounded-full transition-all hover:-translate-y-0.5 ${
              rainOn ? 'text-[var(--accent)]' : 'text-[var(--ink)]'
            }`}
          >
            <CloudRain size={16} />
          </button>

          <button
            type="button"
            onClick={toggleSound}
            aria-label={soundOn ? 'Mute sound' : 'Enable sound'}
            title="Toggle soundscape (M)"
            className={`glass-hud grid h-10 w-10 cursor-pointer place-items-center rounded-full transition-all hover:-translate-y-0.5 ${
              soundOn ? 'text-[var(--accent)]' : 'text-[var(--ink)]'
            }`}
          >
            {soundOn ? <Volume2 size={16} /> : <VolumeX size={16} />}
          </button>

          <button
            type="button"
            onClick={() => setListOpen(true)}
            className="glass-hud flex h-10 cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold text-[var(--ink)] transition-transform hover:-translate-y-0.5"
          >
            <List size={15} />
            <span className="max-sm:hidden">Plain list</span>
          </button>

          <button
            type="button"
            onClick={syncTimeMood}
            title="Sync lighting to local time"
            aria-label="Sync lighting to local time"
            className="glass-hud grid h-10 w-10 cursor-pointer place-items-center rounded-full text-[var(--ink)] transition-transform hover:-translate-y-0.5 max-md:hidden"
          >
            <Clock size={15} />
          </button>

          <button
            type="button"
            onClick={cycleQuality}
            title={`${QUALITY_META[quality].label} — click to switch to ${QUALITY_META[quality].nextLabel} (Q)`}
            className="glass-hud flex h-10 cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-semibold text-[var(--ink)] transition-transform hover:-translate-y-0.5"
          >
            <Sparkles size={14} className={quality === 'ultra' ? 'text-[var(--accent)]' : ''} />
            <span className="max-sm:hidden">{QUALITY_META[quality].short}</span>
          </button>

          <button
            type="button"
            onClick={cycleMood}
            title={`Cycle mood (${MOOD_META[mood].nextLabel}) — L`}
            className="glass-hud flex h-10 cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold text-[var(--ink)] transition-transform hover:-translate-y-0.5"
          >
            <MoodIcon size={15} />
            <span className="max-sm:hidden">{MOOD_META[mood].short}</span>
          </button>
        </nav>
      </header>

      {/* Hero Caption */}
      {!activeSection && !listOpen && (
        <section className="pointer-events-none fixed top-24 left-6 z-10 max-w-xs transition-opacity duration-300 max-md:top-20 max-md:left-4 max-md:right-4 max-md:max-w-none">
          <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--accent)]">
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
            {profileData.profile.availability}
          </div>
          <h1 className="font-display m-0 text-4xl font-medium leading-[1.03] tracking-tight sm:text-5xl">
            Welcome to my <em className="font-normal italic text-[var(--wood)]">desk</em>
          </h1>
          <p className="m-0 mt-3 max-w-[30ch] text-sm leading-relaxed text-[var(--ink-muted)]">
            {profileData.profile.tagline}
          </p>
        </section>
      )}

      {/* Back Button when focused */}
      {activeSection && !listOpen && (
        <button
          type="button"
          onClick={closeSection}
          className="glass-hud fixed top-20 left-5 z-30 flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-semibold text-[var(--ink)] transition-transform hover:-translate-x-0.5 max-md:left-3"
        >
          <ChevronLeft size={16} />
          <span>Back to desk</span>
          <kbd className="font-mono-code rounded bg-[var(--glass-tint)] px-1.5 py-0.5 text-[11px] text-[var(--ink-muted)] max-sm:hidden">
            Esc
          </kbd>
        </button>
      )}

      {/* Bottom Dock */}
      {!listOpen && (
        <nav
          aria-label="Desk objects"
          className="glass-hud fixed bottom-4 left-1/2 z-20 flex max-w-[calc(100vw-24px)] -translate-x-1/2 items-center gap-1 overflow-x-auto rounded-full p-1.5 max-md:bottom-3"
        >
          {(
            [
              { id: 'laptop', key: '1', label: 'Projects' },
              { id: 'books', key: '2', label: 'Skills' },
              { id: 'phone', key: '3', label: 'Contact' },
              { id: 'memo', key: '4', label: 'About' }
            ] as const
          ).map((item) => {
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => (active ? closeSection() : openSection(item.id))}
                className={`flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-2 text-xs font-semibold transition-all duration-200 sm:text-sm ${
                  active
                    ? 'bg-[var(--accent)] text-[var(--accent-ink)] shadow-md'
                    : 'text-[var(--ink)] hover:bg-[var(--glass-tint)]'
                }`}
              >
                <span
                  className={`font-mono-code grid h-5 w-5 place-items-center rounded text-[11px] max-sm:hidden ${
                    active
                      ? 'bg-white/20 text-inherit'
                      : 'bg-[var(--glass-tint)] text-[var(--ink-muted)]'
                  }`}
                >
                  {item.key}
                </span>
                <span>{item.label}</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={cycleQuality}
            title={`${QUALITY_META[quality].label} — click to switch to ${QUALITY_META[quality].nextLabel} (Q)`}
            className="glass-hud flex h-10 cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-semibold text-[var(--ink)] transition-transform hover:-translate-y-0.5"
          >
            <Sparkles size={14} className={quality === 'ultra' ? 'text-[var(--accent)]' : ''} />
            <span className="max-sm:hidden">{QUALITY_META[quality].short}</span>
          </button>

          <button
            type="button"
            onClick={cycleMood}
            className="flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-2 text-xs font-semibold text-[var(--ink)] transition-colors hover:bg-[var(--glass-tint)] sm:text-sm"
          >
            <span className="font-mono-code grid h-5 w-5 place-items-center rounded bg-[var(--glass-tint)] text-[11px] text-[var(--ink-muted)] max-sm:hidden">
              L
            </span>
            <span>{MOOD_META[mood].short}</span>
          </button>
        </nav>
      )}

      {/* Detail Drawer */}
      <DetailDrawer
        section={listOpen ? null : activeSection}
        profileData={profileData}
        onClose={closeSection}
        onCopy={handleCopy}
      />

      {/* Plain List / No-WebGL Fallback */}
      <ListView
        open={listOpen}
        hasWebGL={hasWebGL}
        mood={mood}
        profileData={profileData}
        onCycleMood={cycleMood}
        onClose={() => setListOpen(false)}
        onCopy={handleCopy}
      />

      {/* Command Palette */}
      <CommandPalette
        open={paletteOpen}
        mood={mood}
        quality={quality}
        soundOn={soundOn}
        rainOn={rainOn}
        focusRunning={focusRunning}
        email={primaryEmail}
        onClose={() => setPaletteOpen(false)}
        onSelectSection={openSection}
        onCycleMood={cycleMood}
        onCycleQuality={cycleQuality}
        onSyncTimeMood={syncTimeMood}
        onToggleSound={toggleSound}
        onToggleRain={toggleRain}
        onToggleFocus={toggleFocus}
        onOpenList={() => setListOpen(true)}
        onCopyEmail={() => handleCopy(primaryEmail, 'Email')}
      />

      {/* Toast */}
      <Toast message={toastMsg} />
    </div>
  );
}
