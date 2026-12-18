// ── GitHub repos: saved snapshot first, then live data via the Cloudflare Worker proxy ──

// The Tools list shows only digital forensics tools: the repos named here, plus
// any repo with one of the topics below on GitHub. Names are lowercase.
// To add a new tool, give its repo the "dfir" topic or add its name here.
const FORENSIC_TOOLS = [
    'corrobora',
    'corrobora-verify',
    'corrobora-mobile',
    'chronoscope',
    'chat-capture-to-html',
    'refak-rapid-evidence-forensic-acquisition-kit-',
];
const FORENSIC_TOPICS = ['dfir', 'digital-forensics', 'mobile-forensics'];

// Not counted in the "GitHub stars" figure. Forks aren't either.
const HIDDEN_REPOS = ['gear-i.github.io'];

function isForensicTool(repo) {
    return FORENSIC_TOOLS.includes(repo.name.toLowerCase())
        || (repo.topics || []).some(topic => FORENSIC_TOPICS.includes(topic));
}

// Per-repo icon shown next to the name (case-insensitive match on repo name).
// Add an entry here any time you want a specific repo to get its own icon —
// anything not listed falls back to DEFAULT_REPO_ICON.
const REPO_ICONS = {
    'corrobora': '🛡️',
};
const DEFAULT_REPO_ICON = '📦';

const REPO_FEED_URL = 'https://gear.ddenoon748.workers.dev';

// Feed values are outside text, so escape them.
function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
}

function repoRowHTML(repo) {
    const icon = REPO_ICONS[repo.name.toLowerCase()] || DEFAULT_REPO_ICON;
    const tags = (repo.topics || []).map(topic => `<span class="tag">${escapeHTML(topic)}</span>`).join('');
    return `
        <summary>
            <span class="repo-icon" aria-hidden="true">${icon}</span>
            <span class="repo-text">
                <span class="repo-name">${escapeHTML(repo.name)}</span>
                <span class="repo-meta">${escapeHTML(repo.language || '')}</span>
            </span>
        </summary>
        <div class="db">
            <p>${escapeHTML(repo.description || 'No description provided.')}</p>
            ${tags ? `<div class="tags">${tags}</div>` : ''}
            <p><a href="${escapeHTML(repo.html_url)}" target="_blank" rel="noopener noreferrer">View on GitHub ↗</a></p>
        </div>
    `;
}

function renderRepos(repos) {
    const ownedRepos = repos.filter(repo =>
        !repo.fork && !HIDDEN_REPOS.includes(repo.name.toLowerCase()));

    const tools = ownedRepos.filter(isForensicTool);

    document.getElementById('stat-tools').textContent = tools.length;
    document.getElementById('stat-stars').textContent =
        ownedRepos.reduce((sum, repo) => sum + (repo.stargazers_count || 0), 0);

    const projectList = document.querySelector('.projects-list');
    // When live data arrives, keep opened rows open and keyboard focus in place.
    const openRepos = new Set(Array.from(projectList.querySelectorAll('details[open]'), d => d.dataset.repo));
    const focused = projectList.contains(document.activeElement) ? document.activeElement : null;
    const focusedRepo = focused && focused.closest('details').dataset.repo;
    projectList.replaceChildren(...tools.map(repo => {
        const details = document.createElement('details');
        details.dataset.repo = repo.name;
        details.open = openRepos.has(repo.name);
        details.innerHTML = repoRowHTML(repo);
        return details;
    }));
    if (focused) {
        const row = Array.from(projectList.children).find(d => d.dataset.repo === focusedRepo);
        const target = row && row.querySelector(focused.tagName);
        if (target) target.focus({ preventScroll: true });
    }
}

async function loadRepos() {
    renderRepos(REPO_SNAPSHOT);
    try {
        const response = await fetch(REPO_FEED_URL);
        if (!response.ok) throw new Error(`Repo feed responded with ${response.status}`);
        const repos = await response.json();
        if (!Array.isArray(repos) || !repos.length) throw new Error('Repo feed was empty');
        renderRepos(repos);
    } catch (error) {
        console.warn('Live repo data unavailable, showing the saved copy:', error);
    }
}
document.addEventListener('DOMContentLoaded', loadRepos);
