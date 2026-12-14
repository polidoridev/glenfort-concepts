/* Glenfort — shared page behaviour: menu, reveals, work filters, enquiry form. */
(() => {
  const menu = document.querySelector('.menu-toggle');
  if (menu) {
    const glyph = menu.querySelector('.menu-glyph');
    const set = open => {
      menu.setAttribute('aria-expanded', String(open));
      document.body.classList.toggle('menu-open', open);
      glyph.textContent = open ? '−' : '+';
    };
    menu.addEventListener('click', () => set(menu.getAttribute('aria-expanded') !== 'true'));
    document.querySelectorAll('.main-nav a').forEach(a => a.addEventListener('click', () => set(false)));
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && document.body.classList.contains('menu-open')) { set(false); menu.focus(); } });
    matchMedia('(min-width: 861px)').addEventListener('change', e => { if (e.matches) set(false); });
  }

  const reveal = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) { entry.target.classList.add('in-view'); io.unobserve(entry.target); }
    }), {threshold: .08});
    reveal.forEach(el => io.observe(el));
  } else reveal.forEach(el => el.classList.add('in-view'));

  // Work page sector filters
  const filters = document.querySelectorAll('[data-filter]');
  const cases = [...document.querySelectorAll('[data-sector]')];
  const count = document.querySelector('[data-count]');
  filters.forEach(button => button.addEventListener('click', () => {
    const f = button.dataset.filter;
    filters.forEach(b => b.setAttribute('aria-pressed', String(b === button)));
    let shown = 0;
    cases.forEach(c => { const on = f === 'all' || c.dataset.sector.split(' ').includes(f); c.hidden = !on; if (on) { shown++; c.querySelectorAll('.reveal').forEach(r => r.classList.add('in-view')); } });
    if (count) count.textContent = `${shown} ${shown === 1 ? 'project' : 'projects'}`;
  }));

  // Enquiry form: compose an email in the visitor's own mail app (no form service).
  const form = document.querySelector('[data-enquiry]');
  if (form) form.addEventListener('submit', e => {
    e.preventDefault();
    if (!form.reportValidity()) return;
    const d = new FormData(form);
    const type = d.getAll('type').join(', ') || 'Not specified';
    const lines = [
      `Name: ${d.get('name')}`,
      d.get('company') ? `Company or practice: ${d.get('company')}` : '',
      d.get('phone') ? `Phone: ${d.get('phone')}` : '',
      `Project type: ${type}`,
      d.get('location') ? `Site location: ${d.get('location')}` : '',
      '',
      d.get('message')
    ].filter((l, i) => l !== '' || i === 5);
    const subject = `Project enquiry: ${type}`;
    location.href = `mailto:info@glenfort.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join('\n'))}`;
    const note = form.querySelector('[data-form-status]');
    if (note) note.textContent = 'Your email app should open with the enquiry ready to send. If it doesn’t, email info@glenfort.com directly.';
  });
})();
