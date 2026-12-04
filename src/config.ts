import { ConfigProvider } from 'tabby-core'

export const HOTKEY_ID = 'places-manager'

export interface PlacesFolder {
    id: string
    name: string
    path: string
}

/** Default values of everything the plugin keeps in Tabby's config.yaml. */
export class PlacesConfigProvider extends ConfigProvider {
    defaults = {
        placesManager: {
            openOnStartup: true,
            closeAfterLaunch: false,
            showBuiltin: true,
            language: 'cs',
            favorites: [],
            folders: [],
        },
        hotkeys: {
            [HOTKEY_ID]: ['Ctrl-Shift-M'],
        },
    }

    platformDefaults = {}
}
