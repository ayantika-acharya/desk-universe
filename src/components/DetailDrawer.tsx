import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  Copy,
  Sparkles,
  X
} from 'lucide-react';
import type { DeskSection, ProfileData, ProjectItem } from '../types/profile';
import { safeHref } from '../utils/format';

interface DetailDrawerProps {
  section: DeskSection | null;
  profileData: ProfileData;
  onClose: () => void;
  onCopy: (text: string, label: string) => void;
}

const SECTION_META: Record<DeskSection, { title: string; eyebrow: string }> = {
  laptop: { title: 'Projects', eyebrow: 'Laptop · Selected work' },
  books: { title: 'Skills', eyebrow: 'Books · Tools & languages' },
  phone: { title: 'Contact', eyebrow: 'Phone · Direct links' },
  memo: { title: 'About & Now', eyebrow: 'Memo Pad · Notes from the desk' }
};

export function DetailDrawer({
  section,
  profileData,
  onClose,
  onCopy
}: DetailDrawerProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    setSelectedProject(null);
    setSelectedCategory('All');
  }, [section]);

  const categories = useMemo(() => {
    const unique = Array.from(
      new Set(profileData.projects.map((p) => p.category).filter(Boolean))
    );
    return ['All', ...unique];
  }, [profileData.projects]);

  const filteredProjects = useMemo(() => {
    if (selectedCategory === 'All') return profileData.projects;
    return profileData.projects.filter((p) => p.category === selectedCategory);
  }, [profileData.projects, selectedCategory]);

  if (!section) return null;

  const meta = SECTION_META[section];

  const handleCopyClick = (text: string, label: string, key: string) => {
    onCopy(text, label);
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey(null), 1600);
  };

  return (
    <aside
      id="detail-drawer"
      className="glass-panel animate-drawer-in fixed right-3 top-20 bottom-20 z-30 flex w-[min(436px,calc(100vw-24px))] flex-col overflow-hidden rounded-3xl max-md:top-auto max-md:right-2 max-md:bottom-20 max-md:left-2 max-md:max-h-[54vh] max-md:w-auto"
      role="dialog"
      aria-modal="false"
      aria-labelledby="drawer-title"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3 border-b border-[var(--glass-border)] px-6 py-5">
        <div>
          <h2
            id="drawer-title"
            className="font-display m-0 text-2xl font-semibold leading-tight tracking-tight"
          >
            {selectedProject ? selectedProject.title : meta.title}
          </h2>
          <p className="m-0 mt-1 text-xs font-medium text-[var(--ink-muted)]">
            {selectedProject
              ? `${selectedProject.category} · ${selectedProject.year}${
                  selectedProject.role ? ` · ${selectedProject.role}` : ''
                }`
              : meta.eyebrow}
          </p>
        </div>
        <button
          type="button"
          onClick={selectedProject ? () => setSelectedProject(null) : onClose}
          aria-label={
            selectedProject ? 'Back to projects list' : 'Close panel and zoom out'
          }
          className="grid h-9 w-9 shrink-0 cursor-pointer place-items-center rounded-full bg-[var(--glass-tint)] text-[var(--ink)] transition-transform duration-200 hover:scale-105 hover:bg-[var(--glass-item-hover)]"
        >
          {selectedProject ? <ArrowLeft size={16} /> : <X size={17} />}
        </button>
      </div>

      {/* Body */}
      <div className="flex flex-1 flex-col gap-3 overflow-y-auto px-6 py-5">
        {/* PROJECTS */}
        {section === 'laptop' && !selectedProject && (
          <>
            {categories.length > 1 && (
              <div className="mb-1 flex flex-wrap gap-1.5" role="tablist" aria-label="Filter projects">
                {categories.map((cat) => {
                  const active = cat === selectedCategory;
                  return (
                    <button
                      key={cat}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setSelectedCategory(cat)}
                      className={`cursor-pointer rounded-full px-3 py-1 text-xs font-semibold transition-all duration-200 ${
                        active
                          ? 'bg-[var(--accent)] text-[var(--accent-ink)] shadow-sm'
                          : 'bg-[var(--glass-tint)] text-[var(--ink-muted)] hover:text-[var(--ink)]'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            )}

            {filteredProjects.map((project, idx) => (
              <article
                key={project.id || project.title}
                style={{ animationDelay: `${idx * 55}ms` }}
                className="glass-item animate-fade-up flex flex-col gap-2 rounded-2xl p-4 transition-transform duration-200 hover:-translate-y-0.5"
              >
                <div className="flex items-center justify-between text-xs font-medium text-[var(--ink-muted)] tabular-nums">
                  <span>{project.category}</span>
                  <span>{project.year}</span>
                </div>
                <h3 className="m-0 text-base font-bold leading-snug tracking-tight">
                  {project.title}
                </h3>
                <p className="m-0 text-sm leading-relaxed text-[var(--ink-muted)]">
                  {project.summary}
                </p>
                {project.tech.length > 0 && (
                  <div className="mt-0.5 flex flex-wrap gap-1.5">
                    {project.tech.map((t) => (
                      <span
                        key={t}
                        className="rounded-lg bg-[var(--accent-soft)] px-2 py-0.5 text-xs font-medium"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                )}
                <div className="mt-1.5 flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => setSelectedProject(project)}
                    className="cursor-pointer rounded-full bg-[var(--glass-tint)] px-3 py-1 text-xs font-semibold text-[var(--ink)] transition-colors hover:bg-[var(--accent)] hover:text-[var(--accent-ink)]"
                  >
                    Case study
                  </button>
                  {project.liveUrl && (
                    <a
                      href={safeHref(project.liveUrl)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent)] underline-offset-4 hover:underline"
                    >
                      Live demo <ArrowUpRight size={13} />
                    </a>
                  )}
                  {project.repoUrl && (
                    <a
                      href={safeHref(project.repoUrl)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent)] underline-offset-4 hover:underline"
                    >
                      Source <ArrowUpRight size={13} />
                    </a>
                  )}
                </div>
              </article>
            ))}
          </>
        )}

        {/* PROJECT CASE STUDY DETAIL */}
        {section === 'laptop' && selectedProject && (
          <div className="animate-fade-up flex flex-col gap-4">
            <button
              type="button"
              onClick={() => setSelectedProject(null)}
              className="inline-flex w-fit cursor-pointer items-center gap-1.5 text-xs font-semibold text-[var(--ink-muted)] hover:text-[var(--ink)]"
            >
              <ArrowLeft size={14} /> All projects
            </button>

            <div className="glass-item rounded-2xl p-4">
              <p className="m-0 text-sm leading-relaxed text-[var(--ink)]">
                {selectedProject.summary}
              </p>
            </div>

            {selectedProject.highlights && selectedProject.highlights.length > 0 && (
              <div className="glass-item rounded-2xl p-4">
                <h3 className="m-0 mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
                  <Sparkles size={13} /> Highlights
                </h3>
                <ul className="m-0 flex list-disc flex-col gap-2 pl-4 text-sm leading-relaxed text-[var(--ink-muted)]">
                  {selectedProject.highlights.map((h, i) => (
                    <li key={i}>{h}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="glass-item rounded-2xl p-4">
              <h3 className="m-0 mb-2 text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                Built with
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {selectedProject.tech.map((t) => (
                  <span
                    key={t}
                    className="rounded-lg bg-[var(--accent-soft)] px-2.5 py-1 text-xs font-medium"
                  >
                    {t}
                  </span>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {selectedProject.liveUrl && (
                <a
                  href={safeHref(selectedProject.liveUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-[var(--accent-ink)] shadow-sm transition-transform hover:-translate-y-0.5"
                >
                  Open live demo <ArrowUpRight size={15} />
                </a>
              )}
              {selectedProject.repoUrl && (
                <a
                  href={safeHref(selectedProject.repoUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="glass-item inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold text-[var(--ink)] transition-transform hover:-translate-y-0.5"
                >
                  View source <ArrowUpRight size={15} />
                </a>
              )}
            </div>
          </div>
        )}

        {/* SKILLS */}
        {section === 'books' &&
          profileData.skills.map((group, idx) => (
            <article
              key={group.group}
              style={{ animationDelay: `${idx * 60}ms` }}
              className="glass-item animate-fade-up flex flex-col gap-2.5 rounded-2xl p-4"
            >
              <h3 className="m-0 text-base font-bold tracking-tight">{group.group}</h3>
              <div className="flex flex-wrap gap-1.5">
                {group.items.map((item) => (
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

        {/* CONTACT */}
        {section === 'phone' &&
          profileData.contact.map((item, idx) => {
            const isMail = item.href.startsWith('mailto:');
            const copied = copiedKey === item.label;
            return (
              <div
                key={item.label}
                style={{ animationDelay: `${idx * 55}ms` }}
                className="glass-item animate-fade-up flex items-center justify-between gap-2 rounded-2xl p-4 transition-transform duration-200 hover:translate-x-1"
              >
                <a
                  href={safeHref(item.href)}
                  target={isMail ? undefined : '_blank'}
                  rel={isMail ? undefined : 'noopener noreferrer'}
                  className="flex min-w-0 flex-1 flex-col text-[var(--ink)] no-underline"
                >
                  <span className="text-xs font-semibold text-[var(--accent)]">
                    {item.label}
                  </span>
                  <span className="mt-0.5 truncate text-sm font-semibold">
                    {item.value}
                  </span>
                </a>
                <div className="flex shrink-0 items-center gap-1.5">
                  {(item.copyable || isMail) && (
                    <button
                      type="button"
                      onClick={() => handleCopyClick(item.value, item.label, item.label)}
                      aria-label={`Copy ${item.label}`}
                      className="grid h-8 w-8 cursor-pointer place-items-center rounded-full bg-[var(--glass-tint)] text-[var(--ink)] transition-colors hover:bg-[var(--accent)] hover:text-[var(--accent-ink)]"
                    >
                      {copied ? <Check size={14} /> : <Copy size={14} />}
                    </button>
                  )}
                  <a
                    href={safeHref(item.href)}
                    target={isMail ? undefined : '_blank'}
                    rel={isMail ? undefined : 'noopener noreferrer'}
                    aria-label={`Open ${item.label}`}
                    className="grid h-8 w-8 place-items-center rounded-full bg-[var(--glass-tint)] text-[var(--ink)] transition-colors hover:bg-[var(--glass-item-hover)]"
                  >
                    <ArrowUpRight size={15} />
                  </a>
                </div>
              </div>
            );
          })}

        {/* ABOUT / NOW (MEMO PAD) */}
        {section === 'memo' && (
          <div className="animate-fade-up flex flex-col gap-3">
            <div className="glass-item rounded-2xl p-4">
              <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-soft)] px-2.5 py-1 text-xs font-semibold text-[var(--accent)]">
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
                {profileData.profile.availability}
              </div>
              <h3 className="font-display m-0 text-xl font-medium leading-snug">
                {profileData.about.headline}
              </h3>
              <p className="m-0 mt-2 text-sm leading-relaxed text-[var(--ink-muted)]">
                {profileData.about.bio}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-2">
              {profileData.about.facts.map((f) => (
                <div
                  key={f.label}
                  className="glass-item flex items-center justify-between rounded-xl px-4 py-2.5 text-sm"
                >
                  <span className="text-xs font-semibold text-[var(--ink-muted)]">
                    {f.label}
                  </span>
                  <span className="font-semibold">{f.value}</span>
                </div>
              ))}
            </div>

            <div className="glass-item rounded-2xl p-4">
              <h3 className="m-0 mb-2 text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
                Currently / Now
              </h3>
              <ul className="m-0 flex list-disc flex-col gap-2 pl-4 text-sm leading-relaxed text-[var(--ink-muted)]">
                {profileData.about.now.map((line, i) => (
                  <li key={i}>{line}</li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
