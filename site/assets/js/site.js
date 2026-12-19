document.addEventListener('DOMContentLoaded', initHeadLink);
document.addEventListener('scroll', updateHeadLink, { passive: true });

let originalHeadLinkHTML = '';

function initHeadLink() {
    const headLink = document.querySelector('.head-link');
    if (headLink) {
        originalHeadLinkHTML = headLink.innerHTML;
    }
}

function updateHeadLink() {
    const headLink = document.querySelector('.head-link');
    if (!headLink) return;

    if (window.scrollY > 80) {
        const articleTitle = document.querySelector('.article-title');
        if (articleTitle) {
            const titleText = articleTitle.textContent.trim();
            if (headLink.textContent.trim() !== titleText) {
                headLink.textContent = titleText;
            }
        }
    } else if (originalHeadLinkHTML && headLink.innerHTML !== originalHeadLinkHTML) {
        headLink.innerHTML = originalHeadLinkHTML;
    }
}
