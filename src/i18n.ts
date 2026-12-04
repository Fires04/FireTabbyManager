import { Inject, Injectable } from '@angular/core'
import { ConfigService } from 'tabby-core'

type Dict = Record<string, string>

const CS: Dict = {
    'title': 'Místa',
    'subtitle': 'Vyber typ připojení, vyhledej nebo otevři místo ze složky',
    'toolbar': 'Správce míst',
    'hotkey': 'Zobrazit správce míst',

    'kind.all': 'Vše',
    'kind.local': 'Lokální',
    'kind.wsl': 'WSL',
    'kind.ssh': 'SSH',
    'kind.serial': 'COM',
    'kind.telnet': 'Telnet',
    'kind.other': 'Ostatní',

    'search.placeholder': 'Hledat místa, hostitele, složky…',
    'search.results': 'Výsledky hledání',
    'search.clear': 'Vymazat (Esc)',
    'refresh': 'Obnovit seznam',

    'nav.favorites': 'Oblíbené',
    'nav.recent': 'Nedávné',
    'nav.folders': 'Složky',
    'nav.all': 'Všechna místa',
    'nav.groups': 'Skupiny',
    'nav.collapse': 'Sbalit / rozbalit',

    'folders.add': 'Přidat složku…',
    'folders.remove': 'Odebrat ze seznamu',
    'folders.missing': 'Složka neexistuje: {path}',
    'folders.exists': 'Složka už v seznamu je',
    'folders.description': 'Lokální terminál v této složce',

    'fav.add': 'Přidat do oblíbených',
    'fav.remove': 'Odebrat z oblíbených',

    'connect.label': 'Připojit na adresu',
    'connect.placeholder': 'uživatel@server.cz:22',
    'connect.invalid': 'Neplatná adresa: {address}',
    'connect.noProvider': 'Plugin pro {type} není dostupný',
    'connect.hint': 'Enter = SSH',

    'quick.title': 'Rychlé připojení',
    'quick.hint': 'Enter = připojit',

    'empty.favorites': 'Zatím žádná oblíbená místa. Klikni na ☆ u libovolného místa.',
    'empty.recent': 'Zatím nic nebylo spuštěno.',
    'empty.folders': 'Žádné uložené složky. Přidej složku a otevírej v ní terminál jedním kliknutím.',
    'empty.search': 'Nic nenalezeno.',
    'empty.default': 'V této části nic není.',
    'empty.kind': 'Pro tento typ připojení tu nic není.',

    'error.noShell': 'Nenalezen žádný lokální shell',
    'error.launch': 'Nepodařilo se otevřít: {name}',

    'footer.keys': '↑ ↓ výběr · Enter otevřít · Esc vymazat · Ctrl+F hledat',

    'settings.title': 'Správce míst',
    'settings.openOnStartup': 'Otevřít při spuštění Tabby',
    'settings.openOnStartup.desc': 'Po startu se zobrazí záložka Místa (jen v hlavním okně)',
    'settings.closeAfterLaunch': 'Zavřít Místa po otevření připojení',
    'settings.closeAfterLaunch.desc': 'Jinak záložka Místa zůstane otevřená na pozadí',
    'settings.showBuiltin': 'Zobrazovat vestavěná místa',
    'settings.showBuiltin.desc': 'Lokální shelly, WSL distribuce a COM porty, které Tabby najde automaticky',
    'settings.open': 'Otevřít Místa',
    'settings.language': 'Jazyk pluginu',
    'settings.language.auto': 'Podle Tabby / systému',
}

