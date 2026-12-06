/* Brenta Lavanderia (nome provvisorio) — store MVP. Vanilla JS, no dependencies. */
(function () {
  'use strict';
  var BASE = (window.MG && window.MG.base) || '';
  var KEY = 'mg-cart-v1';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var fmt = new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' });
  var eur = function (x) { return fmt.format(x); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); };
  var cm = function (x) { if (x === 63.5) return '63/64'; if (x === 83.5) return '83/84'; return String(x).replace('.', ','); };
  var u = function (p) { return BASE + p; };

  /* ---------------- cart store ---------------- */
  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; } }
  function save(c) { try { localStorage.setItem(KEY, JSON.stringify(c)); } catch (e) {} renderAll(); }
  function add(line, qty) {
    var c = load(); var ex = c.filter(function (l) { return l.key === line.key; })[0];
    if (ex) ex.qty = Math.min(99, ex.qty + qty); else { line.qty = qty; c.push(line); }
    save(c);
  }
  function setQty(key, q) { var c = load(); c.forEach(function (l) { if (l.key === key) l.qty = Math.max(1, Math.min(99, q)); }); save(c); }
  function remove(key) { save(load().filter(function (l) { return l.key !== key; })); }
  function count() { return load().reduce(function (s, l) { return s + l.qty; }, 0); }
  function subtotal() { return load().reduce(function (s, l) { return s + l.price * l.qty; }, 0); }

  var PH = function (t) { return '<span class="ph">' + esc(t) + '</span>'; };
  function lineHTML(l, editable) {
    var img = l.img ? '<img src="' + esc(l.img) + '" alt="" loading="lazy">' : '<div class="ph-img">[FOTO]</div>';
    return '<li class="cline" data-key="' + esc(l.key) + '">' + img + '<div>' +
      '<a class="cl-name" href="' + esc(l.url) + '">' + esc(l.name) + '</a>' +
      (l.opts ? '<div class="cl-opts">' + esc(l.opts) + '</div>' : '') +
      '<div class="cl-code">Cod. ' + esc(l.code) + '</div>' +
      '<div class="cl-row">' + (editable ?
        '<div class="qty" role="group" aria-label="Quantità"><button type="button" data-cq="-1" aria-label="Diminuisci">−</button><input type="number" min="1" max="99" value="' + l.qty + '" aria-label="Quantità" data-cqi><button type="button" data-cq="1" aria-label="Aumenta">+</button></div>'
        : '<span class="mono">× ' + l.qty + '</span>') +
      '<strong>' + eur(l.price * l.qty) + '</strong></div>' +
      (editable ? '<button class="rm" type="button" data-rm>Rimuovi</button>' : '') + '</div></li>';
  }
  function totalsHTML() {
    var s = subtotal();
    return '<div><span>Subtotale</span><span>' + eur(s) + '</span></div>' +
      '<div><span>Spedizione</span><span>' + PH('[DA DEFINIRE]') + '</span></div>' +
      '<div class="grand"><span>Totale</span><span>' + eur(s) + '</span></div>' +
      '<div style="font-size:.8rem;color:var(--muted)"><span>di cui IVA 22%</span><span>' + eur(s - s / 1.22) + '</span></div>';
  }
  function bindLines(root) {
    $$('[data-key]', root).forEach(function (li) {
      var k = li.getAttribute('data-key');
      $$('[data-cq]', li).forEach(function (b) { b.addEventListener('click', function () { var i = $('[data-cqi]', li); setQty(k, (+i.value || 1) + (+b.getAttribute('data-cq'))); }); });
      var i = $('[data-cqi]', li); if (i) i.addEventListener('change', function () { setQty(k, +i.value || 1); });
      var r = $('[data-rm]', li); if (r) r.addEventListener('click', function () { remove(k); });
    });
  }
  function renderAll() {
    var n = count();
    $$('[data-cart-count]').forEach(function (e) { e.textContent = n; e.setAttribute('data-n', n); });
    var c = load();
    var mini = $('[data-cart-mini]');
    if (mini) {
      mini.innerHTML = c.length ? '<ul class="cart-lines">' + c.map(function (l) { return lineHTML(l, true); }).join('') + '</ul><div class="totals">' + totalsHTML() + '</div>' +
        '<a class="btn btn-primary btn-block" href="' + u('/checkout/') + '">Vai alla cassa</a><a class="btn btn-ghost btn-block" style="margin-top:8px" href="' + u('/carrello/') + '">Vedi il carrello</a>'
        : '<p style="padding:20px 0">Il carrello è vuoto.</p><a class="btn btn-primary btn-block" href="' + u('/lavatoi/') + '">Vedi i lavatoi</a>';
      bindLines(mini);
    }
    var page = $('[data-cart-page]');
    if (page) {
      page.innerHTML = c.length ? '<ul class="cart-lines">' + c.map(function (l) { return lineHTML(l, true); }).join('') + '</ul>' :
        '<p>Il carrello è vuoto.</p><p><a class="btn btn-primary" href="' + u('/lavatoi/') + '">Vedi i lavatoi</a></p>';
      bindLines(page);
      var t = $('[data-cart-totals]'); if (t) t.innerHTML = totalsHTML();
      var cb = $('[data-checkout-btn]'); if (cb) { cb.toggleAttribute('aria-disabled', !c.length); cb.style.pointerEvents = c.length ? '' : 'none'; cb.style.opacity = c.length ? '' : '.45'; }
    }
    var co = $('[data-co-lines]');
    if (co) { co.innerHTML = c.map(function (l) { return lineHTML(l, false); }).join(''); var ct = $('[data-co-totals]'); if (ct) ct.innerHTML = totalsHTML(); }
  }

  /* ---------------- toast & drawers ---------------- */
  var toastT;
  function toast(html) {
    var t = $('[data-toast]'); if (!t) return;
    t.innerHTML = html; t.classList.add('show'); clearTimeout(toastT);
    toastT = setTimeout(function () { t.classList.remove('show'); }, 4000);
  }
  var lastFocus = null;
  function openDrawer(id) {
    var d = document.getElementById(id); if (!d) return;
    lastFocus = document.activeElement;
    d.classList.add('is-open'); d.setAttribute('aria-hidden', 'false'); document.body.style.overflow = 'hidden';
    var f = $('button, a, input', $('.drawer-panel', d)); if (f) f.focus();
    $$('[aria-controls="' + id + '"]').forEach(function (b) { b.setAttribute('aria-expanded', 'true'); });
  }
  function closeDrawer(d) {
    d.classList.remove('is-open'); d.setAttribute('aria-hidden', 'true'); document.body.style.overflow = '';
    $$('[aria-controls="' + d.id + '"]').forEach(function (b) { b.setAttribute('aria-expanded', 'false'); });
    if (lastFocus) lastFocus.focus();
  }
  document.addEventListener('click', function (e) {
    var o = e.target.closest('[data-open]');
    if (o) { e.preventDefault(); openDrawer(o.getAttribute('data-open')); return; }
    var c = e.target.closest('[data-close]');
    if (c) { var d = c.closest('.drawer'); if (d) closeDrawer(d); }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { $$('.drawer.is-open').forEach(closeDrawer); }
  });
  $$('[data-toggle]').forEach(function (el) {
    var tgt = $(el.getAttribute('data-toggle'));
    el.addEventListener('change', function () { if (tgt) tgt.hidden = !el.checked; });
  });

  /* ---------------- gallery (mobile scroll-snap dots) ---------------- */
  $$('[data-gmain]').forEach(function (g) {
    var dots = $$('[data-gdots] span', g.parentNode);
    g.addEventListener('scroll', function () {
      var i = Math.round(g.scrollLeft / g.clientWidth);
      dots.forEach(function (d, k) { d.classList.toggle('on', k === i); });
    }, { passive: true });
  });

  /* ---------------- PDP ---------------- */
  var pd = $('#product-data');
  if (pd) (function () {
    var P = JSON.parse(pd.textContent);
    var form = $('[data-buy-form]');
    var vopts = P.options.filter(function (o) { return P.attr_options.indexOf(o.id) < 0; }).map(function (o) { return o.id; });
    var sel = {};
    var params = new URLSearchParams(location.search);
    var start = P.variants[P.default];
    if (params.get('v')) { P.variants.forEach(function (v) { if (v.code === params.get('v')) start = v; }); }
    vopts.forEach(function (id) { sel[id] = start.opts[id]; });
    P.options.forEach(function (o) { if (P.attr_options.indexOf(o.id) >= 0) sel[o.id] = o.values[0].id; });

    function matches(v, upto) {
      for (var i = 0; i < upto.length; i++) { var id = upto[i]; if (v.opts[id] !== undefined && v.opts[id] !== sel[id]) return false; }
      return true;
    }
    function current() { return P.variants.filter(function (v) { return matches(v, vopts); })[0]; }
    function pick(changedId) {
      var cands = P.variants.filter(function (v) { return v.opts[changedId] === sel[changedId]; });
      var best = null, bestScore = -1;
      cands.forEach(function (v) {
        var s = 0; vopts.forEach(function (id, i) { if (v.opts[id] === sel[id]) s += (vopts.length - i); });
        if (s > bestScore) { best = v; bestScore = s; }
      });
      if (best) vopts.forEach(function (id) { sel[id] = best.opts[id]; });
    }
    function label(oid, vid) { var o = P.options.filter(function (x) { return x.id === oid; })[0]; if (!o) return ''; var v = o.values.filter(function (x) { return x.id === vid; })[0]; return v ? v.label : ''; }
    function optCode(oid) { var o = P.options.filter(function (x) { return x.id === oid; })[0]; if (!o) return null; var v = o.values.filter(function (x) { return x.id === sel[oid]; })[0]; return v && v.code ? v.code : null; }
    function fullCode(v) {
      if (P.finish_code) {
        var f = P.finish_code.map(function (c, i) { return c || optCode(['struttura', 'anta', 'maniglia'][i]) || ''; }).join('');
        return f.length === 6 ? v.code + '.' + f : v.code;
      }
      if (P.configurable_finish) {
        var parts = ['struttura', 'anta', 'maniglia'].map(optCode).filter(Boolean);
        return parts.length ? v.code + '.' + parts.join('') : v.code;
      }
      return v.code;
    }
    function dims(v) { var d = v.dims, a = []; if (d.L) a.push('L ' + cm(d.L)); if (d.P) a.push('P ' + cm(d.P)); if (d.H) a.push('H ' + cm(d.H)); return a.length ? a.join(' × ') + ' cm' : '—'; }
    function optsText() {
      return P.options.filter(function (o) { return o.values.length > 1 || P.attr_options.indexOf(o.id) >= 0; })
        .map(function (o) { return o.label + ': ' + label(o.id, sel[o.id]); }).join(' · ');
    }
    function update() {
      var v = current();
      // availability: value enabled if some variant matches it and the options before it
      vopts.forEach(function (id, idx) {
        var before = vopts.slice(0, idx);
        $$('input[name="' + id + '"]', form).forEach(function (inp) {
          var ok = P.variants.some(function (x) { return x.opts[id] === inp.value && matches(x, before); });
          inp.disabled = !ok; inp.checked = sel[id] === inp.value;
        });
      });
      P.attr_options.forEach(function (id) { $$('input[name="' + id + '"]', form).forEach(function (inp) { inp.checked = sel[id] === inp.value; }); });
      $$('[data-sel]').forEach(function (s) { s.textContent = label(s.getAttribute('data-sel'), sel[s.getAttribute('data-sel')]); });
      if (!v) return;
      var price = v.price != null ? eur(v.price) : '';
      $$('[data-pdp-price], [data-price-sticky]').forEach(function (e) { e.textContent = price; });
      var lp = $('[data-list-price]'); if (lp) { var show = v.list_price && v.price != null && v.list_price > v.price; lp.hidden = !show; if (show) $('[data-list-val]', lp).textContent = eur(v.list_price); }
      var d = dims(v);
      $$('[data-dims], [data-dims-spec], [data-fit]').forEach(function (e) { e.textContent = d; });
      $$('[data-code], [data-code-spec]').forEach(function (e) { e.textContent = fullCode(v); });
      var vi = $('[data-vasca-int]'); if (vi && P.vasca_interna) { var k = P.vasca_key ? (P.vasca_key === '_' ? '_' : sel[P.vasca_key]) : null; vi.textContent = (k && P.vasca_interna[k]) || '—'; }
      var vn = $('[data-vano]'); if (vn && v.vano) vn.textContent = v.vano;
      if (v.img && P.imgs[v.img]) {
        var fig = $('[data-gmain] figure'); var im = fig && $('img', fig);
        if (im && im.getAttribute('data-src') !== v.img) { im.src = P.imgs[v.img].src; im.srcset = P.imgs[v.img].srcset; im.setAttribute('data-src', v.img); im.alt = P.name + ', ' + d; }
        var cap = $('[data-gcap]'); if (cap) cap.textContent = label(P.caption_opt, sel[P.caption_opt]) || '';
      }
      var btn = $('[data-add]'); if (btn) btn.disabled = v.price == null;
      if (history.replaceState) { var q = new URLSearchParams(location.search); q.set('v', v.code); history.replaceState(null, '', location.pathname + '?' + q.toString()); }
    }
    form.addEventListener('change', function (e) {
      var t = e.target; if (t.type !== 'radio') return;
      sel[t.name] = t.value;
      if (vopts.indexOf(t.name) >= 0) pick(t.name);
      update();
    });
    var qi = $('[data-qty-input]');
    $$('[data-qty]').forEach(function (b) { b.addEventListener('click', function () { qi.value = Math.max(1, Math.min(20, (+qi.value || 1) + (+b.getAttribute('data-qty')))); }); });
    function addToCart() {
      var v = current(); if (!v || v.price == null) return;
      var code = fullCode(v);
      var attrs = P.attr_options.map(function (id) { return sel[id]; }).join('-');
      var img = (v.img && P.imgs[v.img]) ? P.imgs[v.img].thumb : P.thumb;
      add({ key: P.slug + '|' + code + '|' + attrs, slug: P.slug, name: P.name, code: code, opts: optsText(), price: v.price, img: img,
            url: location.pathname + '?v=' + encodeURIComponent(v.code) }, Math.max(1, +qi.value || 1));
      toast('Aggiunto: ' + esc(P.name) + ' <a href="' + u('/carrello/') + '" data-open="cart">Apri il carrello</a>');
    }
    form.addEventListener('submit', function (e) { e.preventDefault(); addToCart(); });
    var sb = $('[data-add-sticky]'); if (sb) sb.addEventListener('click', addToCart);
    var sticky = $('[data-sticky-buy]'), addBtn = $('[data-add]');
    if (sticky && addBtn && 'IntersectionObserver' in window) {
      new IntersectionObserver(function (en) {
        var show = !en[0].isIntersecting && en[0].boundingClientRect.top < 0;
        sticky.classList.toggle('show', show); sticky.setAttribute('aria-hidden', show ? 'false' : 'true');
        if (sb) sb.tabIndex = show ? 0 : -1;
      }).observe(addBtn);
    }
    var first = $('[data-gmain] figure img'); if (first) first.setAttribute('data-src', P.first_img || '');
    update();
  })();

  /* ---------------- composition: add all modules ---------------- */
  $$('[data-add-composition]').forEach(function (b) {
    b.addEventListener('click', function () {
      var lines = JSON.parse(b.getAttribute('data-add-composition'));
      lines.forEach(function (l) { var q = l.qty; delete l.qty; add(l, q); });
      toast('Moduli aggiunti al carrello <a href="' + u('/carrello/') + '">Apri il carrello</a>');
    });
  });

  /* ---------------- collection filters ---------------- */
  var ff = $('[data-filters]');
  if (ff) (function () {
    var grid = $('[data-grid]'), cards = $$('[data-card]', grid);
    var slot = $('[data-filters-slot]'), aside = $('#filters');
    var mq = window.matchMedia('(min-width: 1000px)');
    function place() { if (mq.matches) { aside.appendChild(ff); aside.classList.remove('in-drawer'); } else { slot.appendChild(ff); } }
    place(); mq.addEventListener ? mq.addEventListener('change', place) : mq.addListener(place);
    var ob = $('[data-open-filters]'); if (ob) ob.addEventListener('click', function () { openDrawer('filters-drawer'); });
    var bucket = {
      larghezza: function (c, v) { return (c.getAttribute('data-widths') || '').split(',').filter(Boolean).map(Number).some(function (w) {
        return v === 'xs' ? w <= 50 : v === 's' ? w > 50 && w <= 65 : v === 'm' ? w > 65 && w <= 90 : w > 90; }); },
      profondita: function (c, v) { return (c.getAttribute('data-depths') || '').split(',').filter(Boolean).map(Number).some(function (d) {
        return v === 'xs' ? d <= 45 : v === 's' ? d > 45 && d <= 55 : d > 55; }); },
      prezzo: function (c, v) { var p = +c.getAttribute('data-price'), r = v.split('-'), lo = +r[0], hi = r[1] === 'x' ? Infinity : +r[1]; return p > lo && p <= hi; },
      marca: function (c, v) { return c.getAttribute('data-brand') === v; },
      tipo: function (c, v) { return (c.getAttribute('data-subs') || '').split(',').indexOf(v) >= 0; },
      linea: function (c, v) { return c.getAttribute('data-line') === v; },
      vasca: function (c, v) { return c.getAttribute('data-vasca') === v; },
      uso: function (c, v) { var x = c.getAttribute('data-uso'); return x === v || x === 'entrambi'; }
    };
    function state() { var s = {}; $$('input:checked', ff).forEach(function (i) { (s[i.name] = s[i.name] || []).push(i.value); }); return s; }
    function pass(c, s, skip) { return Object.keys(s).every(function (k) { return k === skip || s[k].some(function (v) { return bucket[k](c, v); }); }); }
    function apply() {
      var s = state(), n = 0;
      cards.forEach(function (c) { var ok = pass(c, s); c.hidden = !ok; if (ok) n++; });
      $('[data-count]').textContent = n + (n === 1 ? ' prodotto' : ' prodotti');
      var sc = $('[data-show-count]'); if (sc) sc.textContent = 'Mostra ' + n + (n === 1 ? ' prodotto' : ' prodotti');
      $('[data-empty]').hidden = n > 0;
      $$('[data-fcount]').forEach(function (e) {
        var kv = e.getAttribute('data-fcount').split(':');
        var m = cards.filter(function (c) { return pass(c, s, kv[0]) && bucket[kv[0]](c, kv[1]); }).length;
        e.textContent = m; var lab = e.closest('label'); if (lab) lab.style.opacity = m ? '' : '.45';
      });
      var af = $('[data-active-filters]');
      af.innerHTML = $$('input:checked', ff).map(function (i) { return '<button type="button" data-unf="' + esc(i.name) + ':' + esc(i.value) + '">' + esc(i.parentNode.textContent.trim().replace(/\s*\d+$/, '')) + ' ×</button>'; }).join('');
      var q = new URLSearchParams(); Object.keys(s).forEach(function (k) { q.set(k, s[k].join(',')); });
      var srt = $('[data-sort]').value; if (srt !== 'order') q.set('ordina', srt);
      history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q.toString() : ''));
    }
    function sort() {
      var m = $('[data-sort]').value;
      var key = { order: function (c) { return +c.getAttribute('data-order'); }, 'price-asc': function (c) { return +c.getAttribute('data-price'); },
        'price-desc': function (c) { return -c.getAttribute('data-price'); }, 'width-asc': function (c) { return +(c.getAttribute('data-widths').split(',')[0] || 999); } }[m];
      cards.slice().sort(function (a, b) { return key(a) - key(b); }).forEach(function (c) { grid.appendChild(c); });
    }
    var init = new URLSearchParams(location.search);
    init.forEach(function (val, k) { if (k === 'ordina') { $('[data-sort]').value = val; return; } val.split(',').forEach(function (v) { var i = $('input[name="' + k + '"][value="' + v + '"]', ff); if (i) i.checked = true; }); });
    ff.addEventListener('change', apply);
    ff.addEventListener('reset', function () { setTimeout(apply, 0); });
    $('[data-sort]').addEventListener('change', function () { sort(); apply(); });
    document.addEventListener('click', function (e) {
      var b = e.target.closest('[data-unf]'); if (b) { var kv = b.getAttribute('data-unf').split(':'); var i = $('input[name="' + kv[0] + '"][value="' + kv[1] + '"]', ff); if (i) { i.checked = false; apply(); } }
      if (e.target.closest('[data-reset]')) { ff.reset(); }
    });
    sort(); apply();
  })();

  /* ---------------- finder ---------------- */
  var fd = $('#finder-data');
  if (fd) (function () {
    var D = JSON.parse(fd.textContent), form = $('[data-finder]'), out = $('[data-finder-results]'), cnt = $('[data-finder-count]');
    var q = new URLSearchParams(location.search);
    if (q.get('l')) form.l.value = q.get('l'); if (q.get('p')) form.p.value = q.get('p');
    if (q.get('t')) { var t = $('input[name=t][value="' + q.get('t') + '"]', form); if (t) t.checked = true; }
    function run(e) {
      if (e) e.preventDefault();
      var W = parseFloat(String(form.l.value).replace(',', '.')), Pd = parseFloat(String(form.p.value).replace(',', '.'));
      var T = $('input[name=t]:checked', form).value, U = $('input[name=u]:checked', form).value;
      var fld = form.l.closest('.field');
      if (!(W > 0)) { fld.classList.add('err'); cnt.textContent = 'Inserisci la larghezza per vedere i risultati.'; out.innerHTML = ''; return; }
      fld.classList.remove('err');
      var res = [];
      D.forEach(function (p) {
        if (T !== 'tutto' && !(p.cat === T || p.sub.indexOf(T) >= 0)) return;
        if (U !== 'tutti' && !(p.uso === U || p.uso === 'entrambi')) return;
        var fit = p.v.filter(function (v) { return v[0] <= W && (!(Pd > 0) || !v[1] || v[1] <= Pd); });
        if (!fit.length) return;
        fit.sort(function (a, b) { return (b[0] - a[0]) || (b[1] - a[1]) || (a[2] - b[2]); });
        res.push({ p: p, v: fit[0], slack: W - fit[0][0] });
      });
      res.sort(function (a, b) { return (a.slack - b.slack) || (a.v[2] - b.v[2]); });
      cnt.textContent = res.length ? res.length + ' prodotti entrano in ' + String(W).replace('.', ',') + ' cm' + (Pd > 0 ? ' × ' + String(Pd).replace('.', ',') + ' cm' : '') : 'Nessun prodotto entra in questo spazio. Prova a cambiare tipo o profondità.';
      out.innerHTML = res.map(function (r) {
        var v = r.v, img = r.p.img ? '<img src="' + esc(r.p.img) + '" alt="" loading="lazy">' : '<div class="ph-img">[FOTO]</div>';
        return '<a class="fit-item" href="' + esc(r.p.url) + '?v=' + encodeURIComponent(v[3]) + '">' + img +
          '<span><span class="mono" style="color:var(--sage-ink);font-size:.7rem;text-transform:uppercase;letter-spacing:.08em">' + esc(r.p.line) + '</span><br>' +
          '<span class="fi-name">' + esc(r.p.name) + '</span><br><span class="fi-dims">L ' + cm(v[0]) + (v[1] ? ' × P ' + cm(v[1]) : '') + (v[4] ? ' × H ' + cm(v[4]) : '') + ' cm</span><br>' +
          '<span class="fi-slack">' + (r.slack < 0.5 ? 'Occupa tutto lo spazio' : 'Restano ' + String(Math.round(r.slack * 10) / 10).replace('.', ',') + ' cm') + '</span></span>' +
          '<span class="fi-price">da ' + eur(v[2]) + '</span></a>';
      }).join('');
      var qq = new URLSearchParams(); qq.set('l', W); if (Pd > 0) qq.set('p', Pd); qq.set('t', T);
      history.replaceState(null, '', location.pathname + '?' + qq.toString());
    }
    form.addEventListener('submit', run);
    form.addEventListener('change', function (e) { if (e.target.type === 'radio' && form.l.value) run(); });
    if (q.get('l')) run();
  })();

  /* ---------------- search ---------------- */
  var sd = $('#search-data');
  if (sd) (function () {
    var D = JSON.parse(sd.textContent), inp = $('[data-search]'), out = $('[data-search-results]'), cnt = $('[data-search-count]');
    var norm = function (s) { return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); };
    function run() {
      var q = norm(inp.value.trim()); if (!q) { out.innerHTML = ''; cnt.textContent = ''; return; }
      var terms = q.split(/\s+/);
      var r = D.filter(function (p) { var h = norm(p.t); return terms.every(function (t) { return h.indexOf(t) >= 0; }); });
      cnt.textContent = r.length + ' risultati';
      out.innerHTML = r.map(function (p) {
        return '<a class="fit-item" href="' + esc(p.url) + '">' + (p.img ? '<img src="' + esc(p.img) + '" alt="" loading="lazy">' : '<div class="ph-img">[FOTO]</div>') +
          '<span><span class="fi-name">' + esc(p.name) + '</span><br><span class="fi-dims">' + esc(p.line) + '</span></span><span class="fi-price">' + (p.price ? 'da ' + eur(p.price) : '') + '</span></a>';
      }).join('');
      history.replaceState(null, '', location.pathname + '?q=' + encodeURIComponent(inp.value));
    }
    inp.addEventListener('input', run);
    var q0 = new URLSearchParams(location.search).get('q'); if (q0) { inp.value = q0; run(); }
  })();

  /* ---------------- checkout (test mode) ---------------- */
  var co = $('[data-checkout]');
  if (co) (function () {
    if (!load().length) { co.innerHTML = '<p>Il carrello è vuoto.</p><p><a class="btn btn-primary" href="' + u('/lavatoi/') + '">Vedi i lavatoi</a></p>'; return; }
    var cardF = $('[data-card-fields]');
    $$('[data-toggle-pay]').forEach(function (r) { r.addEventListener('change', function () { cardF.hidden = co.pay.value !== 'card'; }); });
    var cc = co.cc; cc.addEventListener('input', function () { var d = cc.value.replace(/\D/g, '').slice(0, 16); cc.value = d.replace(/(.{4})/g, '$1 ').trim(); });
    co.exp.addEventListener('input', function () { var d = co.exp.value.replace(/\D/g, '').slice(0, 4); co.exp.value = d.length > 2 ? d.slice(0, 2) + '/' + d.slice(2) : d; });
    function luhn(n) { var s = 0, a = false; for (var i = n.length - 1; i >= 0; i--) { var d = +n[i]; if (a) { d *= 2; if (d > 9) d -= 9; } s += d; a = !a; } return s % 10 === 0; }
    function check(el, ok) { var f = el.closest('.field'); if (f) f.classList.toggle('err', !ok); return ok; }
    co.addEventListener('submit', function (e) {
      e.preventDefault();
      var ok = true;
      ['nome', 'cognome', 'indirizzo', 'citta'].forEach(function (n) { ok = check(co[n], co[n].value.trim().length > 1) && ok; });
      ok = check(co.email, /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(co.email.value)) && ok;
      ok = check(co.tel, co.tel.value.replace(/\D/g, '').length >= 8) && ok;
      ok = check(co.cap, /^\d{5}$/.test(co.cap.value)) && ok;
      ok = check(co.prov, /^[A-Za-z]{2}$/.test(co.prov.value)) && ok;
      if (co.pay.value === 'card') {
        var n = co.cc.value.replace(/\D/g, '');
        ok = check(co.cc, n === '4242424242424242' && luhn(n)) && ok;
        var m = /^(\d{2})\/(\d{2})$/.exec(co.exp.value), now = new Date();
        var expOk = !!m && +m[1] >= 1 && +m[1] <= 12 && new Date(2000 + +m[2], +m[1], 1) > now;
        ok = check(co.exp, expOk) && ok;
        ok = check(co.cvc, /^\d{3,4}$/.test(co.cvc.value)) && ok;
      }
      var terms = co.terms.checked; if (!terms) ok = false;
      co.terms.closest('label').style.color = terms ? '' : 'var(--danger)';
      $('[data-form-error]').classList.toggle('show', !ok);
      if (!ok) { var f = $('.field.err .input', co); if (f) f.focus(); return; }
      var btn = $('[data-pay-btn]'); btn.disabled = true; btn.textContent = 'Elaborazione…';
      setTimeout(function () {
        var id = 'TEST-' + new Date().toISOString().slice(2, 10).replace(/-/g, '') + '-' + Math.random().toString(36).slice(2, 6).toUpperCase();
        var order = { id: id, lines: load(), total: subtotal(), email: co.email.value, name: co.nome.value + ' ' + co.cognome.value,
          address: co.indirizzo.value + ', ' + co.cap.value + ' ' + co.citta.value + ' (' + co.prov.value.toUpperCase() + ')', pay: co.pay.value, at: new Date().toISOString() };
        try { localStorage.setItem('mg-last-order', JSON.stringify(order)); } catch (er) {}
        localStorage.removeItem(KEY);
        location.href = u('/ordine-confermato/');
      }, 900);
    });
  })();

  var oc = $('[data-order-confirm]');
  if (oc) (function () {
    var o; try { o = JSON.parse(localStorage.getItem('mg-last-order')); } catch (e) {}
    if (!o) { oc.innerHTML = '<p>Nessun ordine recente in questo browser.</p>'; return; }
    oc.innerHTML = '<p class="mono">Ordine ' + esc(o.id) + '</p><h1 style="margin:6px 0 12px">Grazie, ' + esc(o.name.split(' ')[0]) + '.</h1>' +
      '<p class="lead">Abbiamo ricevuto il tuo ordine. La conferma arriverà a <b>' + esc(o.email) + '</b>. ' + PH('[EMAIL DI CONFERMA ORDINE DA ATTIVARE]') + '</p>' +
      '<p style="font-size:.82rem;color:var(--muted)">Pagamenti non ancora attivi: nessun addebito.</p>' +
      '<p>Consegna a: ' + esc(o.address) + '</p><ul class="cart-lines">' + o.lines.map(function (l) { return lineHTML(l, false); }).join('') + '</ul>' +
      '<div class="totals"><div class="grand"><span>Totale (IVA inclusa)</span><span>' + eur(o.total) + '</span></div></div>' +
      '<p><a class="btn btn-ghost" href="' + u('/') + '">Torna al negozio</a></p>';
  })();

  var cf = $('[data-contact]');
  if (cf) cf.addEventListener('submit', function (e) {
    e.preventDefault();
    var ok = cf.email.value && cf.msg.value; $('[data-contact-out]').innerHTML = ok ?
      '<p>Messaggio non inviato: ' + PH('[COLLEGARE IL MODULO A EMAIL O HELPDESK]') + '</p>' : '<p class="form-error show">Inserisci email e messaggio.</p>';
  });
  if (cf) { var ogg = new URLSearchParams(location.search).get('oggetto'); if (ogg && cf.msg) cf.msg.value = 'Vorrei un progetto partendo da ' + ogg.replace(/-/g, ' ') + '. La mia parete misura … cm.'; }

  renderAll();
  window.addEventListener('storage', function (e) { if (e.key === KEY) renderAll(); });
})();
