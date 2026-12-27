import './styles.css';
import { createDeskScene, isWebGLAvailable } from './three/scene.js';
import {
  renderProjectsCards,
  renderSkillsCards,
  renderContactCards,
  renderPlainList
} from './ui.js';

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const isFinePointer = window.matchMedia('(pointer: fine)').matches;

const els = {
  html: document.documentElement,
  loader: document.getElementById('loader'),
  loaderFill: document.getElementById('loader-fill'),
  canvas: document.getElementById('scene-canvas'),
  cursorDot: document.getElementById('cursor-dot'),
  cursorRing: document.getElementById('cursor-ring'),
  cursorLabel: document.getElementById('cursor-label'),
  ambientPointer: document.getElementById('ambient-pointer'),
  hudName: document.getElementById('hud-name'),
  hudRole: document.getElementById('hud-role'),
  heroCaption: document.getElementById('hero-caption'),
  heroTagline: document.getElementById('hero-tagline'),
  btnTheme: document.getElementById('btn-theme'),
  iconSun: document.getElementById('icon-sun'),
  iconMoon: document.getElementById('icon-moon'),
  themeLabel: document.getElementById('theme-label'),
  dockLampLabel: document.getElementById('dock-lamp-label'),
  btnListView: document.getElementById('btn-list-view'),
  btnBackTo3d: document.getElementById('btn-back-to-3d'),
  btnListTheme: document.getElementById('btn-list-theme'),
  btnBack: document.getElementById('btn-back'),
  btnDrawerClose: document.getElementById('btn-drawer-close'),
  drawer: document.getElementById('detail-drawer'),
  drawerEyebrow: document.getElementById('drawer-eyebrow'),
  drawerTitle: document.getElementById('drawer-title'),
  drawerBody: document.getElementById('drawer-body'),
  listView: document.getElementById('list-view'),
  listTitle: document.getElementById('list-title'),
  listSubtitle: document.getElementById('list-subtitle'),
  listContent: document.getElementById('list-content'),
  fallbackNotice: document.getElementById('fallback-notice'),
  dockButtons: Array.from(document.querySelectorAll('.dock-btn'))
};

let profileData = {
  profile: {
    name: 'Your Name',
    role: 'Student & Developer',
    tagline: 'Click the laptop, books, phone, or lamp to explore.'
  },
  projects: [],
  skills: [],
  contact: []
};

let sceneApi = null;
let isNight = false;
let activeObject = null;
let listOpen = false;
let hasWebGL = false;

function setTheme(nextNight) {
  isNight = Boolean(nextNight);
  els.html.dataset.theme = isNight ? 'night' : 'day';
  els.iconSun.classList.toggle('is-hidden', isNight);
  els.iconMoon.classList.toggle('is-hidden', !isNight);
  els.themeLabel.textContent = isNight ? 'Night' : 'Day';
  els.dockLampLabel.textContent = isNight ? 'Day mode' : 'Night mode';
  els.btnTheme.setAttribute(
    'aria-label',
    isNight ? 'Switch to day mode' : 'Switch to night mode'
  );
  sceneApi?.setTheme(isNight);
}

function updateDockState() {
  els.dockButtons.forEach((btn) => {
    const id = btn.dataset.object;
    btn.classList.toggle('is-active', id === activeObject);
  });
}

function openSection(id) {
  if (id === 'lamp') {
    setTheme(!isNight);
    return;
  }

  activeObject = id;
  updateDockState();
  sceneApi?.focusObject(id);

  els.heroCaption.classList.add('is-hidden-soft');
  els.btnBack.classList.remove('is-hidden');
  els.drawer.classList.remove('is-hidden');

  if (id === 'laptop') {
    els.drawerTitle.textContent = 'Projects';
    els.drawerEyebrow.textContent = 'Laptop · Selected work';
    els.drawerBody.innerHTML = renderProjectsCards(profileData.projects);
  } else if (id === 'books') {
    els.drawerTitle.textContent = 'Skills';
    els.drawerEyebrow.textContent = 'Books · Tools & languages';
    els.drawerBody.innerHTML = renderSkillsCards(profileData.skills);
  } else if (id === 'phone') {
    els.drawerTitle.textContent = 'Contact';
    els.drawerEyebrow.textContent = 'Phone · Direct links';
    els.drawerBody.innerHTML = renderContactCards(profileData.contact);
  }
}

function closeSection() {
  activeObject = null;
  updateDockState();
  els.drawer.classList.add('is-hidden');
  els.btnBack.classList.add('is-hidden');
  els.heroCaption.classList.remove('is-hidden-soft');
  sceneApi?.resetView();
}

