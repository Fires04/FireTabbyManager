# tabby-places-manager – Správce míst pro Tabby

[English](README.md) · Čeština

Záložka **Místa**, která se otevře po spuštění Tabby:

- **Dlaždice typů připojení**: Vše, Lokální, WSL, SSH, COM, Telnet (a Ostatní, pokud jsou). Klik = filtr.
- **Vyhledávání**: přes názvy, hostitele, příkazy i cesty skupin, bez ohledu na diakritiku.
  Adresa typu `user@host` nabídne rychlé připojení.
- **Řádek „Připojit na adresu“**: napiš `uzivatel@server.cz:22` a klikni na **SSH** nebo **Telnet** (Enter = SSH).
- **Levý panel**: Oblíbené (☆), Nedávné, Složky (lokální adresáře → terminál v dané složce), Všechna místa,
  strom skupin profilů Tabby (včetně vnořených) s počty.
- **Úpravy hostů a skupin** (stejné dialogy jako v Nastavení → Profily):
  - **+ Nový host** (SSH, Telnet, COM, Lokální) – založí se do právě otevřené skupiny.
  - **Nová skupina / Nová podskupina…**, tlačítko **+** u nadpisu „Skupiny“.
  - Pravé tlačítko nebo **⋯** na hostu: Otevřít, Upravit…, Duplikovat…, Přesunout do skupiny, Oblíbené, Smazat…
  - Pravé tlačítko nebo **⋯** na skupině: Nový host v této skupině, Nová podskupina, Upravit, Smazat (s volbou přesunout hosty do „Bez skupiny“ nebo je smazat).
  - Přetažení hosta myší na skupinu ho přesune.
  - **Uložit…** v řádku adresy uloží zadanou adresu jako nový SSH/Telnet host.
  - Skupiny generované Tabby (Vestavěné, import z `.ssh/config`) upravovat nelze.
- Klávesy: ↑ ↓ výběr, Enter otevřít, Esc vymazat, Ctrl+F hledat, Backspace = o skupinu výš.
- Tlačítko s kompasem v liště a zkratka **Ctrl+Shift+M** (lze změnit v Nastavení → Klávesové zkratky).
- Nastavení → Správce míst: otevírat po startu, zavřít po spuštění, vestavěná místa, jazyk (čeština, English, Deutsch, Español, nebo „auto“ podle Tabby/systému).

Profily a skupiny ukládá standardně do `config.yaml` Tabby (stejně jako Nastavení); vlastní data jsou v `placesManager` (oblíbené, složky, volby).

## Instalace

**Windows** – v PowerShellu:

```powershell
irm https://raw.githubusercontent.com/Fires04/FireTabbyManager/main/get.ps1 | iex
```

**Linux / macOS**:

```sh
curl -fsSL https://raw.githubusercontent.com/Fires04/FireTabbyManager/main/get.sh | sh
```

Pak Tabby úplně zavři a spusť znovu. Skript stáhne poslední release a rozbalí ho do složky pluginů Tabby
(Windows `%APPDATA%\tabby\plugins`, Linux `~/.config/tabby/plugins`, macOS `~/Library/Application Support/tabby/plugins`).
Přenosná verze Tabby nebo jiné umístění: nejdřív nastav proměnnou `TABBY_PLUGINS_DIR` na složku `plugins`.

**Ručně**: stáhni `tabby-places-manager.zip` z [Releases](https://github.com/Fires04/FireTabbyManager/releases)
a rozbal ho do `<složka pluginů>/node_modules/tabby-places-manager`.

**Ze zdrojáků** (potřebuje Node.js): `.\install.ps1`.

Odinstalace: smaž složku `node_modules/tabby-places-manager` ve složce pluginů a restartuj Tabby.

Testováno s Tabby 1.0.235 (nightly).

## Vývoj

```powershell
npm install --legacy-peer-deps
npm run watch
```

Zdrojáky v `src/` (Angular 15, JIT – každý parametr konstruktoru má `@Inject`):
`places.service.ts` data a spouštění, `editor.service.ts` zakládání/úpravy hostů a skupin, `components/placesTab.component.ts` UI,
`index.ts` modul a otevření po startu, `providers.ts` lišta/zkratka/nastavení, `i18n.ts` texty.

Nový release: zvyš verzi v `package.json`, spusť `npm run pack-release` a soubor `release/tabby-places-manager.zip`
nahraj do nového GitHub release.
