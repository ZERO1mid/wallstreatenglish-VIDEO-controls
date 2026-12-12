
// ==UserScript==
// @name         Wall Street English - Video Controls by Ayman Fz
// @namespace    WSE.CustomControls
// @version      2.0
// @description  Custom video controls with automatic video detection - for my brain because the videos are long and boring and i wanted to make it faster
// @match        https://world.wallstreetenglish.com/*
// @match        http://world.wallstreetenglish.com/*
// @match        https://wallstreetenglish.com/*
// @match        https://world.wallstreetenglish.com/learn/dashboard/*
// @match        https://wallstreetenglish.com/learn/dashboared/*
// @match        https://wallstreetenglish.com/learn/*
// @run-at       document-idle
// @all-frames   true
// @grant        none
// ==/UserScript==

(() => {
    'use strict';

    if (window.__wseControlsInstalled) return;
    window.__wseControlsInstalled = true;

    let video = null;
    let panel = null;
    let progress = null;
    let status = null;
    let speed;
    let refreshTimer = null;

    function findVideo() {
        return document.querySelector("video");
    }

    function updateStatus(message) {
        if (status) status.textContent = message;
    }

    function getVideo() {
        return findVideo();
    }

    function button(label, action) {
        const b = document.createElement("button");
        b.textContent = label;

        Object.assign(b.style, {
            padding: "9px 12px",
            cursor: "pointer",
            border: "0",
            borderRadius: "6px",
            background: "#333",
            color: "white",
            fontWeight: "bold",
            whiteSpace: "nowrap"
        });

        b.onclick = action;
        panel.appendChild(b);
        return b;
    }

    function bindVideo(newVideo) {
        if (!newVideo) {
            video = null;
            updateStatus("No video found");
            return;
        }

        if (video === newVideo) {
            updateStatus("Video detected ✓");
            return;
        }

        if (video) {
            video.removeEventListener("timeupdate", updateProgress);
        }

        video = newVideo;
        video.playbackRate = Number(speed.value);

        video.addEventListener("timeupdate", updateProgress);

        updateStatus("Video detected ✓");
        updateProgress();
    }

    function updateProgress() {
        if (!video || !progress) return;

        if (Number.isFinite(video.duration) &&
            video.duration > 0 &&
            !progress.matches(":active")) {
            progress.value =
                (video.currentTime / video.duration) * 100;
        }
    }

    function seek(seconds) {
        const v = getVideo();
        if (!v) {
            scanAgain();
            return;
        }

        bindVideo(v);
        v.currentTime = Math.max(
            0,
            Math.min(v.duration || Infinity, v.currentTime + seconds)
        );
    }

    function scanAgain() {
        const found = findVideo();

        if (found) {
            bindVideo(found);
            updateStatus("Video found ✓");
        } else {
            video = null;
            updateStatus("Searching for video...");
        }

        return !!found;
    }

    function createControls() {
        if (document.getElementById("custom-video-controls")) {
            panel = document.getElementById("custom-video-controls");
            return;
        }

        panel = document.createElement("div");
        panel.id = "custom-video-controls";

        Object.assign(panel.style, {
            position: "fixed",
            bottom: "25px",
            left: "50%",
            transform: "translateX(-50%)",
            zIndex: "2147483647",
            background: "#171717",
            color: "white",
            padding: "12px",
            borderRadius: "12px",
            display: "flex",
            alignItems: "center",
            gap: "8px",
            fontSize: "14px",
            boxShadow: "0 4px 20px #0008",
            fontFamily: "Arial, sans-serif",
            flexWrap: "wrap",
            maxWidth: "95vw"
        });

        button("⏪ 10s", () => seek(-10));
        button("−5s", () => seek(-5));

        button("▶ / ❚❚", () => {
            const v = getVideo();
            if (!v) return scanAgain();

            bindVideo(v);
            v.paused ? v.play().catch(() => {}) : v.pause();
        });

        button("+5s", () => seek(5));
        button("⏩ 10s", () => seek(10));

        speed = document.createElement("select");

        [0.5, 1, 1.25, 1.5, 2, 2.5, 3, 4, 5].forEach(rate => {
            const option = document.createElement("option");
            option.value = rate;
            option.textContent = rate + "×";
            if (rate === 2) option.selected = true;
            speed.appendChild(option);
        });

        speed.style.padding = "9px";

        speed.onchange = () => {
            const v = getVideo();
            if (v) {
                bindVideo(v);
                v.playbackRate = Number(speed.value);
            }
        };

        panel.appendChild(speed);

        progress = document.createElement("input");
        progress.type = "range";
        progress.min = 0;
        progress.max = 100;
        progress.value = 0;
        progress.title = "Seek through video";
        progress.style.width = "120px";

        progress.oninput = () => {
            const v = getVideo();

            if (v && Number.isFinite(v.duration)) {
                bindVideo(v);
                v.currentTime =
                    (Number(progress.value) / 100) * v.duration;
            }
        };

        panel.appendChild(progress);

        button("🔄 إعادة البحث", scanAgain);

        status = document.createElement("span");
        status.textContent = "Searching...";
        status.style.fontSize = "12px";
        status.style.whiteSpace = "nowrap";
        panel.appendChild(status);

        (document.body || document.documentElement).appendChild(panel);
    }

    function initialize() {
        createControls();
        scanAgain();

        if (refreshTimer) clearInterval(refreshTimer);

        // Automatic search in case the video loads later
        refreshTimer = setInterval(() => {
            const current = findVideo();

            if (current && current !== video) {
                bindVideo(current);
            } else if (!current && video) {
                video.removeEventListener("timeupdate", updateProgress);
                video = null;
                updateStatus("No video found");
            }
        }, 1500);
    }

    // Keyboard shortcuts
    document.addEventListener("keydown", function(e) {
        if (["INPUT", "SELECT", "TEXTAREA"].includes(
            document.activeElement.tagName
        )) return;

        if (e.key === "ArrowRight") seek(5);
        if (e.key === "ArrowLeft") seek(-5);
    });

    // Watch for dynamically loaded videos
    const observer = new MutationObserver(() => {
        const current = findVideo();

        if (current && current !== video) {
            bindVideo(current);
        }
    });

    observer.observe(document.documentElement, {
        childList: true,
        subtree: true
    });

    initialize();

})();
