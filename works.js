(() => {
  const controls = [...document.querySelectorAll('[data-filter]')];
  const cards = [...document.querySelectorAll('.works-card')];
  const count = document.getElementById('filter-count');
  function selectFilter(filter) {
    controls.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.filter === filter)));
    cards.forEach(c => c.hidden = filter !== 'all' && !c.dataset.category.split(' ').includes(filter));
    const visible = cards.filter(c => !c.hidden).length;
    count.textContent = visible + (visible === 1 ? ' case study' : ' case studies');
  }
  controls.forEach(b => b.addEventListener('click', () => selectFilter(b.dataset.filter)));
})();
