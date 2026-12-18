document.addEventListener('DOMContentLoaded', initPage);
document.addEventListener('scroll', updateHeadLink);

let originalHeadLinkHTML = '';
let svgObject = null;

function initPage() {
    const headLink = document.querySelector('.head-link');
    if (headLink) {
        originalHeadLinkHTML = headLink.innerHTML;
    }

    if (document.getElementById('fullpage')) {
        new fullpage('#fullpage', {
            autoScrolling: true,
            scrollHorizontally: true,
        });
    }

    svgObject = document.getElementById('arrow-down');
    if (svgObject) {
        svgObject.addEventListener('load', initSVGInteractions);
    }
}

function initSVGInteractions() {
    const svgDoc = svgObject.contentDocument;
    if (!svgDoc) return;
    const path = svgDoc.querySelector('path');
    if (!path) return;

    svgObject.addEventListener('mouseenter', () => {
        path.setAttribute('stroke-width', '3');
    });

    svgObject.addEventListener('mouseleave', () => {
        path.setAttribute('stroke-width', '1');
    });
}

function updateHeadLink() {
    const headLink = document.querySelector('.head-link');
    if (!headLink) return;

    if (window.scrollY > 80) {
        const articleTitle = document.querySelector('.article-title');
        if (articleTitle) {
            headLink.textContent = articleTitle.textContent;
        }
    } else if (originalHeadLinkHTML) {
        headLink.innerHTML = originalHeadLinkHTML;
    }
}
