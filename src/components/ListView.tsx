import { ArrowUpRight, Copy } from 'lucide-react';
import type { Mood, ProfileData } from '../types/profile';
import { MOOD_META, safeHref } from '../utils/format';

interface ListViewProps {
  open: boolean;
  hasWebGL: boolean;
  mood: Mood;
  profileData: ProfileData;
  onCycleMood: () => void;
  onClose: () => void;
  onCopy: (text: string, label: string) => void;
}

export function ListView({
  open,
  hasWebGL,
  mood,
  profileData,
  onCycleMood,
  onClose,
  onCopy
}: ListViewProps) {
  if (!open) return null;

  return (
    <section
      id="list-view"
      className="fixed inset-0 z-50 overflow-y-auto bg-[var(--bg)] px-6 py-12 text-[var(--ink)] max-md:px-4 max-md:py-8"
      aria-labelledby="list-title"
    >
      <div className="ambient-backdrop" aria-hidden="true">
        <div className="ambient-orb ambient-orb--key" />
        <div className="ambient-orb ambient-orb--fill" />
      </div>

      <div className="relative z-10 mx-auto max-w-4xl">
        <header className="flex flex-wrap items-start justify-between gap-6 border-b border-[var(--glass-border)] pb-8">
          <div>
            <p className="m-0 mb-2 text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
              {profileData.profile.role} · {profileData.profile.availability}
            </p>
            <h1
              id="list-title"
              className="font-display m-0 text-4xl font-medium leading-tight tracking-tight sm:text-5xl"
            >
              {profileData.profile.name}
            </h1>
            <p className="m-0 mt-3 max-w-xl text-base leading-relaxed text-[var(--ink-muted)]">
              {profileData.profile.tagline}
            </p>
            {!hasWebGL && (
              <p className="glass-item m-0 mt-4 rounded-xl px-4 py-2.5 text-sm">
                3D view is unavailable in this browser or device, so here is the full portfolio in a fast, readable layout.
              </p>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onCycleMood}
              className="glass-hud cursor-pointer rounded-full px-4 py-2 text-sm font-semibold text-[var(--ink)] transition-transform hover:-translate-y-0.5"
            >
              Mood: {MOOD_META[mood].short}
            </button>
            {hasWebGL && (
              <button
                type="button"
                onClick={onClose}
                className="cursor-pointer rounded-full bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-[var(--accent-ink)] shadow-md transition-transform hover:-translate-y-0.5"
              >
                Back to 3D desk
              </button>
            )}
          </div>
        </header>

        <div className="mt-10 flex flex-col gap-12">
          {/* About */}
          <section>
            <h2 className="font-display m-0 mb-4 text-2xl font-semibold tracking-tight">About</h2>
            <div className="glass-item rounded-2xl p-6">
              <p className="m-0 text-base leading-relaxed text-[var(--ink)]">
                {profileData.about.bio}
              </p>
            </div>
          </section>

          {/* Projects */}
          <section>
            <h2 className="font-display m-0 mb-4 text-2xl font-semibold tracking-tight">Projects</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {profileData.projects.map((p) => (
                <article key={p.id || p.title} className="glass-item flex flex-col gap-2 rounded-2xl p-5">
                  <div className="flex justify-between text-xs font-medium text-[var(--ink-muted)] tabular-nums">
                    <span>{p.category}</span>
                    <span>{p.year}</span>
                  </div>
                  <h3 className="m-0 text-lg font-bold tracking-tight">{p.title}</h3>
                  <p className="m-0 flex-1 text-sm leading-relaxed text-[var(--ink-muted)]">
                    {p.summary}
                  </p>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {p.tech.map((t) => (
                      <span
                        key={t}
                        className="rounded-lg bg-[var(--accent-soft)] px-2 py-0.5 text-xs font-medium"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                  <div className="mt-2 flex gap-4">
                    {p.liveUrl && (
                      <a
                        href={safeHref(p.liveUrl)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent)] hover:underline"
                      >
                        Live demo <ArrowUpRight size={13} />
                      </a>
                    )}
                    {p.repoUrl && (
                      <a
                        href={safeHref(p.repoUrl)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent)] hover:underline"
                      >
                        Source <ArrowUpRight size={13} />
                      </a>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </section>

          {/* Skills */}
          <section>
            <h2 className="font-display m-0 mb-4 text-2xl font-semibold tracking-tight">Skills</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              {profileData.skills.map((g) => (
                <article key={g.group} className="glass-item rounded-2xl p-5">
                  <h3 className="m-0 mb-3 text-base font-bold">{g.group}</h3>
                  <div className="flex flex-wrap gap-1.5">
                    {g.items.map((item) => (
                      <span
                        key={item}
                        className="rounded-lg bg-[var(--accent-soft)] px-2.5 py-1 text-xs font-medium"
                      >
                        {item}
                      </span>
                    ))}
                  </div>
                </article>
              ))}
            </div>
          </section>

          {/* Contact */}
          <section>
            <h2 className="font-display m-0 mb-4 text-2xl font-semibold tracking-tight">Contact</h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {profileData.contact.map((c) => {
                const isMail = c.href.startsWith('mailto:');
                return (
                  <div
                    key={c.label}
                    className="glass-item flex items-center justify-between gap-3 rounded-2xl p-4"
                  >
                    <a
                      href={safeHref(c.href)}
                      target={isMail ? undefined : '_blank'}
                      rel={isMail ? undefined : 'noopener noreferrer'}
                      className="min-w-0 flex-1 text-[var(--ink)] no-underline"
                    >
                      <span className="block text-xs font-semibold text-[var(--accent)]">{c.label}</span>
                      <span className="block truncate text-sm font-semibold">{c.value}</span>
                    </a>
                    {(c.copyable || isMail) && (
                      <button
                        type="button"
                        onClick={() => onCopy(c.value, c.label)}
                        aria-label={`Copy ${c.label}`}
                        className="grid h-8 w-8 cursor-pointer place-items-center rounded-full bg-[var(--glass-tint)] text-[var(--ink)]"
                      >
                        <Copy size={14} />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        <footer className="mt-14 border-t border-[var(--glass-border)] pt-6 text-sm text-[var(--ink-muted)]">
          All details are loaded from{' '}
          <code className="font-mono-code rounded bg-[var(--glass-tint)] px-1.5 py-0.5 text-xs">
            public/profile.json
          </code>
          . Edit that file anytime to personalize this desk.
        </footer>
      </div>
    </section>
  );
}
