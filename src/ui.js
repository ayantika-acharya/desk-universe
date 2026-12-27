function escapeHtml(value = '') {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function safeHref(url = '#') {
  const trimmed = String(url).trim();
  if (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('mailto:') ||
    trimmed.startsWith('#')
  ) {
    return escapeHtml(trimmed);
  }
  return '#';
}

export function renderProjectsCards(projects = []) {
  if (!projects.length) {
    return '<p class="item-desc">Add projects in <code>public/profile.json</code> to display them here.</p>';
  }
  return projects
    .map((project) => {
      const tags = (project.tech || [])
        .map((t) => `<span class="tag">${escapeHtml(t)}</span>`)
        .join('');
      const liveLink = project.liveUrl
        ? `<a class="text-link" href="${safeHref(project.liveUrl)}" target="_blank" rel="noopener noreferrer">Live demo ↗</a>`
        : '';
      const repoLink = project.repoUrl
        ? `<a class="text-link" href="${safeHref(project.repoUrl)}" target="_blank" rel="noopener noreferrer">Source ↗</a>`
        : '';

      return `
        <article class="item-card">
          <div class="item-meta">
            <span>${escapeHtml(project.category || 'Project')}</span>
            <span>${escapeHtml(project.year || '')}</span>
          </div>
          <h3 class="item-title">${escapeHtml(project.title || 'Untitled Project')}</h3>
          <p class="item-desc">${escapeHtml(project.summary || '')}</p>
          ${tags ? `<div class="tag-row">${tags}</div>` : ''}
          ${liveLink || repoLink ? `<div class="card-links">${liveLink}${repoLink}</div>` : ''}
        </article>
      `;
    })
    .join('');
}

export function renderSkillsCards(skills = []) {
  if (!skills.length) {
    return '<p class="item-desc">Add skills in <code>public/profile.json</code> to display them here.</p>';
  }
  return skills
    .map((group) => {
      const tags = (group.items || [])
        .map((item) => `<span class="tag">${escapeHtml(item)}</span>`)
        .join('');
      return `
        <article class="item-card">
          <h3 class="item-title">${escapeHtml(group.group || 'Skills')}</h3>
          <div class="tag-row">${tags}</div>
        </article>
      `;
    })
    .join('');
}

export function renderContactCards(contact = []) {
  if (!contact.length) {
    return '<p class="item-desc">Add contact links in <code>public/profile.json</code> to display them here.</p>';
  }
  return contact
    .map(
      (item) => `
        <a class="contact-link" href="${safeHref(item.href)}" ${
          String(item.href || '').startsWith('mailto:')
            ? ''
            : 'target="_blank" rel="noopener noreferrer"'
        }>
          <div>
            <span class="contact-label">${escapeHtml(item.label || 'Link')}</span>
            <span class="contact-value">${escapeHtml(item.value || '')}</span>
          </div>
          <span aria-hidden="true">↗</span>
        </a>
      `
    )
    .join('');
}

export function renderPlainList(data) {
  return `
    <section class="list-section">
      <h2>Projects</h2>
      <div class="list-grid">${renderProjectsCards(data.projects)}</div>
    </section>
    <section class="list-section">
      <h2>Skills</h2>
      <div class="list-grid">${renderSkillsCards(data.skills)}</div>
    </section>
    <section class="list-section">
      <h2>Contact</h2>
      <div class="list-grid">${renderContactCards(data.contact)}</div>
    </section>
  `;
}
