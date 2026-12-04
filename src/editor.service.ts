import { Inject, Injectable } from '@angular/core'
import { NgbModal } from '@ng-bootstrap/ng-bootstrap'
import * as TabbySettings from 'tabby-settings'
import {
    ConfigService,
    NotificationsService,
    PartialProfile,
    PartialProfileGroup,
    PlatformService,
    Profile,
    ProfileGroup,
    ProfileProvider,
    ProfilesService,
    PromptModalComponent,
} from 'tabby-core'
import { PlacesFolder } from './config'
import { I18nService } from './i18n'
import { Kind } from './places.service'

/** Kinds a user can create, in menu order, with the Tabby provider that backs them. */
export const CREATABLE: { kind: Kind, providerId: string }[] = [
    { kind: 'ssh', providerId: 'ssh' },
    { kind: 'telnet', providerId: 'telnet' },
    { kind: 'serial', providerId: 'serial' },
    { kind: 'local', providerId: 'local' },
]

/** Groups that Tabby generates itself and that cannot be edited or hold user profiles. */
export function isUserGroup (groupId: string | null | undefined): groupId is string {
    return !!groupId && groupId !== 'ungrouped' && groupId !== 'built-in' && !groupId.startsWith('__')
}

function clone<T> (value: T): T {
    return JSON.parse(JSON.stringify(value ?? null))
}

/**
 * Creating and editing hosts and groups. Uses Tabby's own edit dialogs from tabby-settings,
 * so everything looks and behaves like in Settings → Profiles & connections.
 */
@Injectable()
export class PlacesEditor {
    constructor (
        @Inject(ProfilesService) private profiles: ProfilesService,
        @Inject(ConfigService) private config: ConfigService,
        @Inject(PlatformService) private platform: PlatformService,
        @Inject(NotificationsService) private notifications: NotificationsService,
        @Inject(NgbModal) private ngbModal: NgbModal,
        @Inject(I18nService) private i18n: I18nService,
    ) { }

    private t (key: string, params?: Record<string, string | number>): string {
        return this.i18n.t(key, params)
    }

    private get settingsModule (): any {
        return TabbySettings as any
    }

    /** Which of the creatable kinds have a provider in this Tabby (a plugin may be disabled). */
    availableCreatable (): { kind: Kind, providerId: string }[] {
        const ids = new Set(this.profiles.getProviders().map(p => p.id))
        return CREATABLE.filter(c => ids.has(c.providerId))
    }

    /* ---------- hosts ---------- */

    /**
     * New host of the given type in the given group. `preset` pre-fills the dialog
     * (e.g. a profile parsed from a typed address).
     */
    async newProfile (providerId: string, groupId: string | null, preset?: PartialProfile<Profile>): Promise<boolean> {
        let base: PartialProfile<Profile> | undefined = preset
        if (!base) {
            const all = await this.profiles.getProfiles({ includeBuiltin: true, clone: true })
            base = all.find(p => p.isTemplate && p.type === providerId) ?? { type: providerId, name: '', options: {} }
        }
        const profile: PartialProfile<Profile> = clone(base)
        delete profile.id
        profile.type = providerId
        profile.isBuiltin = false
        profile.isTemplate = false
        if (!preset) {
            profile.name = ''
        }
        // Tabby's templates carry a generic icon and sort weight – let the type icon and name order apply
        delete profile.icon
        delete profile.weight
        if (isUserGroup(groupId)) {
            profile.group = groupId
        } else {
            delete profile.group
        }
        return this.createFromDialog(profile)
    }

    async duplicateProfile (source: PartialProfile<Profile>): Promise<boolean> {
        const profile: PartialProfile<Profile> = clone(source)
        delete profile.id
        profile.isBuiltin = false
        profile.isTemplate = false
        profile.name = this.t('copy.name', { name: source.name })
        if (!isUserGroup(profile.group)) {
            delete profile.group
        }
        return this.createFromDialog(profile)
    }

