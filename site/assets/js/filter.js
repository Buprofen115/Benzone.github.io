/* 设计作品列表：右上角筛选按钮与菜单，按 data-cat 过滤卡片 */
(function () {
    var filterBtn = document.getElementById('filterBtn');
    var filterMenu = document.getElementById('filterMenu');
    if (!filterBtn || !filterMenu) return;

    var filterLabel = filterBtn.querySelector('.filter-label');
    var workCount = document.getElementById('workCount');
    var workEmpty = document.getElementById('workEmpty');
    var filterOpts = Array.prototype.slice.call(filterMenu.querySelectorAll('.filter-opt'));
    var cards = Array.prototype.slice.call(document.querySelectorAll('.works-grid .work-card'));

    filterOpts.forEach(function (opt) {
        var cat = opt.getAttribute('data-cat');
        var n = cat === '全部'
            ? cards.length
            : cards.filter(function (card) {
                return card.getAttribute('data-cat') === cat;
            }).length;
        var cnt = opt.querySelector('.cnt');
        if (cnt) cnt.textContent = (n < 10 ? '0' : '') + n;
    });

    function applyFilter(cat) {
        var shown = 0;
        cards.forEach(function (card) {
            var match = cat === '全部' || card.getAttribute('data-cat') === cat;
            card.style.display = match ? '' : 'none';
            if (match) shown++;
        });
        if (workCount) {
            workCount.textContent = cat === '全部'
                ? cards.length + ' 个项目'
                : shown + ' / ' + cards.length + ' 个项目';
        }
        if (workEmpty) workEmpty.classList.toggle('show', shown === 0);
        if (filterLabel) filterLabel.textContent = cat === '全部' ? '筛选' : cat;
        filterBtn.classList.toggle('on', cat !== '全部');
        filterOpts.forEach(function (opt) {
            var on = opt.getAttribute('data-cat') === cat;
            opt.classList.toggle('active', on);
            opt.setAttribute('aria-checked', on ? 'true' : 'false');
        });
    }

    function closeMenu() {
        filterMenu.classList.remove('open');
        filterBtn.setAttribute('aria-expanded', 'false');
    }

    filterBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        var open = filterMenu.classList.toggle('open');
        filterBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });

    filterOpts.forEach(function (opt) {
        opt.addEventListener('click', function () {
            applyFilter(opt.getAttribute('data-cat'));
            closeMenu();
        });
    });

    document.addEventListener('click', function (e) {
        if (filterMenu.classList.contains('open') && !e.target.closest('.filter')) closeMenu();
    });

    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') closeMenu();
    });
})();
