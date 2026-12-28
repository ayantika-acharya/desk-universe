export type Mood = 'day' | 'sunset' | 'night';

export type QualityTier = 'lite' | 'balanced' | 'ultra';

export type DeskSection = 'laptop' | 'books' | 'phone' | 'memo';

export interface ProfileInfo {
  name: string;
  role: string;
  tagline: string;
  location: string;
  availability: string;
}

export interface AboutFact {
  label: string;
  value: string;
}

export interface AboutInfo {
  headline: string;
  bio: string;
  now: string[];
  facts: AboutFact[];
}

export interface ProjectItem {
  id: string;
  title: string;
  category: string;
  year: string;
  role?: string;
  summary: string;
  highlights?: string[];
  tech: string[];
  liveUrl?: string;
  repoUrl?: string;
}

export interface SkillGroup {
  group: string;
  items: string[];
}

export interface ContactItem {
  label: string;
  value: string;
  href: string;
  copyable?: boolean;
}

export interface ProfileData {
  profile: ProfileInfo;
  about: AboutInfo;
  projects: ProjectItem[];
  skills: SkillGroup[];
  contact: ContactItem[];
}