    private async createFromDialog (profile: PartialProfile<Profile>): Promise<boolean> {
        const result = await this.showProfileModal(profile)
        if (!result) {
            return false
        }
        if (!result.name) {
            const provider = this.profiles.providerForProfile(result)
            result.name = provider?.getSuggestedName(this.profiles.getConfigProxyForProfile(result)) ?? this.t('new.host')
        }
        await this.profiles.newProfile(result)
        await this.config.save()
        return true
    }

    async editProfile (profile: PartialProfile<Profile>): Promise<boolean> {
        if (profile.isBuiltin) {
            return this.duplicateProfile(profile)
        }
        const stored = this.storedProfile(profile.id)
        const result = await this.showProfileModal(stored ?? profile)
        if (!result) {
            return false
        }
        await this.profiles.writeProfile(result)
        await this.config.save()
        return true
    }

    async deleteProfile (profile: PartialProfile<Profile>): Promise<boolean> {
        if (profile.isBuiltin || !await this.confirm(this.t('confirm.delete', { name: profile.name }))) {
            return false
        }
        await this.profiles.deleteProfile(profile)
        this.removeFavorite(profile.id)
        await this.config.save()
        return true
    }

    /** Moves a host to another group (`null` = no group). */
    async moveProfile (profile: PartialProfile<Profile>, groupId: string | null): Promise<boolean> {
        const stored = this.storedProfile(profile.id)
        if (!stored) {
            return false
        }
        const target = isUserGroup(groupId) ? groupId : undefined
        if ((stored.group || undefined) === target) {
            return false
        }
        if (target) {
            stored.group = target
        } else {
            delete stored.group
        }
        await this.config.save()
        return true
    }

    private storedProfile (id: string | undefined): PartialProfile<Profile> | undefined {
        return id ? (this.config.store.profiles as PartialProfile<Profile>[]).find(p => p.id === id) : undefined
    }

    private async showProfileModal (profile: PartialProfile<Profile>): Promise<PartialProfile<Profile> | null> {
        const provider = this.profiles.providerForProfile(profile)
        const component = this.settingsModule.EditProfileModalComponent
        if (!provider || !component) {
            this.notifications.error(this.t('error.editor'))
            return null
        }
        const modal = this.ngbModal.open(component, { size: 'lg' })
        modal.componentInstance.partialProfile = clone(profile)
        modal.componentInstance.profileProvider = provider
        const result = await modal.result.catch(() => null)
        if (!result) {
            return null
        }
        result.type = provider.id
        return result
    }

    /* ---------- groups ---------- */

    async newGroup (parentId: string | null): Promise<boolean> {
        const group: any = { id: 'new', name: '', icon: 'far fa-folder' }
        if (isUserGroup(parentId)) {
            group.parentGroupId = parentId
        }
        // the dialog itself inserts groups with id "new"
        const result = await this.showGroupModal(group)
        if (!result) {
            return false
        }
        await this.profiles.writeProfileGroup(result)
        await this.config.save()
        return true
    }

    async editGroup (groupId: string): Promise<boolean> {
        const stored = this.storedGroup(groupId)
        if (!stored) {
            return false
        }
        const result = await this.showGroupModal(clone(stored))
        if (!result) {
            return false
        }
        await this.profiles.writeProfileGroup(result)
        await this.config.save()
        return true
    }

