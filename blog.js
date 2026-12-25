/**
 * Latest posts from The Corrobora Briefing (hosted on Blogger), rendered as cards.
 *
 * Used by index.html and links.html. Any element with [data-blog-feed] is
 * filled with up to data-count post cards (default 4); the closest
 * [data-blog-section] wrapper stays hidden until at least one card renders,
 * so a slow or failed feed simply leaves the section out.
 *
 * Blogger's JSON feed doesn't send CORS headers, so fetch() is blocked from
 * another origin. The feed's JSONP mode (alt=json-in-script) works from any
 * page. Every value from the feed is written with textContent, never as HTML.
 */
(function () {
    const BLOG_URL = 'https://briefing.corroboratechnologies.com';
    const CALLBACK = '__ddBlogFeed';

    // Feed summaries are plain text with HTML entities (&nbsp; etc.).
    function decode(s) {
        return new DOMParser().parseFromString(s || '', 'text/html').body.textContent || '';
    }

    function excerpt(raw, n) {
        let s = decode(raw).replace(/\s+/g, ' ').trim();
        // Drop the image-credit line and bare "Introduction" heading that open some posts.
        s = s.replace(/^Note:\s*Image was created by .*?Version\s*/i, '').replace(/^Introduction\s+/i, '');
        // Drop the issue line that opens each Briefing edition.
        s = s.replace(/^The Corrobora Briefing\s*\|\s*Issue\s*\d+\s*\|\s*[A-Z][a-z]+\s+\d{4}\s*/, '');
        // The feed drops paragraph breaks, which glues sentences together ("LLC.The").
        s = s.replace(/([a-z]{2}|[A-Z]{2})([.!?])(?=[A-Z][a-z]*\s)/g, '$1$2 ');
        return s.length > n ? s.slice(0, n - 1).replace(/[\s,;:.-]+\S*$/, '') + '…' : s;
    }

    function el(tag, className, text) {
        const node = document.createElement(tag);
        if (className) node.className = className;
        if (text) node.textContent = text;
        return node;
    }

    function card(entry, isNewest) {
        const link = (entry.link || []).find(l => l.rel === 'alternate');
        if (!link || !/^https:\/\//.test(link.href)) return null;
        const title = (entry.title && entry.title.$t || '').trim();
        const published = new Date(entry.published && entry.published.$t);

        const a = el('a', 'feat');
        a.href = link.href;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';

        const top = el('span', 'feat-top');
        top.appendChild(el('span', 'feat-kind', 'Briefing'));
        // Only call the newest post "New" while it actually is.
        if (isNewest && Date.now() - published < 30 * 86400000) top.appendChild(el('span', 'feat-badge', 'New'));

        if (!isNaN(published)) {
            top.appendChild(el('span', 'feat-when', published.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })));
        }

        a.appendChild(top);
        a.appendChild(el('span', 'feat-title', title || 'Untitled post'));
        const sub = excerpt(entry.summary && entry.summary.$t, 200);
        if (sub) a.appendChild(el('span', 'feat-sub', sub));
        return a;
    }

    const grids = document.querySelectorAll('[data-blog-feed]');
    if (!grids.length) return;
    const max = Math.max(...Array.from(grids, g => parseInt(g.dataset.count, 10) || 4));

    window[CALLBACK] = function (data) {
        const entries = (data && data.feed && data.feed.entry) || [];
        grids.forEach(grid => {
            const count = parseInt(grid.dataset.count, 10) || 4;
            entries.slice(0, count).forEach((entry, i) => {
                const c = card(entry, i === 0);
                if (c) grid.appendChild(c);
            });
            const section = grid.closest('[data-blog-section]');
            if (section && grid.children.length) section.hidden = false;
        });
        delete window[CALLBACK];
    };

    const script = document.createElement('script');
    script.src = `${BLOG_URL}/feeds/posts/summary?alt=json-in-script&max-results=${max}&callback=${CALLBACK}`;
    script.async = true;
    document.body.appendChild(script);
})();