const EN: Dict = {
    'title': 'Places',
    'subtitle': 'Pick a connection type, search, or open a place from a folder',
    'toolbar': 'Places manager',
    'hotkey': 'Show places manager',

    'kind.all': 'All',
    'kind.local': 'Local',
    'kind.wsl': 'WSL',
    'kind.ssh': 'SSH',
    'kind.serial': 'COM',
    'kind.telnet': 'Telnet',
    'kind.other': 'Other',

    'search.placeholder': 'Search places, hosts, folders…',
    'search.results': 'Search results',
    'search.clear': 'Clear (Esc)',
    'refresh': 'Refresh',

    'nav.favorites': 'Favorites',
    'nav.recent': 'Recent',
    'nav.folders': 'Folders',
    'nav.all': 'All places',
    'nav.groups': 'Groups',
    'nav.collapse': 'Collapse / expand',

    'folders.add': 'Add folder…',
    'folders.remove': 'Remove from list',
    'folders.missing': 'Folder does not exist: {path}',
    'folders.exists': 'This folder is already in the list',
    'folders.description': 'Local terminal in this folder',

    'fav.add': 'Add to favorites',
    'fav.remove': 'Remove from favorites',

    'connect.label': 'Connect to address',
    'connect.placeholder': 'user@server.com:22',
    'connect.invalid': 'Invalid address: {address}',
    'connect.noProvider': '{type} plugin is not available',
    'connect.hint': 'Enter = SSH',

    'quick.title': 'Quick connect',
    'quick.hint': 'Enter = connect',

    'empty.favorites': 'No favorites yet. Click ☆ next to any place.',
    'empty.recent': 'Nothing launched yet.',
    'empty.folders': 'No saved folders. Add one to open a terminal in it with one click.',
    'empty.search': 'Nothing found.',
    'empty.default': 'Nothing here.',
    'empty.kind': 'Nothing here for this connection type.',

    'error.noShell': 'No local shell found',
    'error.launch': 'Could not open: {name}',

    'footer.keys': '↑ ↓ select · Enter open · Esc clear · Ctrl+F search',

    'settings.title': 'Places manager',
    'settings.openOnStartup': 'Open when Tabby starts',
    'settings.openOnStartup.desc': 'Shows the Places tab after startup (main window only)',
    'settings.closeAfterLaunch': 'Close Places after opening a connection',
    'settings.closeAfterLaunch.desc': 'Otherwise the Places tab stays open in the background',
    'settings.showBuiltin': 'Show built-in places',
    'settings.showBuiltin.desc': 'Local shells, WSL distributions and COM ports detected by Tabby',
    'settings.open': 'Open Places',
    'settings.language': 'Plugin language',
    'settings.language.auto': 'Follow Tabby / system',
}

const DE: Dict = {
    'title': 'Orte',
    'subtitle': 'Verbindungstyp wählen, suchen oder einen Ort aus einem Ordner öffnen',
    'toolbar': 'Orte-Manager',
    'hotkey': 'Orte-Manager anzeigen',

    'kind.all': 'Alle',
    'kind.local': 'Lokal',
    'kind.wsl': 'WSL',
    'kind.ssh': 'SSH',
    'kind.serial': 'COM',
    'kind.telnet': 'Telnet',
    'kind.other': 'Andere',

    'search.placeholder': 'Orte, Hosts, Ordner suchen…',
    'search.results': 'Suchergebnisse',
    'search.clear': 'Leeren (Esc)',
    'refresh': 'Aktualisieren',

    'nav.favorites': 'Favoriten',
    'nav.recent': 'Zuletzt verwendet',
    'nav.folders': 'Ordner',
    'nav.all': 'Alle Orte',
    'nav.groups': 'Gruppen',
    'nav.collapse': 'Ein- / ausklappen',

    'folders.add': 'Ordner hinzufügen…',
    'folders.remove': 'Aus der Liste entfernen',
    'folders.missing': 'Ordner existiert nicht: {path}',
    'folders.exists': 'Dieser Ordner ist bereits in der Liste',
    'folders.description': 'Lokales Terminal in diesem Ordner',

    'fav.add': 'Zu Favoriten hinzufügen',
    'fav.remove': 'Aus Favoriten entfernen',

    'connect.label': 'Mit Adresse verbinden',
    'connect.placeholder': 'benutzer@server.de:22',
    'connect.invalid': 'Ungültige Adresse: {address}',
    'connect.noProvider': '{type}-Plugin ist nicht verfügbar',
    'connect.hint': 'Enter = SSH',

    'quick.title': 'Schnellverbindung',
    'quick.hint': 'Enter = verbinden',

    'empty.favorites': 'Noch keine Favoriten. Klicke auf ☆ neben einem Ort.',
    'empty.recent': 'Noch nichts gestartet.',
    'empty.folders': 'Keine gespeicherten Ordner. Füge einen hinzu, um darin mit einem Klick ein Terminal zu öffnen.',
    'empty.search': 'Nichts gefunden.',
    'empty.default': 'Hier ist nichts.',
    'empty.kind': 'Für diesen Verbindungstyp ist hier nichts.',

    'error.noShell': 'Keine lokale Shell gefunden',
    'error.launch': 'Konnte nicht geöffnet werden: {name}',

    'footer.keys': '↑ ↓ auswählen · Enter öffnen · Esc leeren · Strg+F suchen',

    'settings.title': 'Orte-Manager',
    'settings.openOnStartup': 'Beim Start von Tabby öffnen',
    'settings.openOnStartup.desc': 'Zeigt den Tab „Orte“ nach dem Start an (nur im Hauptfenster)',
    'settings.closeAfterLaunch': 'Orte nach dem Öffnen einer Verbindung schließen',
    'settings.closeAfterLaunch.desc': 'Sonst bleibt der Tab „Orte“ im Hintergrund geöffnet',
    'settings.showBuiltin': 'Integrierte Orte anzeigen',
    'settings.showBuiltin.desc': 'Lokale Shells, WSL-Distributionen und COM-Ports, die Tabby erkennt',
    'settings.open': 'Orte öffnen',
    'settings.language': 'Sprache des Plugins',
    'settings.language.auto': 'Wie Tabby / System',
}