    async deleteGroup (groupId: string): Promise<boolean> {
        const stored = this.storedGroup(groupId)
        if (!stored || !await this.confirm(this.t('confirm.delete', { name: stored.name }))) {
            return false
        }
        const all = this.config.store.groups as PartialProfileGroup<ProfileGroup & { parentGroupId?: string }>[]
        const subtree = new Set<string>([groupId])
        let grew = true
        while (grew) {
            grew = false
            for (const g of all) {
                if (g.parentGroupId && subtree.has(g.parentGroupId) && !subtree.has(g.id)) {
                    subtree.add(g.id)
                    grew = true
                }
            }
        }
        const hasProfiles = (this.config.store.profiles as PartialProfile<Profile>[]).some(p => p.group && subtree.has(p.group))

        let deleteProfiles = false
        if (hasProfiles) {
            const answer = await this.platform.showMessageBox({
                type: 'warning',
                message: this.t('confirm.groupProfiles'),
                buttons: [this.t('confirm.moveUngrouped'), this.t('confirm.deleteProfiles')],
                defaultId: 0,
                cancelId: 0,
            })
            deleteProfiles = answer.response === 1
        }

        // delete children first so nothing is left orphaned
        for (const id of [...subtree].reverse()) {
            const group = this.storedGroup(id)
            if (group) {
                await this.profiles.deleteProfileGroup(group, { deleteProfiles })
            }
        }
        await this.config.save()
        return true
    }

    private storedGroup (id: string): PartialProfileGroup<ProfileGroup> | undefined {
        return (this.config.store.groups as PartialProfileGroup<ProfileGroup>[]).find(g => g.id === id)
    }

    private async showGroupModal (group: any): Promise<any | null> {
        const component = this.settingsModule.EditProfileGroupModalComponent
        if (!component) {
            this.notifications.error(this.t('error.editor'))
            return null
        }
        const modal = this.ngbModal.open(component, { size: 'lg' })
        modal.componentInstance.group = group
        modal.componentInstance.providers = this.profiles.getProviders()
        const result: { group: any, provider?: ProfileProvider<Profile> } | null = await modal.result.catch(() => null)
        if (!result?.group) {
            return null
        }
        if (result.provider) {
            // "Edit defaults" for one connection type inside the group dialog
            await this.editGroupDefaults(result.group, result.provider)
            return this.showGroupModal(result.group)
        }
        delete result.group.children
        delete result.group.collapsed
        return result.group
    }

    private async editGroupDefaults (group: any, provider: ProfileProvider<Profile>): Promise<void> {
        const component = this.settingsModule.EditProfileModalComponent
        const modal = this.ngbModal.open(component, { size: 'lg' })
        const model = group.defaults?.[provider.id] ?? {}
        model.type = provider.id
        modal.componentInstance.partialProfile = Object.assign({}, model)
        modal.componentInstance.profileProvider = provider
        modal.componentInstance.defaultsMode = 'group'
        const result = await modal.result.catch(() => null)
        if (result) {
            group.defaults = group.defaults ?? {}
            group.defaults[provider.id] = result
        }
    }

    /* ---------- local folders ---------- */

    async renameFolder (folder: PlacesFolder): Promise<boolean> {
        const modal = this.ngbModal.open(PromptModalComponent)
        modal.componentInstance.prompt = this.t('folders.renamePrompt')
        modal.componentInstance.value = folder.name
        const result = await modal.result.catch(() => null)
        const name = (result?.value ?? '').trim()
        if (!name) {
            return false
        }
        const folders = clone(this.config.store.placesManager.folders ?? []) as PlacesFolder[]
        const stored = folders.find(f => f.id === folder.id)
        if (!stored) {
            return false
        }
        stored.name = name
        this.config.store.placesManager.folders = folders
        await this.config.save()
        return true
    }

    /* ---------- helpers ---------- */

    private async confirm (message: string): Promise<boolean> {
        const answer = await this.platform.showMessageBox({
            type: 'warning',
            message,
            buttons: [this.t('confirm.deleteBtn'), this.t('confirm.keep')],
            defaultId: 1,
            cancelId: 1,
        })
        return answer.response === 0
    }

    private removeFavorite (key: string | undefined): void {
        if (!key) {
            return
        }
        const favorites: string[] = this.config.store.placesManager.favorites ?? []
        if (favorites.includes(key)) {
            this.config.store.placesManager.favorites = favorites.filter(k => k !== key)
        }
    }
}
