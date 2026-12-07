/**
 * GitHub project showcase.
 *
 * Renders every container carrying [data-github-projects] with public repositories
 * of the configured GitHub user: name, description, language, stars and links.
 *
 * Configuration is passed inline by Jekyll from _data/projects.yml:
 *   data-config : JSON  { github_user, exclude[], featured[], overrides{} }
 *   data-limit  : max number of cards
 *   data-compact: compact layout for the homepage card
 */
(function () {
    'use strict';

    var API_ROOT = 'https://api.github.com';
    var CACHE_KEY = 'gh-projects-cache-v2';
    var CACHE_TTL = 60 * 60 * 1000; // 1 hour

    var LANGUAGE_COLORS = {
        'JavaScript': '#f1e05a',
        'TypeScript': '#3178c6',
        'Python': '#3572A5',
        'C': '#555555',
        'C++': '#f34b7d',
        'C#': '#178600',
        'Java': '#b07219',
        'Go': '#00ADD8',
        'Rust': '#dea584',
        'HTML': '#e34c26',
        'CSS': '#563d7c',
        'SCSS': '#c6538c',
        'Shell': '#89e051',
        'Jupyter Notebook': '#DA5B0B',
        'MATLAB': '#e16737',
        'TeX': '#3D6117',
        'Vue': '#41b883',
        'Svelte': '#ff3e00',
        'Ruby': '#701516',
        'PHP': '#4F5D95',
        'Swift': '#F05138',
        'Kotlin': '#A97BFF',
        'Dart': '#00B4AB',
        'Lua': '#000080',
        'R': '#198CE7'
    };

    function readJSON(raw) {
        try {
            return JSON.parse(raw || '{}');
        } catch (err) {
            return {};
        }
    }

    function el(tag, className, text) {
        var node = document.createElement(tag);
        if (className) node.className = className;
        if (text !== undefined && text !== null) node.textContent = String(text);
        return node;
    }

    function icon(classes, color) {
        var node = document.createElement('i');
        node.className = classes;
        if (color) node.style.color = color;
        return node;
    }

    function formatCount(value) {
        var count = Number(value) || 0;
        if (count >= 1000) {
            return (count / 1000).toFixed(1).replace(/\.0$/, '') + 'k';
        }
        return String(count);
    }

    function formatRelative(isoDate) {
        if (!isoDate) return '';
        var then = new Date(isoDate).getTime();
        if (isNaN(then)) return '';
        var days = Math.floor((Date.now() - then) / 86400000);
        if (days < 1) return 'today';
        if (days < 30) return days + (days === 1 ? ' day ago' : ' days ago');
        var months = Math.floor(days / 30);
        if (months < 12) return months + (months === 1 ? ' month ago' : ' months ago');
        var years = Math.floor(months / 12);
        return years + (years === 1 ? ' year ago' : ' years ago');
    }

    function sortRepos(repos, config) {
        var featured = (config.featured || []).filter(Boolean);

        function rank(repo) {
            var index = featured.indexOf(repo.name);
            return index === -1 ? featured.length : index;
        }

        return repos.slice().sort(function (a, b) {
            var rankA = rank(a);
            var rankB = rank(b);
            if (rankA !== rankB) return rankA - rankB;
            if ((b.stargazers_count || 0) !== (a.stargazers_count || 0)) {
                return (b.stargazers_count || 0) - (a.stargazers_count || 0);
            }
            return new Date(b.pushed_at || 0) - new Date(a.pushed_at || 0);
        });
    }

    function filterRepos(repos, config) {
        var excluded = (config.exclude || []).map(function (name) {
            return String(name).toLowerCase();
        });

        return repos.filter(function (repo) {
            if (repo.fork || repo.archived || repo.disabled) return false;
            if (excluded.indexOf(String(repo.name).toLowerCase()) !== -1) return false;
            return true;
        });
    }

    function buildCard(repo, config, compact) {
        var override = (config.overrides || {})[repo.name] || {};
        var title = override.name || repo.name;
        var description = override.description || repo.description || 'No description provided.';
        var language = repo.language;
        var languageColor = LANGUAGE_COLORS[language] || '#8b949e';

        var column = el('div', compact ? 'col-12' : 'col-12 col-md-6 col-xl-6 d-flex align-items-stretch mb-3');
        var card = el('div', 'card border-0 shadow-sm rounded-xl project-card w-100');
        var body = el('div', 'card-body d-flex flex-column');

        var head = el('div', 'd-flex align-items-start mb-1');
        var heading = el('h6', 'mb-0 mr-2 project-title');
        var link = el('a', 'text-body', title);
        link.href = repo.html_url;
        link.target = '_blank';
        link.rel = 'noopener';
        heading.appendChild(link);
        head.appendChild(heading);

        var stars = el('span', 'ml-auto text-muted small no-break project-stars');
        stars.appendChild(icon('fas fa-star'));
        stars.appendChild(document.createTextNode(' ' + formatCount(repo.stargazers_count)));
        head.appendChild(stars);
        body.appendChild(head);

        var descriptionNode = el('p', 'small text-muted mb-2 project-desc', description);
        body.appendChild(descriptionNode);

        var meta = el('div', 'mt-auto d-flex align-items-center small text-muted flex-wrap');
        if (language) {
            var languageNode = el('span', 'mr-3 no-break');
            languageNode.appendChild(icon('fas fa-circle', languageColor));
            languageNode.appendChild(document.createTextNode(' ' + language));
            meta.appendChild(languageNode);
        }

        if (!compact) {
            if (repo.forks_count) {
                var forks = el('span', 'mr-3 no-break');
                forks.appendChild(icon('fas fa-code-branch'));
                forks.appendChild(document.createTextNode(' ' + formatCount(repo.forks_count)));
                meta.appendChild(forks);
            }
            var updated = el('span', 'mr-3 no-break');
            updated.appendChild(icon('far fa-clock'));
            updated.appendChild(document.createTextNode(' ' + formatRelative(repo.pushed_at)));
            meta.appendChild(updated);
        }

        if (repo.homepage) {
            var demo = el('a', 'mr-3 no-break text-muted');
            demo.href = repo.homepage;
            demo.target = '_blank';
            demo.rel = 'noopener';
            demo.appendChild(icon('fas fa-external-link-alt'));
            demo.appendChild(document.createTextNode(' Demo'));
            meta.appendChild(demo);
        }

        var repoLink = el('a', 'ml-auto no-break');
        repoLink.href = repo.html_url;
        repoLink.target = '_blank';
        repoLink.rel = 'noopener';
        repoLink.appendChild(document.createTextNode('GitHub '));
        repoLink.appendChild(icon('fas fa-angle-double-right'));
        meta.appendChild(repoLink);

        body.appendChild(meta);
        card.appendChild(body);
        column.appendChild(card);
        return column;
    }

    function setStatus(container, message) {
        var status = document.getElementById('github-projects-status');
        if (status) status.textContent = message;
    }

    function showMessage(container, message, withLink) {
        container.innerHTML = '';
        var wrapper = el('div', 'col-12');
        var paragraph = el('p', 'small text-muted mb-0', message);
        if (withLink) {
            var link = el('a', '', ' Open my GitHub profile ');
            link.href = withLink;
            link.target = '_blank';
            link.rel = 'noopener';
            paragraph.appendChild(link);
        }
        wrapper.appendChild(paragraph);
        container.appendChild(wrapper);
    }

    function loadCache() {
        try {
            var cached = readJSON(window.localStorage.getItem(CACHE_KEY));
            if (cached && Array.isArray(cached.repos) && cached.ts) {
                return cached;
            }
        } catch (err) {
            /* localStorage may be unavailable */
        }
        return null;
    }

    function saveCache(repos) {
        try {
            window.localStorage.setItem(CACHE_KEY, JSON.stringify({ ts: Date.now(), repos: repos }));
        } catch (err) {
            /* ignore quota errors */
        }
    }

    function fetchRepos(user) {
        return fetch(API_ROOT + '/users/' + encodeURIComponent(user) + '/repos?per_page=100&sort=pushed', {
            headers: { 'Accept': 'application/vnd.github+json' }
        }).then(function (response) {
            if (!response.ok) {
                throw new Error('HTTP ' + response.status);
            }
            return response.json();
        });
    }

    function render(container, repos, config) {
        var limit = parseInt(container.getAttribute('data-limit'), 10) || 0;
        var compact = container.getAttribute('data-compact') === 'true';
        var sorted = sortRepos(repos, config);
        var shown = limit > 0 ? sorted.slice(0, limit) : sorted;

        container.innerHTML = '';
        if (!shown.length) {
            showMessage(container, 'No public repositories to show yet.', 'https://github.com/' + config.github_user);
            return 0;
        }

        var fragment = document.createDocumentFragment();
        shown.forEach(function (repo) {
            fragment.appendChild(buildCard(repo, config, compact));
        });
        container.appendChild(fragment);
        return shown.length;
    }

    function init() {
        var containers = Array.prototype.slice.call(document.querySelectorAll('[data-github-projects]'));
        if (!containers.length) return;

        var config = readJSON(containers[0].getAttribute('data-config'));
        if (!config.github_user) return;

        var cache = loadCache();
        var now = Date.now();
        var isFresh = cache && (now - cache.ts) < CACHE_TTL;

        if (isFresh) {
            containers.forEach(function (container) { render(container, cache.repos, config); });
            setStatus(containers[0], 'Star counts cached from GitHub (' + formatRelative(new Date(cache.ts).toISOString()) + ').');
            return;
        }

        containers.forEach(function (container) {
            if (!container.querySelector('.project-card')) {
                container.innerHTML = '';
                for (var i = 0; i < 2; i++) {
                    var placeholder = el('div', 'col-12 col-md-6 mb-3');
                    var skeleton = el('div', 'card border-0 shadow-sm rounded-xl w-100');
                    var skeletonBody = el('div', 'card-body');
                    skeletonBody.appendChild(el('div', 'project-skeleton mb-2'));
                    skeletonBody.appendChild(el('div', 'project-skeleton mb-2'));
                    skeletonBody.appendChild(el('div', 'project-skeleton'));
                    skeleton.appendChild(skeletonBody);
                    placeholder.appendChild(skeleton);
                    container.appendChild(placeholder);
                }
            }
        });

        fetchRepos(config.github_user)
            .then(function (repos) {
                var visible = filterRepos(repos, config);
                saveCache(visible);
                containers.forEach(function (container) { render(container, visible, config); });
                setStatus(containers[0], 'Star counts fetched live from GitHub.');
            })
            .catch(function (error) {
                if (cache) {
                    containers.forEach(function (container) { render(container, cache.repos, config); });
                    setStatus(containers[0], 'Showing cached projects (GitHub API unavailable: ' + error.message + ').');
                } else {
                    containers.forEach(function (container) {
                        showMessage(container, 'Could not load repositories from GitHub (' + error.message + ').', 'https://github.com/' + config.github_user);
                    });
                    setStatus(containers[0], '');
                }
            });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
