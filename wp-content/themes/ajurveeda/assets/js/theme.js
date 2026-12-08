/* Ajurveeda theme — no dependencies. Motif draw-on-scroll, the mobile menu, the pick lists
   (price list / retreat dates) that feed the booking card/bar, "show more", the media filters. */
(() => {
	const d = document;

	/* Motifs draw once, when 60 % of the motif is inside the viewport above its bottom tenth — late
	   enough that the reader sees the strokes appear (at 25 % the 1–2 s draw was over by the time the
	   motif reached the reading zone). Hero motifs are on screen at load and draw at once. */
	const SHOW = 0.6, EDGE = 0.1;
	const run = (m) => { m.classList.remove('ajv-armed'); m.classList.add('ajv-run'); };
	const motifs = d.querySelectorAll('svg.ajv-motif:not(.ajv-run)');
	const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
	if (reduce || !('IntersectionObserver' in window)) {
		motifs.forEach(run);
	} else {
		const io = new IntersectionObserver((entries) => entries.forEach((e) => {
			if (e.isIntersecting) { run(e.target); io.unobserve(e.target); }
		}), { threshold: SHOW, rootMargin: '0px 0px -' + (EDGE * 100) + '% 0px' });
		motifs.forEach((m) => { m.classList.add('ajv-armed'); io.observe(m); });
		// Safety net for fast flicks, observers that never report and full-page screenshots: same rule.
		const sweep = () => motifs.forEach((m) => {
			if (m.classList.contains('ajv-run')) return;
			const r = m.getBoundingClientRect();
			const seen = Math.min(r.bottom, innerHeight * (1 - EDGE)) - Math.max(r.top, 0);
			if (r.width > 0 && r.height > 0 && seen / r.height >= SHOW) run(m);
		});
		setTimeout(sweep, 1500);
		let tick = 0;
		const later = () => { if (tick) return; tick = setTimeout(() => { tick = 0; sweep(); }, 200); };
		addEventListener('scroll', later, { passive: true });
		addEventListener('resize', later);   // a full-page screenshot grows the viewport instead of scrolling
	}

	/* Mobile menu: dropdown under the header, page stays scrollable (MOBILE-MENU.md). */
	const header = d.getElementById('ajv-header');
	const burger = d.querySelector('.ajv-burger');
	const panel = d.getElementById('ajv-mobnav');
	if (header && burger && panel) {
		let closing = null;
		const open = () => {
			clearTimeout(closing);
			panel.hidden = false;
			requestAnimationFrame(() => requestAnimationFrame(() => panel.classList.add('is-open')));
			header.classList.add('is-open');
			burger.setAttribute('aria-expanded', 'true');
			burger.setAttribute('aria-label', 'Sulge menüü');
		};
		const close = () => {
			if (panel.hidden) return;
			panel.classList.remove('is-open');
			header.classList.remove('is-open');
			burger.setAttribute('aria-expanded', 'false');
			burger.setAttribute('aria-label', 'Ava menüü');
			closing = setTimeout(() => { panel.hidden = true; }, reduce ? 0 : 420);
		};
		burger.addEventListener('click', () => (panel.hidden ? open() : close()));
		d.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
		d.addEventListener('click', (e) => { if (!panel.hidden && !header.contains(e.target)) close(); });
		panel.addEventListener('click', (e) => { if (e.target.closest('a')) close(); });
		matchMedia('(min-width: 900px)').addEventListener('change', (e) => { if (e.matches) close(); });
	}

	/* Booking card (desktop) / bar (mobile): mirrors the selected row. */
	const bar = d.getElementById('ajv-bar');
	const setBar = (data) => {
		if (!bar) return;
		const facts = { kestus: data.kestus, hind: data.hind, koht: data.koht, algus: data.algus, aeg: data.aeg };
		Object.entries(facts).forEach(([k, v]) => {
			const el = bar.querySelector(`[data-bar="${k}"]`);
			if (!el) return;
			el.textContent = v || '';
			const row = el.closest('[data-bar-fact]');
			if (row) row.hidden = !v;
		});
		const t = bar.querySelector('[data-bar="title"]');
		if (t && data.title !== undefined) t.textContent = data.title;
		const line = bar.querySelector('[data-bar="line"]');
		if (line) line.textContent = data.line || [data.kestus, data.hind, data.koht].filter(Boolean).join(' · ');
		const b = bar.querySelector('[data-bar="button"]');
		if (b && data.url) {
			b.href = data.url;
			if (data.external === '1') { b.target = '_blank'; b.rel = 'noopener'; b.dataset.track = 'event_register'; }
			else { b.removeAttribute('target'); b.removeAttribute('rel'); b.dataset.track = 'broneeri'; }
			if (data.name) b.dataset.trackName = data.name;
		}
	};

	/* Price list rows: the whole row selects; links inside it still navigate. */
	const picks = d.querySelectorAll('[data-pick]');
	picks.forEach((row) => {
		const select = () => {
			picks.forEach((r) => { r.classList.remove('is-selected'); r.setAttribute('aria-checked', 'false'); });
			row.classList.add('is-selected');
			row.setAttribute('aria-checked', 'true');
			setBar({ title: row.dataset.title, kestus: row.dataset.kestus, hind: row.dataset.hind, url: row.dataset.url, line: [row.dataset.kestus, row.dataset.hind].filter(Boolean).join(' · ') });
		};
		row.addEventListener('click', (e) => { if (e.target.closest('a')) return; select(); });
		row.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') { if (e.target !== row) return; e.preventDefault(); select(); } });
	});
	if (picks.length && !d.querySelector('[data-pick].is-selected')) picks[0].classList.add('is-selected');

	/* Retreat dates. */
	const dates = d.querySelectorAll('[data-date]');
	dates.forEach((row) => row.addEventListener('click', () => {
		dates.forEach((r) => { r.classList.remove('is-selected'); r.setAttribute('aria-checked', 'false'); });
		row.classList.add('is-selected');
		row.setAttribute('aria-checked', 'true');
		setBar({ title: row.dataset.title, koht: row.dataset.koht, hind: row.dataset.hind, algus: row.dataset.algus, url: row.dataset.url, external: row.dataset.external, name: row.dataset.name, line: [row.dataset.hind || 'hind täpsustamisel', row.dataset.koht].filter(Boolean).join(' · ') });
	}));
	if (location.hash.indexOf('#kuupaev-') === 0) {
		const el = d.getElementById(location.hash.slice(1));
		if (el && el.hasAttribute('data-date')) el.click();
	}

	/* "Veel postitusi": reveal the folded rows. */
	d.querySelectorAll('[data-more]').forEach((btn) => btn.addEventListener('click', (e) => {
		e.preventDefault();
		const list = btn.closest('section') && btn.closest('section').querySelector('[data-more-list]');
		if (list) list.querySelectorAll('.is-hidden').forEach((el) => { el.hidden = false; el.classList.remove('is-hidden'); });
		btn.parentElement.hidden = true;
	}));

	/* Media filters: Kõik / Kuula ja vaata / Loe — items and their group headings. */
	d.querySelectorAll('.ajv-filters').forEach((group) => {
		const root = group.closest('section');
		if (!root) return;
		group.querySelectorAll('[data-filter]').forEach((btn) => btn.addEventListener('click', () => {
			group.querySelectorAll('[data-filter]').forEach((b) => { b.classList.toggle('is-active', b === btn); b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'); });
			const f = btn.dataset.filter;
			root.querySelectorAll('[data-type]').forEach((it) => { it.hidden = !!f && it.dataset.type !== f; });
			root.querySelectorAll('[data-group]').forEach((g) => { g.hidden = !!f && g.dataset.group !== f; });
		}));
	});
})();
