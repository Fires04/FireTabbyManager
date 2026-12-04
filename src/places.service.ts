import * as fs from 'fs'
import * as path from 'path'
import { Inject, Injectable } from '@angular/core'
import {
    ConfigService,
    NotificationsService,
    PartialProfile,
    PartialProfileGroup,
    PlatformService,
    Profile,
    ProfileGroup,
    ProfilesService,
    QuickConnectProfileProvider,
} from 'tabby-core'
import { PlacesFolder } from './config'
import { I18nService } from './i18n'

/** Connection types shown as tiles at the top of the manager. */
export type Kind = 'local' | 'wsl' | 'ssh' | 'serial' | 'telnet' | 'other'
export const KINDS: Kind[] = ['local', 'wsl', 'ssh', 'serial', 'telnet']

export const KIND_ICONS: Record<Kind, string> = {
    local: 'fas fa-terminal',
    wsl: 'fab fa-linux',
    ssh: 'fas fa-server',
    serial: 'fas fa-plug',
    telnet: 'fas fa-network-wired',
    other: 'fas fa-cube',
}

export const FOLDERS_GROUP_ID = '__places_folders__'

/** Newer Tabby builds add nesting, icon and color to groups; the published typings do not have them yet. */
type RawGroup = PartialProfileGroup<ProfileGroup> & {
    parentGroupId?: string
    icon?: string
    color?: string
}

export interface PlaceItem {
    /** Stable key, used for favorites: profile id, or `folder:<id>` */
    key: string
    source: 'profile' | 'folder'
    kind: Kind
    name: string
    description: string
    groupId: string
    groupPath: string
    icon: string
    color: string | null
    builtin: boolean
    favorite: boolean
    weight: number
    profile?: PartialProfile<Profile>
    folder?: PlacesFolder
    /** Normalized text used by the search */
    haystack: string
}

export interface GroupNode {
    id: string
    name: string
    icon: string | null
    color: string | null
    editable: boolean
    children: GroupNode[]
}

export interface PlacesSnapshot {
    items: PlaceItem[]
    groups: GroupNode[]
    recentKeys: string[]
}

/** Lowercase and strip diacritics so "pripojeni" finds "připojení". */
export function normalize (text: string): string {
    return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
}

export function kindOfProfile (profile: PartialProfile<Profile>): Kind {
    switch (profile.type) {
        case 'local': {
            const command: string = profile.options?.command ?? ''
            const isWsl = (profile.id ?? '').startsWith('local:wsl') || /(^|[\\/])wsl(\.exe)?$/i.test(command)
            return isWsl ? 'wsl' : 'local'
        }
        case 'ssh':
        case 'serial':
        case 'telnet':
            return profile.type
        default:
            return 'other'
    }
}

function profileKey (profile: PartialProfile<Profile>): string {
    return profile.id ?? `name:${profile.type}:${profile.name}`
}

/**
 * Everything the manager needs from Tabby: reading profiles and groups,
 * launching them, and keeping the plugin's own favorites and folders.
 */
@Injectable()
export class PlacesService {
    constructor (
        @Inject(ProfilesService) private profiles: ProfilesService,
        @Inject(ConfigService) private config: ConfigService,
        @Inject(PlatformService) private platform: PlatformService,
        @Inject(NotificationsService) private notifications: NotificationsService,
        @Inject(I18nService) private i18n: I18nService,
    ) { }

    private get settings (): any {
        return this.config.store.placesManager
    }

    kindLabel (kind: Kind): string {
        return this.i18n.t(`kind.${kind}`)
    }