function toggleListView(forceOpen) {
  listOpen = typeof forceOpen === 'boolean' ? forceOpen : !listOpen;
  els.listView.classList.toggle('is-hidden', !listOpen);
  els.btnListView.setAttribute('aria-expanded', String(listOpen));
  document.body.classList.toggle('list-open', listOpen);

  if (listOpen) {
    els.listContent.innerHTML = renderPlainList(profileData);
    els.btnBackTo3d.classList.toggle('is-hidden', !hasWebGL);
  }
}

function applyProfileToUI(data) {
  const { name, role, tagline } = data.profile || {};
  if (name) {
    els.hudName.textContent = name;
    els.listTitle.textContent = name;
    document.title = `${name} — Desk Universe`;
  }
  if (role) {
    els.hudRole.textContent = role;
  }
  if (tagline) {
    els.heroTagline.textContent = tagline;
    els.listSubtitle.textContent = tagline;
  }
  els.listContent.innerHTML = renderPlainList(data);
  sceneApi?.setProfileData(data);
}

function setupCustomCursor() {
  if (!isFinePointer || reducedMotion) return;
  document.body.classList.add('has-custom-cursor');

  let mx = window.innerWidth / 2;
  let my = window.innerHeight / 2;
  let rx = mx;
  let ry = my;
  let ax = mx;
  let ay = my;

  window.addEventListener('pointermove', (e) => {
    mx = e.clientX;
    my = e.clientY;
    els.cursorDot.style.transform = `translate(${mx}px, ${my}px) translate(-50%, -50%)`;
  });

  function follow() {
    rx += (mx - rx) * 0.16;
    ry += (my - ry) * 0.16;
    els.cursorRing.style.transform = `translate(${rx}px, ${ry}px) translate(-50%, -50%)`;

    if (els.ambientPointer) {
      ax += (mx - ax) * 0.05;
      ay += (my - ay) * 0.05;
      els.ambientPointer.style.transform = `translate3d(${ax}px, ${ay}px, 0) translate(-50%, -50%)`;
    }
    requestAnimationFrame(follow);
  }
  requestAnimationFrame(follow);
}

function updateCursorHover(id, label) {
  if (!isFinePointer || reducedMotion) return;
  const active = Boolean(id);
  els.cursorDot.classList.toggle('is-hovering', active);
  els.cursorRing.classList.toggle('is-hovering', active);
  els.cursorLabel.textContent = active ? label : '';
}

async function loadProfile() {
  try {
    const res = await fetch('./profile.json');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    profileData = await res.json();
  } catch (err) {
    console.warn('Could not load profile.json; using defaults.', err);
  }
  applyProfileToUI(profileData);
}

function bindEvents() {
  els.btnTheme.addEventListener('click', () => setTheme(!isNight));
  els.btnListTheme.addEventListener('click', () => setTheme(!isNight));
  els.btnListView.addEventListener('click', () => toggleListView(true));
  els.btnBackTo3d.addEventListener('click', () => toggleListView(false));
  els.btnBack.addEventListener('click', closeSection);
  els.btnDrawerClose.addEventListener('click', closeSection);

  els.dockButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.object;
      if (id === 'lamp') setTheme(!isNight);
      else if (activeObject === id) closeSection();
      else openSection(id);
    });
  });

  window.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

    if (e.key === 'Escape') {
      if (listOpen && hasWebGL) toggleListView(false);
      else if (activeObject) closeSection();
    } else if (e.key === '1' && !listOpen) {
      openSection('laptop');
    } else if (e.key === '2' && !listOpen) {
      openSection('books');
    } else if (e.key === '3' && !listOpen) {
      openSection('phone');
    } else if (e.key.toLowerCase() === 'l') {
      setTheme(!isNight);
    }
  });

  window.addEventListener('beforeunload', () => {
    sceneApi?.dispose();
  });
}

async function init() {
  els.loaderFill.style.width = '40%';
  bindEvents();
  setupCustomCursor();
  await loadProfile();
  els.loaderFill.style.width = '75%';

  hasWebGL = isWebGLAvailable();
  if (hasWebGL) {
    try {
      sceneApi = createDeskScene({
        canvas: els.canvas,
        reducedMotion,
        onHoverChange: updateCursorHover,
        onSelectObject: openSection,
        onToggleTheme: () => setTheme(!isNight)
      });
      sceneApi.setProfileData(profileData);
    } catch (err) {
      console.warn('3D scene failed to initialize, falling back to list view.', err);
      hasWebGL = false;
    }
  }

  if (!hasWebGL) {
    els.fallbackNotice.classList.remove('is-hidden');
    toggleListView(true);
  }

  els.loaderFill.style.width = '100%';
  window.setTimeout(() => {
    els.loader.classList.add('is-done');
  }, reducedMotion ? 80 : 320);
}

init();