const ES: Dict = {
    'title': 'Lugares',
    'subtitle': 'Elige un tipo de conexión, busca o abre un lugar desde una carpeta',
    'toolbar': 'Gestor de lugares',
    'hotkey': 'Mostrar el gestor de lugares',

    'kind.all': 'Todo',
    'kind.local': 'Local',
    'kind.wsl': 'WSL',
    'kind.ssh': 'SSH',
    'kind.serial': 'COM',
    'kind.telnet': 'Telnet',
    'kind.other': 'Otros',

    'search.placeholder': 'Buscar lugares, hosts, carpetas…',
    'search.results': 'Resultados de búsqueda',
    'search.clear': 'Borrar (Esc)',
    'refresh': 'Actualizar',

    'nav.favorites': 'Favoritos',
    'nav.recent': 'Recientes',
    'nav.folders': 'Carpetas',
    'nav.all': 'Todos los lugares',
    'nav.groups': 'Grupos',
    'nav.collapse': 'Contraer / expandir',

    'folders.add': 'Añadir carpeta…',
    'folders.remove': 'Quitar de la lista',
    'folders.missing': 'La carpeta no existe: {path}',
    'folders.exists': 'Esta carpeta ya está en la lista',
    'folders.description': 'Terminal local en esta carpeta',

    'fav.add': 'Añadir a favoritos',
    'fav.remove': 'Quitar de favoritos',

    'connect.label': 'Conectar a dirección',
    'connect.placeholder': 'usuario@servidor.es:22',
    'connect.invalid': 'Dirección no válida: {address}',
    'connect.noProvider': 'El plugin de {type} no está disponible',
    'connect.hint': 'Enter = SSH',

    'quick.title': 'Conexión rápida',
    'quick.hint': 'Enter = conectar',

    'empty.favorites': 'Aún no hay favoritos. Haz clic en ☆ junto a cualquier lugar.',
    'empty.recent': 'Todavía no se ha abierto nada.',
    'empty.folders': 'No hay carpetas guardadas. Añade una para abrir un terminal en ella con un clic.',
    'empty.search': 'No se encontró nada.',
    'empty.default': 'No hay nada aquí.',
    'empty.kind': 'No hay nada para este tipo de conexión.',

    'error.noShell': 'No se encontró ningún shell local',
    'error.launch': 'No se pudo abrir: {name}',

    'footer.keys': '↑ ↓ seleccionar · Enter abrir · Esc borrar · Ctrl+F buscar',

    'settings.title': 'Gestor de lugares',
    'settings.openOnStartup': 'Abrir al iniciar Tabby',
    'settings.openOnStartup.desc': 'Muestra la pestaña Lugares al iniciar (solo en la ventana principal)',
    'settings.closeAfterLaunch': 'Cerrar Lugares tras abrir una conexión',
    'settings.closeAfterLaunch.desc': 'Si no, la pestaña Lugares queda abierta en segundo plano',
    'settings.showBuiltin': 'Mostrar lugares integrados',
    'settings.showBuiltin.desc': 'Shells locales, distribuciones WSL y puertos COM detectados por Tabby',
    'settings.open': 'Abrir Lugares',
    'settings.language': 'Idioma del plugin',
    'settings.language.auto': 'Según Tabby / sistema',
}

/* ---------- creating / editing hosts and groups ---------- */

