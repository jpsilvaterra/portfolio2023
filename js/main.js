(() => {
    'use strict';

    const root = document.documentElement;
    const EN = root.lang.toLowerCase().startsWith('en');
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
    const $ = (s, c = document) => c.querySelector(s);
    const $$ = (s, c = document) => [...c.querySelectorAll(s)];
    const announce = $('[data-announce]');
    const hasGsap = !!(window.gsap && window.ScrollTrigger);

    /* ── Relógio de Ourinhos ───────────────────────────────── */
    const fmt = new Intl.DateTimeFormat(EN ? 'en-US' : 'pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo' });
    const tick = () => $$('[data-clock]').forEach(c => { c.textContent = fmt.format(new Date()); });
    tick(); setInterval(tick, 15000);

    /* ── Números: valor final reserva a largura, nada pula ─── */
    const formatNum = (n, el) => {
        const dec = Number(el.dataset.decimals || 0);
        return (el.dataset.prefix || '') + n.toLocaleString(EN ? 'en-US' : 'pt-BR', { minimumFractionDigits: dec, maximumFractionDigits: dec }) + (el.dataset.suffix || '');
    };
    $$('[data-count]').forEach(el => {
        const final = formatNum(Number(el.dataset.count), el);
        el.innerHTML = `<span class="ghost" aria-hidden="true">${final}</span><span class="live">${final}</span>`;
        el.setAttribute('aria-label', final);
    });

    /* ── Manifesto: quebra em palavras para acender uma a uma ─ */
    const words = [];
    $$('[data-words]').forEach(p => {
        const text = p.textContent.trim().replace(/\s+/g, ' ');
        p.innerHTML = `<span class="sr">${text}</span>` + text.split(' ').map(w => `<span class="w" aria-hidden="true">${w}</span>`).join(' ');
        words.push(...$$('.w', p));
    });

    /* ── Menu ──────────────────────────────────────────────── */
    const menu = $('#menu');
    const menuBtn = $('.menu-btn');
    const menuLabel = $('.menu-btn__label');
    let lenis = null;
    const setMenu = open => {
        menu.classList.toggle('is-open', open);
        menuBtn.setAttribute('aria-expanded', String(open));
        menuLabel.textContent = open ? (EN ? 'Close' : 'Fechar') : 'Menu';
        if (lenis) open ? lenis.stop() : lenis.start();
        else root.style.overflow = open ? 'hidden' : '';
    };
    menuBtn.addEventListener('click', () => setMenu(!menu.classList.contains('is-open')));
    addEventListener('keydown', e => { if (e.key === 'Escape' && menu.classList.contains('is-open')) { setMenu(false); menuBtn.focus(); } });

    /* Links internos: rolagem suave via Lenis quando existir */
    document.addEventListener('click', e => {
        const a = e.target.closest('a[href^="#"]');
        if (!a) return;
        const target = document.querySelector(a.getAttribute('href'));
        if (!target) return;
        e.preventDefault();
        const wasOpen = menu.classList.contains('is-open');
        if (wasOpen) setMenu(false);
        const go = () => lenis ? lenis.scrollTo(target, { duration: 1.6 }) : target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
        wasOpen ? setTimeout(go, 450) : go();
    });

    /* ── Copiar e-mail ─────────────────────────────────────── */
    $$('[data-email]').forEach(btn => {
        const label = $('.contact__email-text', btn);
        const original = label.textContent;
        let timer;
        const swap = t => {
            btn.classList.add('is-swapping');
            setTimeout(() => { label.textContent = t; btn.classList.remove('is-swapping'); }, 180);
        };
        btn.addEventListener('click', async () => {
            const email = btn.dataset.email;
            let ok = false;
            try { await navigator.clipboard.writeText(email); ok = true; }
            catch {
                const ta = document.createElement('textarea');
                ta.value = email; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;top:0;opacity:0';
                document.body.appendChild(ta); ta.select();
                try { ok = document.execCommand('copy'); } catch { ok = false; }
                ta.remove();
            }
            if (!ok) { location.href = 'mailto:' + email; return; }
            clearTimeout(timer);
            btn.classList.add('is-done');
            swap(label.dataset.labelDone);
            if (announce) announce.textContent = (EN ? 'Email copied: ' : 'E-mail copiado: ') + email;
            timer = setTimeout(() => { btn.classList.remove('is-done'); swap(original); }, 2200);
        });
    });

    /* ── Sem GSAP (CDN bloqueada) ou com movimento reduzido: tudo estático e visível ── */
    const showStatic = () => {
        $$('.hero .mask > span').forEach(s => { s.style.transform = 'none'; });
        $$('.hero__pill').forEach(p => { p.style.transform = 'none'; });
        $$('[data-hero-fade]').forEach(f => { f.style.opacity = '1'; });
        root.classList.add('loaded');
    };
    if (!hasGsap) { showStatic(); root.classList.add('nogsap'); return; }

    const { gsap, ScrollTrigger } = window;
    gsap.registerPlugin(ScrollTrigger);

    if (reduce) {
        showStatic();
        try { sessionStorage.setItem('jpt-seen', '1'); } catch (e) {}
        return;
    }

    /* ── Rolagem suave (Lenis) sincronizada com o ScrollTrigger ── */
    if (window.Lenis) {
        lenis = new window.Lenis({ lerp: 0.1, wheelMultiplier: 1 });
        lenis.on('scroll', ScrollTrigger.update);
        gsap.ticker.add(t => lenis.raf(t * 1000));
        gsap.ticker.lagSmoothing(0);
    }

    /* ═══════════════════════════════════════════════════════
       INTRO
       Título sobe linha a linha (lead) → foto abre (support) →
       texto de apoio aparece (decoração: só fade)
    ═══════════════════════════════════════════════════════ */
    const intro = () => {
        const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
        // y: 0 zera o deslocamento que o GSAP lê do CSS (senão ele soma px + % e a linha não sobe)
        tl.fromTo('.hero .mask > span', { yPercent: 120, y: 0 }, { yPercent: 0, y: 0, duration: 1.3, stagger: 0.11 })
          .fromTo('.hero__pill', { scale: 0 }, { scale: 1, duration: 1.2 }, 0.3)
          .fromTo('[data-hero-fade]', { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 1, ease: 'power3.out', stagger: 0.07 }, 0.55);
        return tl;
    };

    const seen = root.classList.contains('seen');
    const loader = $('.loader');
    const countEl = $('[data-loader-count]');
    const done = () => {
        root.classList.add('loaded');
        try { sessionStorage.setItem('jpt-seen', '1'); } catch (e) {}
        lenis?.start();
        ScrollTrigger.refresh();
    };

    const withTimeout = (p, ms) => Promise.race([p, new Promise(r => setTimeout(r, ms))]);
    const assets = [
        document.fonts ? document.fonts.ready : Promise.resolve(),
        ...$$('.hero img').map(img => img.decode ? img.decode().catch(() => {}) : Promise.resolve()),
    ];

    if (seen || !loader) {
        withTimeout(Promise.all(assets), 600).then(() => { intro(); done(); });
    } else {
        lenis?.stop();
        // o contador avança com o carregamento real, mas nunca mais rápido que 1,4s
        const state = { v: 0, cap: 18 };
        let loadedCount = 0;
        assets.forEach(p => p.finally(() => { loadedCount++; state.cap = 18 + (82 * loadedCount) / assets.length; }));
        const paint = () => { countEl.textContent = String(Math.round(Math.min(state.v, state.cap))).padStart(3, '0'); };
        const counter = gsap.to(state, { v: 100, duration: 1.4, ease: 'power2.inOut', onUpdate: paint });
        const ready = Promise.all([withTimeout(Promise.all(assets), 5000), counter.then()]).then(() => { state.cap = 100; paint(); });

        ready.then(() => {
            gsap.timeline({ onComplete: () => { loader.style.display = 'none'; done(); } })
                .to('.loader__inner', { yPercent: -8, opacity: 0, duration: 0.6, ease: 'power3.in' })
                .to(loader, { clipPath: 'inset(0 0 100% 0)', duration: 1.05, ease: 'expo.inOut' }, 0.25)
                .add(intro(), 0.75);
        });
    }

    /* ═══════════════════════════════════════════════════════
       SCROLL
    ═══════════════════════════════════════════════════════ */

    // Hero: as duas linhas se afastam e a foto dá zoom enquanto você sai
    const heroST = { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true };
    gsap.to('.hero__line--1', { xPercent: -9, ease: 'none', scrollTrigger: heroST });
    gsap.to('.hero__line--2', { xPercent: 7, ease: 'none', scrollTrigger: heroST });
    gsap.to('.hero__pill img', { scale: 1.35, ease: 'none', scrollTrigger: heroST });
    gsap.to('.hero__foot', { opacity: 0, y: -30, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: '60% top', scrub: true } });

    // Manifesto: cada palavra acende conforme a leitura
    if (words.length) {
        gsap.fromTo(words, { opacity: 0.13 }, {
            opacity: 1, ease: 'none', stagger: 0.04,
            scrollTrigger: { trigger: '.manifesto__text', start: 'top 78%', end: 'bottom 42%', scrub: true },
        });
    }

    // Números contam uma vez
    ScrollTrigger.create({
        trigger: '.stats', start: 'top 82%', once: true,
        onEnter: () => $$('.stats [data-count]').forEach((el, i) => {
            const live = $('.live', el);
            const s = { v: 0 };
            live.setAttribute('aria-hidden', 'true');
            gsap.to(s, { v: Number(el.dataset.count), duration: 1.9, delay: i * 0.08, ease: 'power3.out', onUpdate: () => { live.textContent = formatNum(s.v, el); } });
        }),
    });

    // Títulos de seção sobem por trás da máscara
    $$('.section-head__title, .contact__title, .langs').forEach(title => {
        gsap.fromTo($$('.mask > span', title), { yPercent: 120, y: 0 }, {
            yPercent: 0, y: 0, duration: 1.25, ease: 'expo.out', stagger: 0.09,
            scrollTrigger: { trigger: title, start: 'top 88%', once: true },
        });
    });

    // Cases: a imagem chega crescendo; a próxima tela empurra a anterior para trás
    const cases = $$('.case');
    cases.forEach((c, i) => {
        const inner = $('.case__inner', c);
        const img = $('.case__media img', c);
        gsap.fromTo(img, { scale: 0.84, yPercent: 6 }, {
            scale: 1, yPercent: 0, ease: 'none',
            scrollTrigger: { trigger: c, start: 'top bottom', end: 'top top', scrub: true },
        });
        gsap.fromTo($('.case__title', c), { yPercent: 30, opacity: 0 }, {
            yPercent: 0, opacity: 1, ease: 'none',
            scrollTrigger: { trigger: c, start: 'top 70%', end: 'top 10%', scrub: true },
        });
        const nextCase = cases[i + 1];
        if (nextCase) {
            gsap.to(inner, {
                scale: 0.9, opacity: 0.25, ease: 'none',
                scrollTrigger: { trigger: nextCase, start: 'top bottom', end: 'top top', scrub: true },
            });
        }
    });

    // Marquee: anda sozinho, acelera com a velocidade do scroll e inverte com a direção
    const track = $('.marquee__track');
    if (track) {
        const loop = gsap.to(track, { xPercent: -50, duration: 32, ease: 'none', repeat: -1 });
        const skew = gsap.quickTo(track, 'skewX', { duration: 0.5, ease: 'power3.out' });
        let dir = 1;
        ScrollTrigger.create({
            trigger: '.marquee', start: 'top bottom', end: 'bottom top',
            onUpdate: self => {
                const v = self.getVelocity();
                dir = self.direction;
                const boost = gsap.utils.clamp(1, 6, 1 + Math.abs(v) / 320);
                gsap.to(loop, { timeScale: dir * boost, duration: 0.2, overwrite: true, onComplete: () => gsap.to(loop, { timeScale: dir, duration: 1.2, overwrite: true }) });
                skew(gsap.utils.clamp(-8, 8, v / -260));
            },
            onLeave: () => skew(0), onLeaveBack: () => skew(0),
        });
    }

    // Arquivo: no desktop, rolar na vertical move a galeria na horizontal
    const archive = $('.archive');
    const archTrack = $('.archive__track');
    if (archive && archTrack) {
        const bar = $('.archive__bar i', archive);
        const setBar = bar ? gsap.quickSetter(bar, 'scaleX') : () => {};
        const mm = gsap.matchMedia();
        mm.add('(min-width: 900px)', () => {
            archive.classList.add('is-pinned');
            const dist = () => Math.max(0, archTrack.scrollWidth - innerWidth);
            const tw = gsap.to(archTrack, {
                x: () => -dist(), ease: 'none',
                scrollTrigger: {
                    trigger: archive, start: 'top top', end: () => '+=' + dist(), pin: true, scrub: 0.8, invalidateOnRefresh: true,
                    onUpdate: self => setBar(self.progress),
                },
            });
            return () => { archive.classList.remove('is-pinned'); tw.scrollTrigger?.kill(); setBar(0); };
        });
        mm.add('(max-width: 899px)', () => {
            const vp = $('.archive__viewport', archive);
            const onScroll = () => setBar(vp.scrollLeft / Math.max(1, vp.scrollWidth - vp.clientWidth));
            vp.addEventListener('scroll', onScroll, { passive: true });
            onScroll();
            return () => vp.removeEventListener('scroll', onScroll);
        });
    }

    /* ═══════════════════════════════════════════════════════
       CURSOR + ÍMÃ (só mouse)
    ═══════════════════════════════════════════════════════ */
    if (fine) {
        const cursor = $('.cursor');
        const label = $('.cursor__label');
        cursor.classList.add('is-hidden');
        const xTo = gsap.quickTo(cursor, 'x', { duration: 0.45, ease: 'power3' });
        const yTo = gsap.quickTo(cursor, 'y', { duration: 0.45, ease: 'power3' });
        let shown = false;
        addEventListener('pointermove', e => {
            if (!shown) { gsap.set(cursor, { x: e.clientX, y: e.clientY }); shown = true; cursor.classList.remove('is-hidden'); }
            xTo(e.clientX); yTo(e.clientY);
        }, { passive: true });
        document.addEventListener('pointerleave', () => cursor.classList.add('is-hidden'));
        document.addEventListener('pointerover', e => {
            const t = e.target.closest('[data-cursor]');
            if (t) { label.textContent = t.dataset.cursor; cursor.classList.add('is-label'); }
        });
        document.addEventListener('pointerout', e => {
            const t = e.target.closest('[data-cursor]');
            if (t && !t.contains(e.relatedTarget)) cursor.classList.remove('is-label');
        });

        $$('[data-magnetic]').forEach(el => {
            const strength = el.classList.contains('contact__email') ? 0.12 : 0.32;
            const mx = gsap.quickTo(el, 'x', { duration: 0.5, ease: 'power3.out' });
            const my = gsap.quickTo(el, 'y', { duration: 0.5, ease: 'power3.out' });
            el.addEventListener('pointermove', e => {
                const r = el.getBoundingClientRect();
                mx((e.clientX - (r.left + r.width / 2)) * strength);
                my((e.clientY - (r.top + r.height / 2)) * strength);
            });
            el.addEventListener('pointerleave', () => gsap.to(el, { x: 0, y: 0, duration: 0.9, ease: 'elastic.out(1, 0.45)' }));
        });
    }

    addEventListener('load', () => ScrollTrigger.refresh());
})();
