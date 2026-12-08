/* Site-wide visitor counter.
 *
 * Every page view bumps the counter and returns {"value": N} from a small free
 * counting service (abacus.jasoncameron.dev by default; no sign-up needed).
 * The URL lives in _data/display.yml (visitor_counter_url) and reaches every
 * page through a <meta> tag in _layouts/default.html, so the counting is
 * site-wide and the service can be swapped without touching this file.
 *
 * The homepage profile card displays the running total. The label starts
 * hidden: if the service is unreachable or answers with something unexpected,
 * the counter never appears instead of showing a broken "0" or an empty gap.
 */
(function () {
    var meta = document.querySelector('meta[name="visitor-counter-url"]');
    var url = meta ? meta.getAttribute("content") : "";
    if (!url) return;

    var box = document.getElementById("visitor-counter");
    var output = document.getElementById("visitor-count");
    var shown = false;

    function reveal(raw) {
        if (shown || !box || !output) return;
        var value = Number(raw);
        if (!isFinite(value) || value <= 0) return;
        output.textContent = value.toLocaleString("en-US");
        var word = document.getElementById("visitor-word");
        if (word) word.textContent = value === 1 ? "visit" : "visits";
        box.style.visibility = "visible";
        shown = true;
    }

    if (window.fetch) {
        fetch(url, { mode: "cors", cache: "no-store", credentials: "omit" })
            .then(function (response) { return response.ok ? response.json() : null; })
            .then(function (data) { if (data) reveal(data.value); })
            .catch(function () { /* counter is decorative: fail quietly */ });
        return;
    }

    var request = new XMLHttpRequest();
    request.onreadystatechange = function () {
        if (request.readyState !== 4 || request.status !== 200) return;
        try { reveal(JSON.parse(request.responseText).value); } catch (error) { /* ignore */ }
    };
    request.open("GET", url, true);
    request.send();
})();