const CS_EDIT: Dict = {
    'new.host': 'Nový host',
    'new.group': 'Nová skupina',
    'new.subgroup': 'Nová podskupina…',
    'new.hostHere': 'Nový host v této skupině',
    'newKind.ssh': 'SSH host…',
    'newKind.telnet': 'Telnet host…',
    'newKind.serial': 'COM / sériový port…',
    'newKind.local': 'Lokální terminál…',
    'menu.open': 'Otevřít',
    'menu.edit': 'Upravit…',
    'menu.duplicate': 'Duplikovat…',
    'menu.moveTo': 'Přesunout do skupiny',
    'menu.noGroup': 'Bez skupiny',
    'menu.delete': 'Smazat…',
    'menu.rename': 'Přejmenovat…',
    'menu.openGroup': 'Zobrazit skupinu',
    'menu.editGroup': 'Upravit skupinu…',
    'menu.deleteGroup': 'Smazat skupinu…',
    'menu.more': 'Další akce',
    'confirm.delete': 'Smazat „{name}“?',
    'confirm.deleteBtn': 'Smazat',
    'confirm.keep': 'Ponechat',
    'confirm.groupProfiles': 'Skupina obsahuje hosty. Co s nimi?',
    'confirm.moveUngrouped': 'Přesunout do „Bez skupiny“',
    'confirm.deleteProfiles': 'Smazat je',
    'copy.name': '{name} (kopie)',
    'folders.renamePrompt': 'Nový název složky',
    'save.label': 'Uložit…',
    'save.asSsh': 'Uložit jako SSH host…',
    'save.asTelnet': 'Uložit jako Telnet host…',
    'error.editor': 'Editor profilů Tabby není dostupný',
    'footer.mouse': 'pravé tlačítko = akce · přetáhni hosta na skupinu',
}

const EN_EDIT: Dict = {
    'new.host': 'New host',
    'new.group': 'New group',
    'new.subgroup': 'New subgroup…',
    'new.hostHere': 'New host in this group',
    'newKind.ssh': 'SSH host…',
    'newKind.telnet': 'Telnet host…',
    'newKind.serial': 'COM / serial port…',
    'newKind.local': 'Local terminal…',
    'menu.open': 'Open',
    'menu.edit': 'Edit…',
    'menu.duplicate': 'Duplicate…',
    'menu.moveTo': 'Move to group',
    'menu.noGroup': 'No group',
    'menu.delete': 'Delete…',
    'menu.rename': 'Rename…',
    'menu.openGroup': 'Show group',
    'menu.editGroup': 'Edit group…',
    'menu.deleteGroup': 'Delete group…',
    'menu.more': 'More actions',
    'confirm.delete': 'Delete "{name}"?',
    'confirm.deleteBtn': 'Delete',
    'confirm.keep': 'Keep',
    'confirm.groupProfiles': 'The group contains hosts. What should happen to them?',
    'confirm.moveUngrouped': 'Move to "No group"',
    'confirm.deleteProfiles': 'Delete them',
    'copy.name': '{name} (copy)',
    'folders.renamePrompt': 'New folder name',
    'save.label': 'Save…',
    'save.asSsh': 'Save as SSH host…',
    'save.asTelnet': 'Save as Telnet host…',
    'error.editor': 'Tabby profile editor is not available',
    'footer.mouse': 'right-click = actions · drag a host onto a group',
}

const DE_EDIT: Dict = {
    'new.host': 'Neuer Host',
    'new.group': 'Neue Gruppe',
    'new.subgroup': 'Neue Untergruppe…',
    'new.hostHere': 'Neuer Host in dieser Gruppe',
    'newKind.ssh': 'SSH-Host…',
    'newKind.telnet': 'Telnet-Host…',
    'newKind.serial': 'COM / serielle Schnittstelle…',
    'newKind.local': 'Lokales Terminal…',
    'menu.open': 'Öffnen',
    'menu.edit': 'Bearbeiten…',
    'menu.duplicate': 'Duplizieren…',
    'menu.moveTo': 'In Gruppe verschieben',
    'menu.noGroup': 'Keine Gruppe',
    'menu.delete': 'Löschen…',
    'menu.rename': 'Umbenennen…',
    'menu.openGroup': 'Gruppe anzeigen',
    'menu.editGroup': 'Gruppe bearbeiten…',
    'menu.deleteGroup': 'Gruppe löschen…',
    'menu.more': 'Weitere Aktionen',
    'confirm.delete': '„{name}“ löschen?',
    'confirm.deleteBtn': 'Löschen',
    'confirm.keep': 'Behalten',
    'confirm.groupProfiles': 'Die Gruppe enthält Hosts. Was soll mit ihnen passieren?',
    'confirm.moveUngrouped': 'Nach „Keine Gruppe“ verschieben',
    'confirm.deleteProfiles': 'Ebenfalls löschen',
    'copy.name': '{name} (Kopie)',
    'folders.renamePrompt': 'Neuer Ordnername',
    'save.label': 'Speichern…',
    'save.asSsh': 'Als SSH-Host speichern…',
    'save.asTelnet': 'Als Telnet-Host speichern…',
    'error.editor': 'Der Profileditor von Tabby ist nicht verfügbar',
    'footer.mouse': 'Rechtsklick = Aktionen · Host auf eine Gruppe ziehen',
}