    async load (): Promise<PlacesSnapshot> {
        const blacklist: string[] = this.config.store.profileBlacklist ?? []
        const favorites = new Set<string>(this.settings.favorites ?? [])
        const showBuiltin = this.settings.showBuiltin !== false

        const rawGroups: RawGroup[] = await this.profiles.getProfileGroups({ includeProfiles: true, includeNonUserGroup: true })
        const groupById = new Map<string, RawGroup>()
        for (const group of rawGroups) {
            groupById.set(group.id, group)
        }

        const pathCache = new Map<string, string>()
        const groupPath = (id: string): string => {
            if (pathCache.has(id)) {
                return pathCache.get(id)!
            }
            const names: string[] = []
            const seen = new Set<string>()
            let current = groupById.get(id)
            while (current && !seen.has(current.id)) {
                seen.add(current.id)
                names.unshift(current.name)
                current = current.parentGroupId ? groupById.get(current.parentGroupId) : undefined
            }
            const result = names.join(' / ')
            pathCache.set(id, result)
            return result
        }

        const items: PlaceItem[] = []
        for (const group of rawGroups) {
            for (const profile of group.profiles ?? []) {
                if (profile.isTemplate) {
                    continue
                }
                if (profile.id && blacklist.includes(profile.id)) {
                    continue
                }
                if (profile.isBuiltin && !showBuiltin) {
                    continue
                }
                items.push(this.itemFromProfile(profile, group.id, groupPath(group.id), favorites))
            }
        }

        for (const folder of (this.settings.folders ?? []) as PlacesFolder[]) {
            items.push(this.itemFromFolder(folder, favorites))
        }

        const groups = this.buildTree(rawGroups)

        const recentKeys = this.profiles.getRecentProfiles().map(profileKey)

        return { items, groups, recentKeys }
    }

    private itemFromProfile (
        profile: PartialProfile<Profile>,
        groupId: string,
        groupPathText: string,
        favorites: Set<string>,
    ): PlaceItem {
        const kind = kindOfProfile(profile)
        let description = ''
        try {
            description = this.profiles.getDescription(profile) ?? ''
        } catch {
            description = ''
        }
        const key = profileKey(profile)
        const host: string = profile.options?.host ?? ''
        let name = profile.name || description || key
        const port: string = profile.options?.port ?? ''
        if (kind === 'serial' && profile.isBuiltin && typeof port === 'string' && port) {
            // Tabby names detected ports "Serial: <driver>", so several ports look identical – lead with the port
            const driver = name.replace(/^Serial:\s*/i, '')
            name = driver && driver !== port ? `${port} – ${driver}` : port
        }
        return {
            key,
            source: 'profile',
            kind,
            name,
            description,
            groupId,
            groupPath: groupPathText,
            icon: profile.icon || KIND_ICONS[kind],
            color: profile.color ?? null,
            builtin: !!profile.isBuiltin,
            favorite: favorites.has(key),
            weight: profile.weight ?? 0,
            profile,
            haystack: normalize([name, description, host, groupPathText, this.kindLabel(kind), profile.type].join(' ')),
        }
    }

    private itemFromFolder (folder: PlacesFolder, favorites: Set<string>): PlaceItem {
        const key = `folder:${folder.id}`
        const groupLabel = this.i18n.t('nav.folders')
        return {
            key,
            source: 'folder',
            kind: 'local',
            name: folder.name,
            description: folder.path,
            groupId: FOLDERS_GROUP_ID,
            groupPath: groupLabel,
            icon: 'fas fa-folder',
            color: null,
            builtin: false,
            favorite: favorites.has(key),
            weight: 0,
            folder,
            haystack: normalize([folder.name, folder.path, groupLabel].join(' ')),
        }
    }

    private buildTree (rawGroups: RawGroup[]): GroupNode[] {
        const nodes = new Map<string, GroupNode & { parentId?: string }>()
        for (const group of rawGroups) {
            nodes.set(group.id, {
                id: group.id,
                name: group.name,
                icon: group.icon ?? null,
                color: group.color ?? null,
                editable: group.editable !== false,
                children: [],
                parentId: group.parentGroupId,
            })
        }

        const roots: GroupNode[] = []
        for (const node of nodes.values()) {
            const parent = node.parentId ? nodes.get(node.parentId) : undefined
            if (parent && parent !== node) {
                parent.children.push(node)
            } else {
                roots.push(node)
            }
        }

        const sortNodes = (list: GroupNode[]): void => {
            // user groups alphabetically first, then built-in groups, "ungrouped" last
            const rank = (n: GroupNode): number => n.id === 'ungrouped' ? 2 : n.editable ? 0 : 1
            list.sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' }))
            for (const n of list) {
                sortNodes(n.children)
            }
        }
        sortNodes(roots)
        return roots
    }

    /** Try every quick-connect capable provider (SSH, Telnet, …) on a free-form query like `user@host:22`. */
    parseQuickConnect (query: string): PartialProfile<Profile> | null {
        for (const provider of this.profiles.getProviders()) {
            if (provider instanceof QuickConnectProfileProvider) {
                try {
                    const profile = provider.quickConnect(query)
                    if (profile) {
                        return profile
                    }
                } catch {
                    // provider could not parse the query – try the next one
                }
            }
        }
        return null
    }

