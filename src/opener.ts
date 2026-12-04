import { Inject, Injectable } from '@angular/core'
import { AppService, BaseTabComponent } from 'tabby-core'
import { PlacesTabComponent } from './components/placesTab.component'

/** Opens the Places tab, or focuses it when it is already open (one per window). */
@Injectable()
export class PlacesOpener {
    constructor (@Inject(AppService) private app: AppService) { }

    find (): PlacesTabComponent | null {
        return (this.app.tabs.find(tab => tab instanceof PlacesTabComponent) as PlacesTabComponent | undefined) ?? null
    }

    open (): BaseTabComponent {
        const existing = this.find()
        if (existing) {
            this.app.selectTab(existing)
            return existing
        }
        return this.app.openNewTabRaw({ type: PlacesTabComponent })
    }
}
