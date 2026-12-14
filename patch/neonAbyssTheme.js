"use strict";

Object.defineProperty(exports, "__esModule", { value: true });
exports.attachNeonAbyssTheme = attachNeonAbyssTheme;

const path = require("path");
const fs = require("fs");

const THEME_FOLDER = "neon-abyss-theme";
const BG_CANDIDATES = ["bg.webp", "bg.jpg", "bg.jpeg", "bg.png", "bg.gif"];
const MIME_BY_EXT = {
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".webp": "image/webp",
    ".gif": "image/gif",
};

const textCache = new Map();
let imageCache = { path: null, mtime: 0, size: 0, data: "" };

function readCachedText(filePath) {
    try {
        if (!filePath || !fs.existsSync(filePath)) return "";
        const st = fs.statSync(filePath);
        const prev = textCache.get(filePath);
        if (prev && prev.mtime === st.mtimeMs && prev.size === st.size) {
            return prev.data;
        }
        const data = fs.readFileSync(filePath, "utf-8");
        if (textCache.size > 16) textCache.clear();
        textCache.set(filePath, { mtime: st.mtimeMs, size: st.size, data });
        return data;
    } catch (_) {
        return "";
    }
}

function readCachedImageDataUri(filePath) {
    try {
        if (!filePath || !fs.existsSync(filePath)) return "";
        const ext = path.extname(filePath).toLowerCase();
        const mime = MIME_BY_EXT[ext];
        if (!mime) return "";
        const st = fs.statSync(filePath);
        if (st.size > 25 * 1024 * 1024) return "";
        if (
            imageCache.path === filePath &&
            imageCache.mtime === st.mtimeMs &&
            imageCache.size === st.size
        ) {
            return imageCache.data;
        }
        let buf = fs.readFileSync(filePath);
        let outMime = mime;
        if (buf.length > 1200 * 1024 && ext !== ".gif") {
            try {
                const { nativeImage } = require("electron");
                if (nativeImage && typeof nativeImage.createFromBuffer === "function") {
                    const img = nativeImage.createFromBuffer(buf);
                    if (!img.isEmpty()) {
                        const sz = img.getSize();
                        const resized = sz.width > 1920 ? img.resize({ width: 1920, quality: "good" }) : img;
                        buf = resized.toJPEG(85);
                        outMime = "image/jpeg";
                    }
                }
            } catch (_) {}
        }
        const b64 = buf.toString("base64");
        const data = `url("data:${outMime};base64,${b64}")`;
        imageCache = { path: filePath, mtime: st.mtimeMs, size: st.size, data };
        return data;
    } catch (_) {
        return "";
    }
}

function getThemeDir() {
    return path.join(process.resourcesPath || "", THEME_FOLDER);
}

function loadConfig(themeDir) {
    const defaults = {
        backgroundImage: "auto",
        backgroundDim: 0.42,
        panelOpacity: 0.68,
        ambientCreature: "jellyfish",
        creatureCount: 5,
        enableCursorParticles: true,
        enableClickFish: true,
        maxFish: 12,
        neonColor: "#00d8ff",
        targetFps: 60,
    };
    const raw = readCachedText(path.join(themeDir, "config.json"));
    if (!raw) return defaults;
    try {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
            return Object.assign(defaults, parsed);
        }
        return defaults;
    } catch (_) {
        return defaults;
    }
}

function resolveBackgroundCss(themeDir, bgSetting) {
    if (!bgSetting || bgSetting === "none") {
        imageCache = { path: null, mtime: 0, size: 0, data: "" };
        return "none";
    }
    if (bgSetting === "auto") {
        for (const name of BG_CANDIDATES) {
            const p = path.join(themeDir, name);
            if (fs.existsSync(p)) {
                return readCachedImageDataUri(p) || "none";
            }
        }
        imageCache = { path: null, mtime: 0, size: 0, data: "" };
        return "none";
    }
    const candidate = path.isAbsolute(bgSetting)
        ? bgSetting
        : path.join(themeDir, bgSetting);
    return readCachedImageDataUri(candidate) || "none";
}

function parseNeonRgb(hex) {
    const m = /^#?([0-9a-fA-F]{6})$/.exec(String(hex || "").trim());
    if (!m) return { hex: "#00d8ff", rgb: "0 216 255" };
    const n = parseInt(m[1], 16);
    const r = (n >> 16) & 255;
    const g = (n >> 8) & 255;
    const b = n & 255;
    return { hex: "#" + m[1], rgb: `${r} ${g} ${b}` };
}

function buildInjectedCss(themeDir, cfg) {
    const baseCss = readCachedText(path.join(themeDir, "neon-abyss.css"));
    if (!baseCss) return "";

    const bgUrl = resolveBackgroundCss(themeDir, cfg.backgroundImage);
    const rawDim = Number(cfg.backgroundDim);
    const dim = Math.max(0, Math.min(0.9, Number.isFinite(rawDim) ? rawDim : 0.42));
    const rawOp = Number(cfg.panelOpacity);
    const opacity = Math.max(0.20, Math.min(0.95, Number.isFinite(rawOp) ? rawOp : 0.68));
    const neon = parseNeonRgb(cfg.neonColor);

    const overrides = `
:root {
  --na-bg-image: ${bgUrl};
  --na-bg-dim: ${dim};
  --na-panel-alpha: ${opacity};
  --na-neon: ${neon.hex};
  --na-neon-rgb: ${neon.rgb};
}
`;
    return baseCss + "\n" + overrides;
}

function attachNeonAbyssTheme(win) {
    try {
        const wc = win && win.webContents;
        if (!wc) return;

        let lastCssKey = null;
        let cssChain = Promise.resolve();
        let closed = false;

        const applyCss = (css) => {
            cssChain = cssChain.then(async () => {
                if (closed || wc.isDestroyed()) return;
                if (lastCssKey) {
                    try { await wc.removeInsertedCSS(lastCssKey); } catch (_) {}
                    lastCssKey = null;
                }
                if (closed || wc.isDestroyed()) return;
                lastCssKey = await wc.insertCSS(css);
            }).catch((e) => console.error("[neon-abyss] insertCSS failed:", e));
        };

        const onDomReady = () => {
            if (closed || wc.isDestroyed()) return;
            try {
                const themeDir = getThemeDir();
                const cfg = loadConfig(themeDir);

                const css = buildInjectedCss(themeDir, cfg);
                if (css) applyCss(css);

                const fxScript = readCachedText(path.join(themeDir, "neon-abyss-fx.js"));
                if (fxScript && !wc.isDestroyed()) {
                    const runtimeCfg = {
                        ambientCreature: cfg.ambientCreature,
                        creatureCount: cfg.creatureCount,
                        enableCursorParticles: cfg.enableCursorParticles,
                        enableClickFish: cfg.enableClickFish,
                        maxFish: cfg.maxFish,
                        neonColor: cfg.neonColor,
                        targetFps: cfg.targetFps,
                    };
                    const payload = `window.__NA_CONFIG = ${JSON.stringify(runtimeCfg)};\n${fxScript}`;
                    wc.executeJavaScript(payload, true)
                        .catch((e) => console.error("[neon-abyss] FX inject failed:", e));
                }
            } catch (e) {
                console.error("[neon-abyss] dom-ready hook failed:", e);
            }
        };

        wc.on("dom-ready", onDomReady);
        win.once("closed", () => {
            closed = true;
            lastCssKey = null;
            try {
                if (!wc.isDestroyed()) wc.removeListener("dom-ready", onDomReady);
            } catch (_) {}
        });
    } catch (e) {
        console.error("[neon-abyss] attach failed:", e);
    }
}
