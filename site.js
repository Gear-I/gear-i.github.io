// Shared by index.html and links.html: the headshot viewer and the translate menu.

// ── Headshot viewer: any [data-expand-photo] button opens its image larger ──
document.querySelectorAll('[data-expand-photo]').forEach(button => {
    const photo = button.querySelector('img');

    const dialog = document.createElement('dialog');
    dialog.className = 'photo-dialog';
    dialog.setAttribute('aria-label', photo.alt);

    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'icon-btn photo-close';
    close.setAttribute('aria-label', 'Close photo');
    close.textContent = '✕';

    const large = document.createElement('img');
    large.src = photo.src;
    large.alt = photo.alt;

    dialog.append(close, large);
    document.body.append(dialog);

    button.addEventListener('click', () => dialog.showModal());
    close.addEventListener('click', () => dialog.close());
    // Clicks on the backdrop land on the dialog element itself.
    dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
});

// ── Translate menu: opens the published page in Google Translate ──
(function () {
    const menu = document.querySelector('.translate');
    if (!menu) return;

    menu.querySelectorAll('a[data-lang]').forEach(a => {
        const params = new URLSearchParams({ sl: 'en', tl: a.dataset.lang, u: menu.dataset.page });
        a.href = 'https://translate.google.com/translate?' + params;
    });

    document.addEventListener('click', e => {
        if (!menu.contains(e.target) || e.target.closest('a')) menu.open = false;
    });
    document.addEventListener('keydown', e => {
        if (e.key === 'Escape' && menu.open) {
            menu.open = false;
            menu.querySelector('summary').focus();
        }
    });
})();