const ES_EDIT: Dict = {
    'new.host': 'Nuevo host',
    'new.group': 'Nuevo grupo',
    'new.subgroup': 'Nuevo subgrupo…',
    'new.hostHere': 'Nuevo host en este grupo',
    'newKind.ssh': 'Host SSH…',
    'newKind.telnet': 'Host Telnet…',
    'newKind.serial': 'COM / puerto serie…',
    'newKind.local': 'Terminal local…',
    'menu.open': 'Abrir',
    'menu.edit': 'Editar…',
    'menu.duplicate': 'Duplicar…',
    'menu.moveTo': 'Mover al grupo',
    'menu.noGroup': 'Sin grupo',
    'menu.delete': 'Eliminar…',
    'menu.rename': 'Renombrar…',
    'menu.openGroup': 'Mostrar grupo',
    'menu.editGroup': 'Editar grupo…',
    'menu.deleteGroup': 'Eliminar grupo…',
    'menu.more': 'Más acciones',
    'confirm.delete': '¿Eliminar «{name}»?',
    'confirm.deleteBtn': 'Eliminar',
    'confirm.keep': 'Conservar',
    'confirm.groupProfiles': 'El grupo contiene hosts. ¿Qué hacer con ellos?',
    'confirm.moveUngrouped': 'Mover a «Sin grupo»',
    'confirm.deleteProfiles': 'Eliminarlos',
    'copy.name': '{name} (copia)',
    'folders.renamePrompt': 'Nuevo nombre de la carpeta',
    'save.label': 'Guardar…',
    'save.asSsh': 'Guardar como host SSH…',
    'save.asTelnet': 'Guardar como host Telnet…',
    'error.editor': 'El editor de perfiles de Tabby no está disponible',
    'footer.mouse': 'clic derecho = acciones · arrastra un host a un grupo',
}

export type Lang = 'cs' | 'en' | 'de' | 'es'

const DICTS: Record<Lang, Dict> = {
    cs: { ...CS, ...CS_EDIT },
    en: { ...EN, ...EN_EDIT },
    de: { ...DE, ...DE_EDIT },
    es: { ...ES, ...ES_EDIT },
}

/** Options for the language picker in Settings (labels are always in their own language). */
export const LANGUAGE_OPTIONS: { value: Lang, label: string }[] = [
    { value: 'cs', label: 'Čeština' },
    { value: 'en', label: 'English' },
    { value: 'de', label: 'Deutsch' },
    { value: 'es', label: 'Español' },
]

/** Maps a locale such as "de-AT" or "es-MX" to one of the supported languages. */
function langFromLocale (locale: string): Lang {
    const l = locale.toLowerCase().replace('_', '-')
    if (l.startsWith('cs') || l.startsWith('sk')) {
        return 'cs'
    }
    if (l.startsWith('de')) {
        return 'de'
    }
    if (l.startsWith('es')) {
        return 'es'
    }
    return 'en'
}

/**
 * Minimal translation helper. `placesManager.language` picks the language:
 * 'cs' (default), 'en', 'de', 'es', or 'auto' = follow Tabby's language / the OS.
 */
@Injectable()
export class I18nService {
    constructor (@Inject(ConfigService) private config: ConfigService) { }

    get lang (): Lang {
        const preferred = this.config.store?.placesManager?.language ?? 'cs'
        if (preferred in DICTS) {
            return preferred as Lang
        }
        const configured = this.config.store?.language as string | null | undefined
        return langFromLocale(configured ?? navigator.language ?? 'en')
    }

    t (key: string, params?: Record<string, string | number>): string {
        const dict = DICTS[this.lang]
        let text = dict[key] ?? DICTS.en[key] ?? key
        if (params) {
            for (const [name, value] of Object.entries(params)) {
                text = text.split(`{${name}}`).join(String(value))
            }
        }
        return text
    }
}
