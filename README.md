# tabby-places-manager – Places manager for Tabby

English · [Čeština](README.cs.md)

A **Places** tab that opens when [Tabby](https://github.com/Eugeny/tabby) starts:

- **Connection type tiles**: All, Local, WSL, SSH, COM, Telnet (and Other when present). Click to filter.
- **Search** across names, hosts, commands and group paths, ignoring diacritics. Typing `user@host` offers a quick connect.
- **"Connect to address" row**: type `user@server.example:22` and click **SSH** or **Telnet** (Enter = SSH),
  or **Save…** to store it as a new host.
- **Side panel**: Favorites (☆), Recent, Folders (local directories → terminal in that folder), All places,
  and the tree of Tabby profile groups (nested) with counts.
- **Editing hosts and groups** (using Tabby's own dialogs from Settings → Profiles):
  - **+ New host** (SSH, Telnet, COM, Local) – created in the group that is open.
  - **New group / New subgroup…**, and the **+** button next to "Groups".
  - Right-click or **⋯** on a host: Open, Edit…, Duplicate…, Move to group, Favorite, Delete…
  - Right-click or **⋯** on a group: New host in this group, New subgroup, Edit, Delete
    (moving its hosts to "Ungrouped" or deleting them).
  - Drag a host onto a group to move it there.
  - Groups Tabby generates itself (Built-in, `.ssh/config` import) are read-only.
- Keys: ↑ ↓ select, Enter open, Esc clear, Ctrl+F search, Backspace = one group up.
- Compass button in the toolbar and **Ctrl+Shift+M** (change in Settings → Hotkeys).
- Settings → Places manager: open on startup, close after launch, built-in places,
  language (Čeština, English, Deutsch, Español, or "auto" from Tabby/system).

Profiles and groups are stored in Tabby's `config.yaml` exactly as Settings does it;
the plugin's own data lives under `placesManager` (favorites, folders, options).

## Install

**Windows** – in PowerShell:

```powershell
irm https://raw.githubusercontent.com/Fires04/FireTabbyManager/main/get.ps1 | iex
```

**Linux / macOS**:

```sh
curl -fsSL https://raw.githubusercontent.com/Fires04/FireTabbyManager/main/get.sh | sh
```

Then quit Tabby completely and start it again. The script downloads the latest release and unpacks it into
Tabby's plugins folder (Windows `%APPDATA%\tabby\plugins`, Linux `~/.config/tabby/plugins`,
macOS `~/Library/Application Support/tabby/plugins`). For portable Tabby or another location,
set `TABBY_PLUGINS_DIR` to the `plugins` folder first.

**Manually**: download `tabby-places-manager.zip` from [Releases](https://github.com/Fires04/FireTabbyManager/releases)
and unzip it into `<plugins folder>/node_modules/tabby-places-manager`.

**From source** (needs Node.js): `.\install.ps1` on Windows.

Uninstall: delete `node_modules/tabby-places-manager` in the plugins folder and restart Tabby.

Tested with Tabby 1.0.235 (nightly).

## Development

```powershell
npm install --legacy-peer-deps
npm run watch
```

Sources in `src/` (Angular 15, JIT – every constructor parameter has `@Inject`):
`places.service.ts` data and launching, `editor.service.ts` creating/editing hosts and groups,
`components/placesTab.component.ts` UI, `index.ts` module and startup, `providers.ts` toolbar/hotkey/settings,
`i18n.ts` texts.

New release: bump the version in `package.json`, run `npm run pack-release` and attach
`release/tabby-places-manager.zip` to a new GitHub release.

## License

MIT
