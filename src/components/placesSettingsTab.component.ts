import { Component, Inject } from '@angular/core'
import { ConfigService } from 'tabby-core'
import { I18nService, LANGUAGE_OPTIONS } from '../i18n'
import { PlacesOpener } from '../opener'

/** Settings → Places manager */
@Component({
    selector: 'places-settings-tab',
    template: `
<h3 class="mb-3">{{ t('settings.title') }}</h3>

<div class="form-line">
    <div class="header">
        <div class="title">{{ t('settings.language') }}</div>
    </div>
    <select class="form-control" [(ngModel)]="config.store.placesManager.language" (ngModelChange)="config.save()">
        <option *ngFor="let option of languages" [value]="option.value">{{ option.label }}</option>
        <option value="auto">{{ t('settings.language.auto') }}</option>
    </select>
</div>

<div class="form-line">
    <div class="header">
        <div class="title">{{ t('settings.openOnStartup') }}</div>
        <div class="description">{{ t('settings.openOnStartup.desc') }}</div>
    </div>
    <toggle [(ngModel)]="config.store.placesManager.openOnStartup" (ngModelChange)="config.save()"></toggle>
</div>

<div class="form-line">
    <div class="header">
        <div class="title">{{ t('settings.closeAfterLaunch') }}</div>
        <div class="description">{{ t('settings.closeAfterLaunch.desc') }}</div>
    </div>
    <toggle [(ngModel)]="config.store.placesManager.closeAfterLaunch" (ngModelChange)="config.save()"></toggle>
</div>

<div class="form-line">
    <div class="header">
        <div class="title">{{ t('settings.showBuiltin') }}</div>
        <div class="description">{{ t('settings.showBuiltin.desc') }}</div>
    </div>
    <toggle [(ngModel)]="config.store.placesManager.showBuiltin" (ngModelChange)="config.save()"></toggle>
</div>

<button type="button" class="btn btn-primary mt-3" (click)="openManager()">
    <i class="fas fa-compass me-2"></i>{{ t('settings.open') }}
</button>
`,
})
export class PlacesSettingsTabComponent {
    languages = LANGUAGE_OPTIONS

    constructor (
        @Inject(ConfigService) public config: ConfigService,
        @Inject(I18nService) private i18n: I18nService,
        @Inject(PlacesOpener) private opener: PlacesOpener,
    ) { }

    t (key: string): string {
        return this.i18n.t(key)
    }

    openManager (): void {
        this.opener.open()
    }
}
