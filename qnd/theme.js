/* Qatar National Day x winter theme — additive, self-removing out of season.
 *
 * Adds: a ribbon with a live countdown to 18 December, the flag's serrated edge,
 * scroll-reveal motion on the page's own sections, and a faint drift of motes.
 * Touches no existing markup beyond adding classes, so the brand's own layout
 * and styles stay exactly as they were. */
(function () {
    "use strict";

    // The theme shows itself only inside the national-day window and then stops
    // on its own, so a maroon banner can't still be up in March.
    var WINDOW_START = { m: 12, d: 1 };
    var WINDOW_END = { m: 12, d: 31 };
    var ND = { m: 12, d: 18 };

    var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    function inWindow(now) {
        var m = now.getMonth() + 1, d = now.getDate();
        var after = m > WINDOW_START.m || (m === WINDOW_START.m && d >= WINDOW_START.d);
        var before = m < WINDOW_END.m || (m === WINDOW_END.m && d <= WINDOW_END.d);
        return after && before;
    }

    function target(now) {
        // Doha is UTC+3 year round; build the date in that offset so the
        // countdown flips at local midnight regardless of the viewer's zone.
        var y = now.getFullYear();
        var t = new Date(Date.UTC(y, ND.m - 1, ND.d, 0, 0, 0) - 3 * 3600 * 1000);
        if (t.getTime() < now.getTime()) t = new Date(Date.UTC(y + 1, ND.m - 1, ND.d) - 3 * 3600 * 1000);
        return t;
    }

    function el(tag, cls, html) {
        var e = document.createElement(tag);
        if (cls) e.className = cls;
        if (html != null) e.innerHTML = html;
        return e;
    }

    function dismissed() {
        try { return localStorage.getItem("qnd-ribbon-dismissed") === String(new Date().getFullYear()); }
        catch (e) { return false; }
    }

    function buildRibbon() {
        if (dismissed()) return null;
        var bar = el("div", "qnd-ribbon");
        var inner = el("div", "qnd-ribbon-inner");

        var msg = el("div", "qnd-ribbon-text");
        // The two trimmable halves are their own spans so the phone layout can
        // drop them and keep the banner to a single line.
        msg.innerHTML = '<span class="qnd-trim">Celebrating </span>'
            + 'Qatar National Day'
            + '<span class="qnd-trim"> — 18 December</span>'
            + '<span class="qnd-ar" dir="rtl" lang="ar">اليوم الوطني لدولة قطر</span>';

        var count = el("div", "qnd-count");
        count.setAttribute("aria-live", "off");

        var close = el("button", "qnd-close", "&times;");
        close.setAttribute("aria-label", "Dismiss National Day banner");
        close.addEventListener("click", function () {
            bar.remove();
            try { localStorage.setItem("qnd-ribbon-dismissed", String(new Date().getFullYear())); } catch (e) {}
        });

        inner.appendChild(msg);
        inner.appendChild(count);
        inner.appendChild(close);
        bar.appendChild(inner);

        function unit(n, label) {
            return '<span class="qnd-unit"><b>' + n + '</b><span>' + label + '</span></span>';
        }

        function tick() {
            var now = new Date();
            var diff = target(now) - now;
            if (diff <= 0) {
                count.innerHTML = '<span class="qnd-unit"><b>Happy National Day</b></span>';
                return;
            }
            var s = Math.floor(diff / 1000);
            var d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), mi = Math.floor(s % 3600 / 60);
            count.innerHTML = unit(d, "d") + unit(h, "h") + unit(mi, "m");
        }
        tick();
        setInterval(tick, 30000);
        return bar;
    }

    function addEdge(afterRibbon) {
        var s = el("div", "qnd-edge");
        s.setAttribute("aria-hidden", "true");
        afterRibbon.appendChild(s);
    }

    // Scroll reveal ------------------------------------------------------
    var REVEAL = [
        ".menu-card", ".link-card", ".branch-card", ".location-card",
        ".location-item", ".menu-item", ".feature", ".feature-card",
        ".about-content", ".gallery-item", ".category-section"
    ].join(",");

    function reveal() {
        if (reduced || !("IntersectionObserver" in window)) return;
        var nodes = Array.prototype.slice.call(document.querySelectorAll(REVEAL));
        if (!nodes.length) return;
        var vh = window.innerHeight || 800;
        var io = new IntersectionObserver(function (entries) {
            entries.forEach(function (en) {
                if (en.isIntersecting) {
                    en.target.classList.add("qnd-in");
                    io.unobserve(en.target);
                }
            });
        }, { rootMargin: "0px 0px -8% 0px", threshold: 0.05 });

        var group = 0, lastTop = -9999;
        nodes.forEach(function (n) {
            var top = n.getBoundingClientRect().top;
            // Leave anything already on screen alone -- hiding it would flash
            // the page blank on load.
            if (top < vh * 0.9) return;
            group = (Math.abs(top - lastTop) < 40) ? group + 1 : 0;
            lastTop = top;
            n.setAttribute("data-qnd-d", String(Math.min(group, 5)));
            n.classList.add("qnd-io");
            io.observe(n);
        });
    }

    // Motes --------------------------------------------------------------
    function motes() {
        if (reduced) return;
        if (window.innerWidth < 600) return;      // keep phones cheap
        var layer = el("div", "qnd-motes");
        layer.setAttribute("aria-hidden", "true");
        var n = 18;
        for (var i = 0; i < n; i++) {
            var m = el("span", "qnd-mote");
            var size = 2 + Math.random() * 3;
            m.style.width = size + "px";
            m.style.height = size + "px";
            m.style.left = (Math.random() * 100) + "%";
            m.style.setProperty("--qnd-mote-x", (Math.random() * 120 - 60) + "px");
            m.style.setProperty("--qnd-mote-o", (0.18 + Math.random() * 0.3).toFixed(2));
            m.style.animationDuration = (14 + Math.random() * 16) + "s";
            m.style.animationDelay = (-Math.random() * 25) + "s";
            layer.appendChild(m);
        }
        document.body.appendChild(layer);
    }

    // Pinned headers -----------------------------------------------------
    // A header with position:fixed is not moved by inserting the ribbon into the
    // flow, so it would cover it. When one is present the ribbon switches to
    // fixed positioning, the document is padded down by the ribbon's height, and
    // the header keeps its own top offset plus that height -- then both slide up
    // together as the page scrolls, so once the ribbon is gone the header sits
    // exactly where the site put it.
    //
    // position:sticky needs none of this: a sticky header is still in the flow,
    // so the ribbon above it already pushes it down, and it only pins itself
    // once the ribbon has scrolled past.
    function offsetPinnedHeaders(host) {
        var H = host.offsetHeight;
        if (!H) return;
        var pinned = [];
        var nodes = document.querySelectorAll(
            "header, nav, .navbar, .nav-bar, .site-header, .header, .topbar, .top-bar, .menu-header, .category-nav"
        );
        Array.prototype.forEach.call(nodes, function (n) {
            if (host.contains(n)) return;
            var cs = window.getComputedStyle(n);
            if (cs.position !== "fixed") return;
            var t = parseFloat(cs.top);
            if (isNaN(t) || t < -1 || t > 160) return;          // not anchored to the top
            if (n.getBoundingClientRect().top > 160) return;     // sits lower down the page
            pinned.push({ el: n, top: t });
        });
        if (!pinned.length) return;

        host.style.position = "fixed";
        host.style.top = "0";
        host.style.left = "0";
        host.style.right = "0";
        document.documentElement.style.paddingTop = H + "px";

        var queued = false;
        function place() {
            queued = false;
            var y = window.pageYOffset || document.documentElement.scrollTop || 0;
            var o = Math.max(0, H - y);
            host.style.transform = "translateY(" + (o - H) + "px)";
            pinned.forEach(function (p) { p.el.style.top = (p.top + o) + "px"; });
        }
        window.addEventListener("scroll", function () {
            if (!queued) { queued = true; window.requestAnimationFrame(place); }
        }, { passive: true });
        window.addEventListener("resize", place, { passive: true });
        place();
    }

    function init() {
        if (!inWindow(new Date())) return;
        document.documentElement.setAttribute("data-qnd", "on");
        var host = el("div", "qnd-host");
        var bar = buildRibbon();
        if (bar) {
            host.appendChild(bar);
            addEdge(host);
            document.body.insertBefore(host, document.body.firstChild);
            offsetPinnedHeaders(host);
        }
        reveal();
        motes();
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init);
    } else {
        init();
    }
})();
