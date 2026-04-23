/**
 * @file dashboardHeader.js
 * Hanterar rendering + scroll för header
 */

import { unlockPanel } from "../../utils/panelLock.js";
import { buildPath } from "../../utils/path.js";

/**
 * Renderar header
 * Hämtar header-config baserat på HTML-filnamn
 */


/**
 * Renderar header
 */
export function renderHeader(config, pageFile) {
log1("function renderHeader(config, pageFile)", config, pageFile);
    const header = document.getElementById("header");

    if (!header) {
        console.error("#header saknas i DOM");
        return;
    }

    header.innerHTML = "";

    const nav = document.createElement("div");
    nav.className = "headerNav";

    config.pages.forEach(page => {
        const link = document.createElement("a");
        link.className = "headerButton";

        link.href = page.file === config.pages[0].file
            ? window.location.pathname
            : `${window.location.pathname}?config=${page.file}`;
            
        link.textContent = page.name;

        if (page.file.toLowerCase() === pageFile.toLowerCase()) {
            link.classList.add("active");
            link.removeAttribute("href"); // länk behövs inte på aktiv sida
        }
        
        nav.appendChild(link);
    });

    header.appendChild(nav);
}

/**
 * Scroll-effekt för header
 */
export function setupHeaderScroll() {
log1("function setupHeaderScroll()");
    const header = document.getElementById("header");
    const container = document.getElementById("dashboard");

    let isSmall = false;

    const shrinkAt = 60;
    const expandAt = 20;

    function handleScroll(y) {

        if (!isSmall && y > shrinkAt) {
            isSmall = true;
            header.classList.add("headerSmall");
        }
        else if (isSmall && y < expandAt) {
            isSmall = false;
            header.classList.remove("headerSmall");
        }
    }

    window.addEventListener("scroll", () => {
        handleScroll(window.scrollY);
    });

    container.addEventListener("scroll", () => {
        handleScroll(container.scrollTop);
    });
}

export function setupHeaderUnlock()  {
log1("function setupHeaderUnlock()");
    let pressTimer = null;
    let startX = 0;
    
    // Låntryck och Swepe höger på header
    header.addEventListener("pointerdown", (e) => {
        startX = e.clientX;
        
        pressTimer = setTimeout(() => {
            unlockPanel();
        }, 800); // 0.8 sek
    });

    header.addEventListener("pointerup", (e) => {
        const deltaX = e.clientX - startX;

        if (deltaX > 100) { // swipe höger
            unlockPanel();
        }
        
        clearTimeout(pressTimer);
    });

    header.addEventListener("pointerleave", () => {
        clearTimeout(pressTimer);
    });
    
}