document.addEventListener('DOMContentLoaded', function () {
  var navToggle = document.getElementById('navToggle');
  var mainNav = document.getElementById('mainNav');
  navToggle && navToggle.addEventListener('click', function () { mainNav.classList.toggle('show'); });

  var guidesIndex = [];
  // fetch guides index for search suggestions
  fetch('data/guides.json').then(function (r) {
    if (!r.ok) throw new Error('no index');
    return r.json();
  }).then(function (data) {
    guidesIndex = data;
  }).catch(function () { guidesIndex = []; });

  var searchInput = document.getElementById('searchInput');
  var suggestionsWrap;
  if (searchInput) {
    // create suggestions container
    suggestionsWrap = document.createElement('div');
    suggestionsWrap.className = 'suggestions';
    suggestionsWrap.id = 'searchSuggestions';
    searchInput.parentNode.appendChild(suggestionsWrap);

    searchInput.addEventListener('input', function (e) {
      var q = e.target.value.trim().toLowerCase();
      // filter cards on page (if present)
      var cards = document.querySelectorAll('.guide-card');
      if (cards.length) {
        document.addEventListener('DOMContentLoaded', function () {
          var navToggle = document.getElementById('navToggle');
          var mainNav = document.getElementById('mainNav');
          navToggle && navToggle.addEventListener('click', function () { mainNav.classList.toggle('show'); });

          var guidesIndex = [];
          var guidesReady = false;

          function stripMarkdown(md) {
            if (!md) return '';
            md = md.replace(/```[\s\S]*?```/g, ' ');
            md = md.replace(/!\[[^\]]*\]\([^)]*\)/g, ' ');
            md = md.replace(/\[[^\]]*\]\([^)]*\)/g, ' ');
            md = md.replace(/[#>*`\-]{1,}/g, ' ');
            md = md.replace(/[\*\_\~\>\`\[\]\(\)\#\!]/g, ' ');
            return md.replace(/\s+/g, ' ').trim().toLowerCase();
          }

          fetch('data/guides.json').then(function (r) { return r.json(); }).then(function (data) {
            guidesIndex = data || [];
            return Promise.all(guidesIndex.map(function (g) {
              if (g.md) {
                return fetch(g.md).then(function (r2) { return r2.text(); }).then(function (txt) { g._text = stripMarkdown(txt); }).catch(function () { g._text = (g.excerpt || '') + ' ' + (g.title || ''); });
              }
              g._text = (g.content || '') + ' ' + (g.excerpt || '');
              g._text = stripMarkdown(g._text);
              return Promise.resolve();
            }));
          }).then(function () { guidesReady = true; }).catch(function () { guidesIndex = []; guidesReady = true; });

          var searchInput = document.getElementById('searchInput');
          var suggestionsWrap, debounceTimer, selected = -1;

          function scoreGuide(g, tokens) {
            var score = 0;
            var title = (g.title || '').toLowerCase();
            var excerpt = (g.excerpt || '').toLowerCase();
            var tags = (g.tags || []).join(' ').toLowerCase();
            var text = (g._text || '').toLowerCase();
            tokens.forEach(function (t) {
              if (!t) return;
              if (title.indexOf(t) !== -1) score += 50;
              if (tags.indexOf(t) !== -1) score += 30;
              if (excerpt.indexOf(t) !== -1) score += 20;
              if (text.indexOf(t) !== -1) score += 5;
            });
            return score;
          }

          function highlight(text, tokens) {
            if (!text) return '';
            var out = text;
            tokens.forEach(function (t) {
              if (!t) return;
              var re = new RegExp('(' + t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'ig');
              out = out.replace(re, '<mark>$1</mark>');
            });
            return out;
          }

          function renderSuggestions(list, tokens) {
            suggestionsWrap.innerHTML = '';
            selected = -1;
            list.forEach(function (g, i) {
              var a = document.createElement('a');
              a.href = g.url;
              a.className = 'suggestion-item';
              a.innerHTML = '<strong>' + highlight(g.title, tokens) + '</strong><div class="small">' + (g.excerpt ? highlight(g.excerpt, tokens) : '') + '</div>';
              suggestionsWrap.appendChild(a);
            });
          }

          function doSearch(q) {
            if (!guidesReady || !q) { suggestionsWrap.innerHTML = ''; return; }
            var tokens = q.trim().toLowerCase().split(/\s+/);
            var scored = guidesIndex.map(function (g) { return { g: g, s: scoreGuide(g, tokens) }; }).filter(function (o) { return o.s > 0; }).sort(function (a, b) { return b.s - a.s; }).slice(0, 10).map(function (o) { return o.g; });
            renderSuggestions(scored, tokens);
          }

          if (searchInput) {
            suggestionsWrap = document.createElement('div');
            suggestionsWrap.className = 'suggestions';
            suggestionsWrap.id = 'searchSuggestions';
            searchInput.parentNode.appendChild(suggestionsWrap);

            searchInput.addEventListener('input', function (e) {
              clearTimeout(debounceTimer);
              var q = e.target.value;
              var cards = document.querySelectorAll('.guide-card');
              if (cards.length) {
                var ql = q.trim().toLowerCase();
                cards.forEach(function (card) {
                  var title = (card.querySelector('.title')||{textContent:''}).textContent.toLowerCase();
                  var excerpt = (card.querySelector('.excerpt')||{textContent:''}).textContent.toLowerCase();
                  var ok = !ql || title.indexOf(ql) !== -1 || excerpt.indexOf(ql) !== -1;
                  card.style.display = ok ? 'block' : 'none';
                });
              }
              debounceTimer = setTimeout(function () { doSearch(q); }, 180);
            });

            searchInput.addEventListener('keydown', function (e) {
              var items = suggestionsWrap.querySelectorAll('a');
              if (!items.length) return;
              if (e.key === 'ArrowDown') {
                e.preventDefault(); selected = Math.min(selected + 1, items.length - 1);
                items.forEach(function (it, idx) { it.classList.toggle('selected', idx === selected); });
                items[selected].scrollIntoView({ block: 'nearest' });
              } else if (e.key === 'ArrowUp') {
                e.preventDefault(); selected = Math.max(selected - 1, 0);
                items.forEach(function (it, idx) { it.classList.toggle('selected', idx === selected); });
                items[selected].scrollIntoView({ block: 'nearest' });
              } else if (e.key === 'Enter') {
                var target = items[selected] || items[0];
                if (target) { window.location = target.getAttribute('href'); e.preventDefault(); }
              }
            });

            document.addEventListener('click', function (ev) { if (!suggestionsWrap.contains(ev.target) && ev.target !== searchInput) suggestionsWrap.innerHTML = ''; });
          }
        });

