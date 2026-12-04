import { Inject, Injectable } from '@angular/core'
import { HotkeyDescription, HotkeyProvider, ToolbarButton, ToolbarButtonProvider } from 'tabby-core'
import { SettingsTabProvider } from 'tabby-settings'
import { PlacesSettingsTabComponent } from './components/placesSettingsTab.component'
import { HOTKEY_ID } from './config'
import { I18nService } from './i18n'
import { PlacesOpener } from './opener'

const COMPASS_ICON = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><path fill="currentColor" d="M256 16C123.5 16 16 123.5 16 256s107.5 240 240 240 240-107.5 240-240S388.5 16 256 16zm0 448c-114.7 0-208-93.3-208-208S141.3 48 256 48s208 93.3 208 208-93.3 208-208 208zm94.5-322.6-138.7 63.1a32 32 0 0 0-15.9 15.9l-63.1 138.7c-4.9 10.8 6.2 21.9 17 17l138.7-63.1a32 32 0 0 0 15.9-15.9l63.1-138.7c4.9-10.8-6.2-21.9-17-17zM256 280a24 24 0 1 1 0-48 24 24 0 0 1 0 48z"/></svg>'

/** Toolbar button that opens (or focuses) the Places tab. */
@Injectable()
export class PlacesToolbarButtonProvider extends ToolbarButtonProvider {
    constructor (
        @Inject(PlacesOpener) private opener: PlacesOpener,
        @Inject(I18nService) private i18n: I18nService,
    ) {
        super()
    }

    provide (): ToolbarButton[] {
        return [{
            icon: COMPASS_ICON,
            title: this.i18n.t('toolbar'),
            weight: 5,
            click: () => {
                this.opener.open()
            },
        }]
    }
}

/** Registers the hotkey so it can be rebound in Settings → Hotkeys. */
@Injectable()
export class PlacesHotkeyProvider extends HotkeyProvider {
    constructor (@Inject(I18nService) private i18n: I18nService) {
        super()
    }

    async provide (): Promise<HotkeyDescription[]> {
        return [{ id: HOTKEY_ID, name: this.i18n.t('hotkey') }]
    }
}

/** Settings page of the plugin. */
@Injectable()
export class PlacesSettingsTabProvider extends SettingsTabProvider {
    id = 'places-manager'
    icon = 'compass'
    title = 'Places'

    constructor (@Inject(I18nService) i18n: I18nService) {
        super()
        // This provider is created before the config is loaded, so resolve the title lazily
        // (it also follows a language change made in the settings).
        Object.defineProperty(this, 'title', {
            get: () => i18n.t('settings.title'),
            configurable: true,
            enumerable: true,
        })
    }

    getComponentType (): any {
        return PlacesSettingsTabComponent
    }
}