    /** Parses a typed address (`user@host:port`) with one specific provider; shows an error when it can't. */
    parseAddress (providerId: 'ssh' | 'telnet', address: string): PartialProfile<Profile> | null {
        const provider = this.profiles.getProviders().find(p => p.id === providerId)
        if (!(provider instanceof QuickConnectProfileProvider)) {
            this.notifications.error(this.i18n.t('connect.noProvider', { type: providerId.toUpperCase() }))
            return null
        }
        let profile: PartialProfile<Profile> | null = null
        try {
            profile = provider.quickConnect(address.trim())
        } catch {
            profile = null
        }
        if (!profile) {
            this.notifications.error(this.i18n.t('connect.invalid', { address }))
        }
        return profile
    }

    /** Connects to a manually typed address with a specific provider ('ssh' / 'telnet'). */
    async connectTo (providerId: 'ssh' | 'telnet', address: string): Promise<boolean> {
        const profile = this.parseAddress(providerId, address)
        if (!profile) {
            return false
        }
        await this.launchProfile(profile)
        return true
    }

    describe (profile: PartialProfile<Profile>): string {
        try {
            return this.profiles.getDescription(profile) ?? ''
        } catch {
            return ''
        }
    }

    async launch (item: PlaceItem): Promise<void> {
        try {
            if (item.source === 'folder' && item.folder) {
                await this.openFolder(item.folder.path)
            } else if (item.profile) {
                await this.profiles.launchProfile(item.profile)
            }
        } catch (error) {
            console.error('[places-manager] launch failed', error)
            this.notifications.error(this.i18n.t('error.launch', { name: item.name }), String(error))
        }
    }

    async launchProfile (profile: PartialProfile<Profile>): Promise<void> {
        try {
            await this.profiles.launchProfile(profile)
        } catch (error) {
            console.error('[places-manager] launch failed', error)
            this.notifications.error(this.i18n.t('error.launch', { name: profile.name }), String(error))
        }
    }

    /** Opens the default local shell with the given working directory (same logic as Tabby's own "open folder"). */
    async openFolder (directory: string): Promise<void> {
        if (!fs.existsSync(directory)) {
            this.notifications.error(this.i18n.t('folders.missing', { path: directory }))
            return
        }

        const all = await this.profiles.getProfiles()
        let profile = all.find(x => x.id === this.config.store.terminal?.profile && x.type === 'local')
        if (!profile) {
            profile = all.find(x => x.type === 'local' && x.isBuiltin && kindOfProfile(x) === 'local')
        }
        if (!profile) {
            this.notifications.error(this.i18n.t('error.noShell'))
            return
        }

        const fullProfile = this.profiles.getConfigProxyForProfile(profile)
        await this.profiles.openNewTabForProfile({
            ...fullProfile,
            options: {
                ...fullProfile.options,
                cwd: directory,
            },
        })
    }

    isFavorite (key: string): boolean {
        return (this.settings.favorites ?? []).includes(key)
    }

    async toggleFavorite (key: string): Promise<boolean> {
        const current: string[] = [...(this.settings.favorites ?? [])]
        const index = current.indexOf(key)
        if (index >= 0) {
            current.splice(index, 1)
        } else {
            current.push(key)
        }
        this.settings.favorites = current
        await this.config.save()
        return index < 0
    }

    async addFolder (): Promise<PlacesFolder | null> {
        const directory = await this.platform.pickDirectory()
        if (!directory) {
            return null
        }
        const folders: PlacesFolder[] = [...(this.settings.folders ?? [])]
        const existing = folders.find(f => path.resolve(f.path).toLowerCase() === path.resolve(directory).toLowerCase())
        if (existing) {
            this.notifications.notice(this.i18n.t('folders.exists'))
            return existing
        }
        const folder: PlacesFolder = {
            id: typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`,
            name: path.basename(directory) || directory,
            path: directory,
        }
        folders.push(folder)
        this.settings.folders = folders
        await this.config.save()
        return folder
    }

    async removeFolder (id: string): Promise<void> {
        this.settings.folders = ((this.settings.folders ?? []) as PlacesFolder[]).filter(f => f.id !== id)
        this.settings.favorites = ((this.settings.favorites ?? []) as string[]).filter(k => k !== `folder:${id}`)
        await this.config.save()
    }
}
