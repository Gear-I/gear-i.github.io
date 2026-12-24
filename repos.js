// ── GitHub repos: saved snapshot first, then live data via the Cloudflare Worker proxy ──

// The Tools list shows your own repos that are about digital forensics. A new repo
// is picked up by itself when its name, description or topics on GitHub mention
// "forensic", "DFIR" or "incident response".
const FORENSIC_WORDS = /forensic|\bdfir\b|incident[\s-]response/i;

// Forensic tools whose GitHub text uses none of those words. Names are lowercase.
const ALSO_FORENSIC = ['chronoscope'];

// Never listed, even when the text matches. Forks are never listed either.
const HIDDEN_REPOS = ['gear-i.github.io'];

function isForensicTool(repo) {
    const text = [repo.name, repo.description || '', ...(repo.topics || [])].join(' ');
    return ALSO_FORENSIC.includes(repo.name.toLowerCase()) || FORENSIC_WORDS.test(text);
}

// Icon files in imgs/tools, by lowercase repo name. A tool that isn't listed
// here gets DEFAULT_TOOL_ICON.
const TOOL_ICONS = {
    'corrobora': 'corrobora.png',
    'corrobora-autopsy': 'corrobora-autopsy.svg',
    'corrobora-verify': 'corrobora-verify.png',
    'corrobora-mobile': 'corrobora-mobile.png',
    'chronoscope': 'chronoscope.png',
    'chat-capture-to-html': 'chat-capture-to-html.svg',
    'refak-rapid-evidence-forensic-acquisition-kit-': 'refak.svg',
};
const DEFAULT_TOOL_ICON = 'default.svg';

// Tried in order. The worker sometimes hits GitHub's request limit, so the
// visitor's browser then asks GitHub directly.
const REPO_FEED_URLS = [
    'https://gear.ddenoon748.workers.dev',
    'https://api.github.com/users/Gear-I/repos?sort=updated&per_page=100',
];

// Feed values are outside text, so escape them.
function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
}

function repoRowHTML(repo) {
    const icon = TOOL_ICONS[repo.name.toLowerCase()] || DEFAULT_TOOL_ICON;
    const tags = (repo.topics || []).map(topic => `<span class="tag">${escapeHTML(topic)}</span>`).join('');
    return `
        <summary>
            <img class="tool-icon" src="imgs/tools/${icon}" width="48" height="48" alt="" />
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
    const tools = repos.filter(repo =>
        !repo.fork && !HIDDEN_REPOS.includes(repo.name.toLowerCase()) && isForensicTool(repo));

    document.getElementById('stat-tools').textContent = tools.length;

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
    for (const url of REPO_FEED_URLS) {
        try {
            const response = await fetch(url);
            if (!response.ok) throw new Error(`Repo feed responded with ${response.status}`);
            const repos = await response.json();
            if (!Array.isArray(repos) || !repos.length) throw new Error('Repo feed was empty');
            renderRepos(repos);
            return;
        } catch (error) {
            console.warn(`No repo data from ${url}:`, error);
        }
    }
    console.warn('Live repo data unavailable, showing the saved copy.');
}
document.addEventListener('DOMContentLoaded', loadRepos);
