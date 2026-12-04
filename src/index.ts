import { Inject, NgModule } from '@angular/core'
import { CommonModule } from '@angular/common'
import { FormsModule } from '@angular/forms'
import TabbyCorePlugin, {
    AppService,
    BOOTSTRAP_DATA,
    BootstrapData,
    ConfigProvider,
    ConfigService,
    HotkeyProvider,
    HotkeysService,
    TabRecoveryService,
    ToolbarButtonProvider,
} from 'tabby-core'
import { SettingsTabProvider } from 'tabby-settings'

import { PlacesTabComponent } from './components/placesTab.component'
import { PlacesSettingsTabComponent } from './components/placesSettingsTab.component'
import { HOTKEY_ID, PlacesConfigProvider } from './config'
import { I18nService } from './i18n'
import { PlacesEditor } from './editor.service'
import { PlacesOpener } from './opener'
import { PlacesService } from './places.service'
import { PlacesHotkeyProvider, PlacesSettingsTabProvider, PlacesToolbarButtonProvider } from './providers'

const sleep = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms))

@NgModule({
    imports: [
        CommonModule,
        FormsModule,
        TabbyCorePlugin,
    ],
    providers: [
        I18nService,
        PlacesService,
        PlacesOpener,
        PlacesEditor,
        { provide: ConfigProvider, useClass: PlacesConfigProvider, multi: true },
        { provide: HotkeyProvider, useClass: PlacesHotkeyProvider, multi: true },
        { provide: ToolbarButtonProvider, useClass: PlacesToolbarButtonProvider, multi: true },
        { provide: SettingsTabProvider, useClass: PlacesSettingsTabProvider, multi: true },
    ],
    declarations: [
        PlacesTabComponent,
        PlacesSettingsTabComponent,
    ],
})
export default class PlacesManagerModule {
    constructor (
        @Inject(AppService) app: AppService,
        @Inject(ConfigService) config: ConfigService,
        @Inject(HotkeysService) hotkeys: HotkeysService,
        @Inject(TabRecoveryService) tabRecovery: TabRecoveryService,
        @Inject(PlacesOpener) opener: PlacesOpener,
        @Inject(BOOTSTRAP_DATA) bootstrapData: BootstrapData,
    ) {
        hotkeys.hotkey$.subscribe(hotkey => {
            if (hotkey === HOTKEY_ID) {
                opener.open()
            }
        })

        // Same moment Tabby uses for its own Welcome tab
        app.ready$.subscribe(() => {
            config.ready$.toPromise().then(async () => {
                if (!bootstrapData.isMainWindow || !config.store.placesManager?.openOnStartup) {
                    return
                }
                const tab = opener.open()

                // Tabs restored from the previous session are added asynchronously and each
                // one steals focus. Wait for the recovery to finish and bring Places back up.
                for (let i = 0; i < 50 && !tabRecovery.enabled; i++) {
                    await sleep(100)
                }
                await sleep(300)
                if (app.tabs.includes(tab) && app.activeTab !== tab) {
                    app.selectTab(tab)
                }
            })
        })
    }
}

export { PlacesTabComponent, PlacesService }
