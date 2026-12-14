<div align="center">

# Antigravity Neon Abyss Theme

**A lightweight, translucent neon-blue theme and interactive ambient canvas suite engineered for Google Antigravity 2.x on Windows.**

[![CI](https://github.com/nazedev/antigravity-neon-abyss/actions/workflows/ci.yml/badge.svg)](https://github.com/nazedev/antigravity-neon-abyss/actions/workflows/ci.yml)
[![Platform](https://img.shields.io/badge/Platform-Windows%2010%20%7C%2011-0078D6?style=flat)](https://github.com/nazedev/antigravity-neon-abyss)
[![Compatibility](https://img.shields.io/badge/Antigravity-2.x-00a8e8?style=flat)](https://github.com/nazedev/antigravity-neon-abyss)
[![License](https://img.shields.io/badge/License-MIT-00d8ff?style=flat)](https://github.com/nazedev/antigravity-neon-abyss/blob/main/LICENSE)
[![Stars](https://img.shields.io/github/stars/nazedev/antigravity-neon-abyss?style=flat&color=00d8ff)](https://github.com/nazedev/antigravity-neon-abyss/stargazers)
[![Last Commit](https://img.shields.io/github/last-commit/nazedev/antigravity-neon-abyss?style=flat&color=00a8e8)](https://github.com/nazedev/antigravity-neon-abyss/commits/main)
![Visitors](https://visitor-badge.laobi.icu/badge?page_id=nazedev.antigravity-neon-abyss)

[![Live Interactive Preview](https://img.shields.io/badge/Live%20Preview-Open%20in%20Browser-00d8ff?style=for-the-badge)](https://htmlpreview.github.io/?https://github.com/nazedev/antigravity-neon-abyss/blob/main/preview.html)

</div>

---

Neon Abyss enhances the default desktop interface with semi-transparent UI surfaces, custom background image support, bioluminescent ambient animations (jellyfish or flying birds), motion-only cursor particles, and click-to-spawn swimming neon fish—all built around a minimal, zero-network architecture designed for minimal CPU and GPU overhead.

> [!NOTE]
> All visual assets, stylesheets, animation scripts, and configuration files are deployed **outside** `app.asar`. After initial installation, you can edit settings or swap wallpapers and apply changes immediately by pressing `Ctrl + R` inside Antigravity without reinstalling.

---

## Screenshots

### Default Theme (Built-in Deep Neon Gradient)
Default installation without a custom wallpaper, featuring the translucent sidebar, deep abyss gradient, and ambient bioluminescent neon-blue jellyfish.

![Default Neon Abyss Theme](assets/01-default-theme.png)

### Cursor Particles & Click-to-Spawn Neon Fish
Interactive canvas effects in action: motion-triggered cursor sparkles and neon-blue fish darting out along random swimming paths with glowing particle trails on every click.

![Interactive Cursor Particles and Click-to-Spawn Neon Fish](assets/02-cursor-and-fish-fx.png)

### Custom Background Image Applied
Home view after setting a custom wallpaper via `set-background.bat`, blending seamlessly behind the translucent panels and ambient neon creatures.

![Custom Background Image Applied](assets/03-custom-background.png)

### Active Chat with Custom Background
Normal conversation view with a custom aurora wallpaper visible across both the left sidebar and main chat area while preserving sharp code block and text readability.

![Active Chat View with Custom Background](assets/04-chat-with-background.png)

### Chat & Side-by-Side Code Editing / Review
Split workspace showing chat alongside the code review/editor pane over a custom background, with translucent surfaces and subtle ambient jellyfish floating across the interface.

![Chat and Side-by-Side Code Review with Custom Background](assets/05-chat-and-code-review.png)

---

## Features

- **Translucent UI & Custom Wallpaper Support**
  - Semi-transparent sidebar, card, and editor surfaces allow a custom background image (`.jpg`, `.jpeg`, `.png`, `.webp`, `.gif`) or the built-in deep-abyss gradient to show through while keeping text, dialogs, and dropdown menus crisp and legible.
  - Supports both Dark Mode and Light Mode.
- **Ambient Bioluminescent Animations**
  - Displays glowing neon-blue **jellyfish** gently pulsing and drifting across the viewport with undulating tentacles and subtle trailing particles.
  - Configurable to display **flying neon-blue birds** (`"birds"`), **both** (`"both"`), or **disabled** (`"none"`).
- **Motion-Only Cursor Particles**
  - Emits subtle neon-blue particles strictly when the pointer moves (distance-throttled at 18px intervals; zero particles spawned while stationary).
- **Click-to-Spawn Swimming Fish**
  - Left-clicking anywhere in the window creates a subtle ripple and spawns a neon-blue fish that darts out, swims along an organic random path with trailing particles, and fades smoothly (capped at 12 concurrent fish by default).
  - Uses passive, non-blocking event listeners so UI buttons, menus, inputs, and text selection remain completely unaffected.
- **Performance-First Architecture**
  - Single unified `<canvas>` overlay with DPR capped at `1.25x` to minimize GPU fill-rate on HiDPI displays.
  - Zero `ctx.shadowBlur` calls—glow effects use a pre-rendered 32x32 offscreen radial sprite and lightweight two-pass vector strokes.
  - Pre-allocated fixed-size particle pools eliminate per-frame garbage collection spikes.
  - Automatically pauses the animation loop whenever the window is hidden or minimized (`document.hidden`).
- **Local-Only & Reversible**
  - Zero external network requests, zero telemetry, and zero third-party runtime dependencies.
  - Automatically backs up `app.asar` to `app.asar.neon-abyss-backup` prior to patching and restores it cleanly on uninstall.

---

## Requirements

- **Operating System**: Windows 10 / 11 (x64)
- **Target Application**: Google Antigravity 2.x
- **Runtime**: [Node.js](https://nodejs.org/) v18 or newer (`node` and `npx` available in `PATH`)

> [!IMPORTANT]
> Antigravity locks `app.asar` while running. You must **completely close Antigravity** (including exiting from the Windows system tray) before running the installer or uninstaller, or pass the `-KillRunning` switch via PowerShell.

---

## Quick Start

### 1. Preview in Browser (Optional)

You can test the ambient jellyfish/birds, cursor particles, click-to-spawn fish, panel transparency sliders, and custom wallpaper upload directly in your browser before installing:

- **Direct Browser Preview (Rendered)**: [Open Live Preview via HTMLPreview](https://htmlpreview.github.io/?https://github.com/nazedev/antigravity-neon-abyss/blob/main/preview.html)
- **Raw HTML File**: [raw.githubusercontent.com/.../preview.html](https://raw.githubusercontent.com/nazedev/antigravity-neon-abyss/main/preview.html)
- **Local Preview**: Open `preview.html` directly in any modern browser (Chrome, Edge, Firefox) after cloning the repository.

> [!NOTE]
> GitHub serves `raw.githubusercontent.com` files with a `text/plain` header, so browsers display raw source code instead of rendering the page. Use the **Live Preview** link above (powered by `htmlpreview.github.io`)—or enable GitHub Pages—to render `preview.html` directly in the browser.

### 2. Installation

1. Close Antigravity completely (check the system tray).
2. Double-click `install.bat`, **or** run the PowerShell installer directly:

```powershell
# PowerShell: standard installation (requires Antigravity to be closed)
powershell -ExecutionPolicy Bypass -File .\install.ps1

# PowerShell: install with custom creature mode, wallpaper, and transparency
powershell -ExecutionPolicy Bypass -File .\install.ps1 -KillRunning -Creature birds -Background "C:\Path\To\wallpaper.jpg" -PanelOpacity 0.35
```

```cmd
:: CMD: install directly with options and custom background
install.bat -KillRunning -Creature jellyfish -Background "C:\Path\To\wallpaper.jpg"
```

3. Launch Antigravity.

> [!WARNING]
> **Re-installation Required After Antigravity Updates**: Whenever Google Antigravity updates automatically or manually, the updater replaces `app.asar` with the new official build and removes the theme loader. You will need to close Antigravity and re-run `install.bat` to re-apply the theme. Your existing `config.json` and custom wallpaper (`bg.*`) are preserved automatically across re-installs. If a future Antigravity update changes its internal `dist/utils.js` structure, the installer will safely abort without modifying `app.asar`.

---

## Setting or Changing the Background Image

You can set a custom wallpaper at any time without reinstalling:

1. **File Picker**: Double-click `set-background.bat` and select any `.jpg`, `.jpeg`, `.png`, `.webp`, or `.gif` file.
2. **Drag & Drop**: Drag an image file directly onto `set-background.bat`.
3. **PowerShell CLI**:
   ```powershell
   powershell -ExecutionPolicy Bypass -File .\set-background.ps1 -ImagePath "C:\Path\To\wallpaper.png"
   ```
4. Press **`Ctrl + R`** inside Antigravity to apply the new wallpaper immediately.

### Removing the Background Image (Keep Theme Installed)

You can remove the custom wallpaper while keeping the Neon Abyss theme and all animations active using any of the following methods:

1. **PowerShell CLI (automatically deletes deployed `bg.*` files)**:
   ```powershell
   powershell -ExecutionPolicy Bypass -File .\set-background.ps1 -Clear
   ```
2. **Disable via `config.json` (keeps your image file on disk for later reuse)**:
   Open `%LOCALAPPDATA%\Programs\Antigravity\resources\neon-abyss-theme\config.json` and change `"backgroundImage"` to `"none"`:
   ```json
   "backgroundImage": "none"
   ```
3. **Manual Removal**:
   Delete the `bg.jpg` (or `bg.png` / `bg.webp` / `bg.gif`) file inside `%LOCALAPPDATA%\Programs\Antigravity\resources\neon-abyss-theme\`.

After completing any of the options above, press **`Ctrl + R`** inside Antigravity to revert to the built-in deep neon gradient immediately without restarting.

> [!NOTE]
> **Image Validation & Auto-Optimization**: Background images must be at least **800x600 pixels** to avoid blurry/pixelated stretching (pass `-Force` to override). Images larger than **1.2 MB** are automatically downscaled to a crisp max 1920px JPEG so they stay lightweight and within Chromium's CSS URL size limits.

> [!TIP]
> For best readability, use darker or low-clutter wallpapers, or adjust `backgroundDim` and `panelOpacity` in `config.json` until text contrast feels comfortable.

---

## Configuration

### Quick CLI Configuration (CMD or PowerShell — No Restart Required)

You can change any option or wallpaper directly from **CMD** or **PowerShell** using `config.bat` / `config.ps1`, then press **`Ctrl + R`** inside Antigravity:

```cmd
:: CMD examples
config.bat -Creature jellyfish
config.bat -Creature birds -PanelOpacity 0.35 -BackgroundDim 0.35
config.bat -Creature both -Background "C:\Path\To\wallpaper.jpg"
config.bat -Background clear
config.bat -NeonColor #00ffcc -TargetFps 45 -CursorParticles on -ClickFish on
```

```powershell
# PowerShell examples
.\config.ps1 -Creature birds -CreatureCount 6
.\config.ps1 -Background "C:\Path\To\wallpaper.jpg" -PanelOpacity 0.30
.\config.ps1 -Background clear
```

Run `config.bat` (or `.\config.ps1`) with no arguments to print your active configuration.

### Manual `config.json` Editing

You can also edit the deployed configuration file directly at:

```text
%LOCALAPPDATA%\Programs\Antigravity\resources\neon-abyss-theme\config.json
```

Save the file and press **`Ctrl + R`** inside Antigravity for changes to take effect immediately.

### Default `config.json`

```json
{
  "backgroundImage": "auto",
  "backgroundDim": 0.42,
  "panelOpacity": 0.68,
  "ambientCreature": "jellyfish",
  "creatureCount": 5,
  "enableCursorParticles": true,
  "enableClickFish": true,
  "maxFish": 12,
  "neonColor": "#00d8ff",
  "targetFps": 60
}
```

### Configuration Reference

| Option | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `backgroundImage` | `string` | `"auto"` | `"auto"` detects `bg.webp/jpg/jpeg/png/gif` inside the theme folder. Also accepts `"none"` or an absolute file path. |
| `backgroundDim` | `number` | `0.42` | Darkness scrim overlay above the background image (`0.0` = no dim, `0.9` = very dark). |
| `panelOpacity` | `number` | `0.68` | Surface opacity for sidebars, cards, and editor containers (`0.20` to `0.95`). |
| `ambientCreature` | `string` | `"jellyfish"` | Ambient background animation mode: `"jellyfish"`, `"birds"`, `"both"`, or `"none"`. |
| `creatureCount` | `number` | `5` | Number of concurrent ambient creatures (`0` to `12`). |
| `enableCursorParticles` | `boolean` | `true` | Enables or disables subtle neon particles when moving the cursor. |
| `enableClickFish` | `boolean` | `true` | Enables or disables click-to-spawn swimming neon fish. |
| `maxFish` | `number` | `12` | Maximum number of simultaneous swimming fish (`1` to `24`). |
| `neonColor` | `string` | `"#00d8ff"` | Primary neon accent color in 6-digit hex format (`#RRGGBB`). |
| `targetFps` | `number` | `60` | Animation frame rate cap (`15` to `120`). Lowering to `30` or `45` reduces laptop battery usage. |

> [!TIP]
> If you want maximum battery efficiency on a laptop, set `"targetFps": 30` and `"creatureCount": 3` in `config.json`.

---

## Project Structure

```text
antigravity-neon-abyss/
├── assets/                   # Preview screenshots used in README.md
├── config.bat                # CMD/PowerShell quick configuration wrapper
├── config.ps1                # PowerShell live configuration & CLI utility
├── config.json               # Default configuration template
├── install.bat               # Windows one-click installer wrapper
├── install.ps1               # PowerShell installer (patches app.asar & deploys assets)
├── uninstall.bat             # Windows one-click uninstaller wrapper
├── uninstall.ps1             # Restores app.asar backup & removes theme files
├── set-background.bat        # Wallpaper picker / drag-and-drop wrapper
├── set-background.ps1        # PowerShell wallpaper utility
├── preview.html              # Standalone interactive browser preview
├── patch/
│   └── neonAbyssTheme.js     # Minimal main-process loader injected into app.asar
└── theme/
    ├── neon-abyss.css        # Translucent UI stylesheet (Dark & Light mode)
    └── neon-abyss-fx.js      # Canvas animation engine (creatures, fish, particles)
```

---

## Security & Privacy

> [!IMPORTANT]
> Modifying Electron `app.asar` archives should always be audited carefully. Every script in this repository is plain, readable, unminified source code with no obfuscation.

- **Zero Network Access**: `patch/neonAbyssTheme.js` and `theme/neon-abyss-fx.js` do not import or invoke `http`, `https`, `fetch`, `WebSocket`, or `child_process`. All assets are read exclusively from the local theme folder.
- **Minimal Patch Footprint**: `install.ps1` inserts only two lines into `dist/utils.js` and does not alter authentication flows, IPC handlers, preload scripts, or native window controls.
- **Build-Time Dependency**: `install.ps1` invokes `npx --yes @electron/asar` solely to extract and repack `app.asar` during installation.

---

## Uninstallation

To completely remove the theme and restore Antigravity to its original state:

1. Close Antigravity completely (check the system tray).
2. Double-click `uninstall.bat`, **or** run:

```powershell
powershell -ExecutionPolicy Bypass -File .\uninstall.ps1 -KillRunning
```

> [!CAUTION]
> Do not delete `app.asar.neon-abyss-backup` manually inside `%LOCALAPPDATA%\Programs\Antigravity\resources\` while the theme is installed, as `uninstall.ps1` uses it to restore the untouched original archive.

---

## Troubleshooting

- **Theme disappeared after an Antigravity update**
  Application updates overwrite `app.asar` with the stock version. Close Antigravity completely and re-run `install.bat` (your `config.json` and custom wallpaper remain intact).
- **Error: `Antigravity is currently running`**
  Close all Antigravity windows (including any background process or terminal running Antigravity) and exit the system tray icon, or run `install.ps1 -KillRunning`.
- **Error: `Failed to extract app.asar`**
  Ensure Node.js v18+ is installed and `npx` is accessible from your terminal (`node -v` and `npx -v`).
- **Changes in `config.json` or wallpaper do not appear**
  Verify that `config.json` contains valid JSON syntax, then press `Ctrl + R` in the Antigravity window to reload.
- **Custom wallpaper is not loading**
  Ensure the image file is under 25 MB and uses a supported extension (`.jpg`, `.jpeg`, `.png`, `.webp`, `.gif`).

---

## License

This project is released under the MIT License.
