import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Clock,
  CloudRain,
  Coffee,
  Copy,
  FileText,
  Laptop,
  List,
  Search,
  Smartphone,
  Sparkles,
  Sun,
  Volume2,
  VolumeX
} from 'lucide-react';
import type { DeskSection, Mood, QualityTier } from '../types/profile';
import { MOOD_META, QUALITY_META } from '../utils/format';

interface CommandAction {
  id: string;
  label: string;
  hint?: string;
  group: string;
  icon: React.ReactNode;
  run: () => void;
}

interface CommandPaletteProps {
  open: boolean;
  mood: Mood;
  quality: QualityTier;
  soundOn: boolean;
  rainOn: boolean;
  focusRunning: boolean;
  email: string;
  onClose: () => void;
  onSelectSection: (section: DeskSection) => void;
  onCycleMood: () => void;
  onCycleQuality: () => void;
  onSyncTimeMood: () => void;
  onToggleSound: () => void;
  onToggleRain: () => void;
  onToggleFocus: () => void;
  onOpenList: () => void;
  onCopyEmail: () => void;
}

export function CommandPalette({
  open,
  mood,
  quality,
  soundOn,
  rainOn,
  focusRunning,
  email,
  onClose,
  onSelectSection,
  onCycleMood,
  onCycleQuality,
  onSyncTimeMood,
  onToggleSound,
  onToggleRain,
  onToggleFocus,
  onOpenList,
  onCopyEmail
}: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const actions = useMemo<CommandAction[]>(
    () => [
      {
        id: 'projects',
        label: 'Open Projects (Laptop)',
        hint: '1',
        group: 'Navigate',
        icon: <Laptop size={16} />,
        run: () => onSelectSection('laptop')
      },
      {
        id: 'skills',
        label: 'Open Skills (Books)',
        hint: '2',
        group: 'Navigate',
        icon: <BookOpen size={16} />,
        run: () => onSelectSection('books')
      },
      {
        id: 'contact',
        label: 'Open Contact (Phone)',
        hint: '3',
        group: 'Navigate',
        icon: <Smartphone size={16} />,
        run: () => onSelectSection('phone')
      },
      {
        id: 'about',
        label: 'Open About & Now (Memo Pad)',
        hint: '4',
        group: 'Navigate',
        icon: <FileText size={16} />,
        run: () => onSelectSection('memo')
      },
      {
        id: 'list',
        label: 'Open Plain List View',
        group: 'Navigate',
        icon: <List size={16} />,
        run: onOpenList
      },
      {
        id: 'quality',
        label: `Realism Quality: ${QUALITY_META[quality].short} → ${QUALITY_META[quality].nextLabel}`,
        hint: 'Q',
        group: 'Atmosphere',
        icon: <Sparkles size={16} />,
        run: onCycleQuality
      },
      {
        id: 'mood',
        label: `Cycle Lighting → ${MOOD_META[mood].nextLabel}`,
        hint: 'L',
        group: 'Atmosphere',
        icon: <Sun size={16} />,
        run: onCycleMood
      },
      {
        id: 'sync-time',
        label: 'Sync Lighting to My Local Time',
        group: 'Atmosphere',
        icon: <Clock size={16} />,
        run: onSyncTimeMood
      },
      {
        id: 'rain',
        label: rainOn ? 'Turn Window Rain Off' : 'Turn Window Rain On',
        hint: 'R',
        group: 'Atmosphere',
        icon: <CloudRain size={16} />,
        run: onToggleRain
      },
      {
        id: 'sound',
        label: soundOn ? 'Mute Desk Soundscape' : 'Enable Desk Soundscape',
        hint: 'M',
        group: 'Atmosphere',
        icon: soundOn ? <VolumeX size={16} /> : <Volume2 size={16} />,
        run: onToggleSound
      },
      {
        id: 'focus',
        label: focusRunning ? 'Pause Focus Timer' : 'Start 25m Focus Timer (Mug)',
        group: 'Desk Tools',
        icon: <Coffee size={16} />,
        run: onToggleFocus
      },
      {
        id: 'copy-email',
        label: `Copy Email (${email})`,
        group: 'Desk Tools',
        icon: <Copy size={16} />,
        run: onCopyEmail
      }
    ],
    [
      mood,
      quality,
      soundOn,
      rainOn,
      focusRunning,
      email,
      onSelectSection,
      onCycleMood,
      onCycleQuality,
      onSyncTimeMood,
      onToggleSound,
      onToggleRain,
      onToggleFocus,
      onOpenList,
      onCopyEmail
    ]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return actions;
    return actions.filter(
      (a) => a.label.toLowerCase().includes(q) || a.group.toLowerCase().includes(q)
    );
  }, [actions, query]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
      window.setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  if (!open) return null;

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((i) => (i + 1) % Math.max(filtered.length, 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((i) => (i - 1 + Math.max(filtered.length, 1)) % Math.max(filtered.length, 1));
    } else if (e.key === 'Enter' && filtered[activeIndex]) {
      e.preventDefault();
      filtered[activeIndex].run();
      onClose();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/25 px-4 pt-[14vh] backdrop-blur-[3px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
    >
      <div
        className="glass-panel animate-fade-up w-full max-w-lg overflow-hidden rounded-2xl"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        <div className="flex items-center gap-2.5 border-b border-[var(--glass-border)] px-4 py-3.5">
          <Search size={17} className="shrink-0 text-[var(--ink-muted)]" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to an object, switch mood, toggle rain…"
            className="w-full border-0 bg-transparent text-sm text-[var(--ink)] outline-none placeholder:text-[var(--ink-muted)]"
          />
          <kbd className="font-mono-code rounded-md bg-[var(--glass-tint)] px-1.5 py-0.5 text-[11px] text-[var(--ink-muted)]">
            Esc
          </kbd>
        </div>

        <div className="max-h-80 overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <p className="m-0 px-3 py-6 text-center text-sm text-[var(--ink-muted)]">
              No matching commands.
            </p>
          ) : (
            filtered.map((item, idx) => {
              const active = idx === activeIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => {
                    item.run();
                    onClose();
                  }}
                  className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition-colors ${
                    active
                      ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                      : 'text-[var(--ink)] hover:bg-[var(--glass-tint)]'
                  }`}
                >
                  <span className="flex items-center gap-2.5 font-medium">
                    <span className="opacity-85">{item.icon}</span>
                    {item.label}
                  </span>
                  {item.hint ? (
                    <kbd
                      className={`font-mono-code rounded px-1.5 py-0.5 text-[11px] ${
                        active
                          ? 'bg-white/20 text-inherit'
                          : 'bg-[var(--glass-tint)] text-[var(--ink-muted)]'
                      }`}
                    >
                      {item.hint}
                    </kbd>
                  ) : (
                    <span className={`text-[11px] ${active ? 'opacity-80' : 'text-[var(--ink-muted)]'}`}>
                      {item.group}
                    </span>
                  )}
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
