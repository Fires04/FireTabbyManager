import { Component, ElementRef, Inject, Injector, NgZone, ViewChild } from '@angular/core'
import { AppService, BaseTabComponent, MenuItemOptions, PartialProfile, PlatformService, Profile } from 'tabby-core'
import { I18nService } from '../i18n'
import { isUserGroup, PlacesEditor } from '../editor.service'
import {
    GroupNode,
    Kind,
    KIND_ICONS,
    KINDS,
    kindOfProfile,
    normalize,
    PlaceItem,
    PlacesService,
    PlacesSnapshot,
} from '../places.service'

type Section = 'favorites' | 'recent' | 'folders' | 'all' | 'group'
type NavSection = Exclude<Section, 'group'>

interface KindTile {
    id: Kind
    label: string
    icon: string
    count: number
}

interface NavEntry {
    id: NavSection
    label: string
    icon: string
    count: number
}

interface GroupRow {
    node: GroupNode
    depth: number
    count: number
    hasChildren: boolean
    collapsed: boolean
}

type ListRow =
    | { type: 'quick', key: string, profile: PartialProfile<Profile>, kind: Kind, label: string, description: string }
    | { type: 'group', key: string, node: GroupNode, count: number }
    | { type: 'item', key: string, item: PlaceItem }

interface UiState {
    section: Section
    groupId: string | null
    kindFilter: Kind | null
    collapsed: string[]
}

const UI_STATE_KEY = 'placesManager.uiState'

function compareItems (a: PlaceItem, b: PlaceItem): number {
    return (a.weight - b.weight) || a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' })
}

/** The "Places" tab: connection-type tiles, search and a folder/group browser. */
@Component({
    selector: 'places-tab',
    template: `
<div class="pm-root" (keydown)="onKeydown($event)">
    <header class="pm-header">
        <div class="pm-title"><i class="fas fa-compass"></i>{{ t('title') }}</div>
        <div class="pm-subtitle">{{ t('subtitle') }}</div>
    </header>

    <section class="pm-kinds">
        <button type="button" class="pm-kind" data-kind="all" [class.active]="kindFilter === null" (click)="setKind(null)">
            <i class="fas fa-th-large pm-kind-icon"></i>
            <span class="pm-kind-label">{{ t('kind.all') }}</span>
            <span class="pm-kind-count">{{ totalCount }}</span>
        </button>
        <button
            type="button"
            class="pm-kind"
            *ngFor="let tile of tiles; trackBy: trackTile"
            [attr.data-kind]="tile.id"
            [class.active]="kindFilter === tile.id"
            [class.dim]="!tile.count"
            (click)="setKind(tile.id)"
        >
            <i class="pm-kind-icon" [ngClass]="tile.icon"></i>
            <span class="pm-kind-label">{{ tile.label }}</span>
            <span class="pm-kind-count">{{ tile.count }}</span>
        </button>
    </section>

    <section class="pm-search">
        <div class="pm-search-box">
            <i class="fas fa-search"></i>
            <input
                #searchInput
                type="text"
                class="form-control"
                [placeholder]="t('search.placeholder')"
                [(ngModel)]="query"
                (ngModelChange)="onQueryChange()"
                spellcheck="false"
                autocomplete="off"
            />
            <button type="button" class="pm-clear" *ngIf="query" [title]="t('search.clear')" (click)="clearQuery()">
                <i class="fas fa-times"></i>
            </button>
        </div>
        <button type="button" class="pm-iconbtn" [title]="t('refresh')" (click)="reload()">
            <i class="fas fa-sync-alt" [class.fa-spin]="loading"></i>
        </button>
    </section>

    <section class="pm-connect">
        <label class="pm-connect-label" for="pm-address"><i class="fas fa-bolt"></i> {{ t('connect.label') }}</label>
        <input
            #addressInput
            id="pm-address"
            type="text"
            class="form-control"
            [placeholder]="t('connect.placeholder')"
            [(ngModel)]="address"
            [title]="t('connect.hint')"
            spellcheck="false"
            autocomplete="off"
        />
        <button type="button" class="btn btn-primary pm-connect-btn" [disabled]="!address.trim()" (click)="connectTo('ssh')">
            <i class="fas fa-server"></i> SSH
        </button>
        <button type="button" class="btn btn-secondary pm-connect-btn" [disabled]="!address.trim()" (click)="connectTo('telnet')">
            <i class="fas fa-network-wired"></i> Telnet
        </button>
        <button type="button" class="btn btn-secondary pm-connect-btn" [disabled]="!address.trim()" [title]="t('save.label')" (click)="openSaveMenu($event)">
            <i class="fas fa-save"></i> {{ t('save.label') }}
        </button>
    </section>

    <section class="pm-body">
        <nav class="pm-nav">
            <button
                type="button"
                class="pm-nav-item"
                *ngFor="let entry of nav; trackBy: trackNav"
                [class.active]="!query && section === entry.id"
                (click)="selectSection(entry.id)"
            >
                <span class="pm-twisty"></span>
                <i class="pm-nav-fa fa-fw" [ngClass]="entry.icon" [attr.data-nav]="entry.id"></i>
                <span class="pm-nav-label">{{ entry.label }}</span>
                <span class="pm-count">{{ entry.count }}</span>
            </button>

            <div class="pm-nav-title">
                <span>{{ t('nav.groups') }}</span>
                <button type="button" class="pm-nav-add" [title]="t('new.group')" (click)="newGroup(null)"><i class="fas fa-plus"></i></button>
            </div>
            <div
                class="pm-nav-item"
                *ngFor="let g of groupRows; trackBy: trackGroupRow"
                [class.active]="!query && section === 'group' && groupId === g.node.id"
                [style.padding-left.px]="8 + g.depth * 14"
                [class.drop-target]="dropTarget === g.node.id"
                [title]="g.node.name"
                (click)="selectGroup(g.node.id)"
                (contextmenu)="openGroupMenu(g.node, $event)"
                (dragover)="onDragOver(g.node.id, $event)"
                (dragleave)="onDragLeave(g.node.id)"
                (drop)="onDrop(g.node.id, $event)"
            >
                <span class="pm-twisty" [title]="t('nav.collapse')" (click)="toggleCollapse(g.node.id, $event)">
                    <i *ngIf="g.hasChildren" class="fas" [class.fa-chevron-down]="!g.collapsed" [class.fa-chevron-right]="g.collapsed"></i>
                </span>
                <profile-icon class="pm-nav-icon" [icon]="g.node.icon || 'fas fa-folder'" [color]="g.node.color || undefined"></profile-icon>
                <span class="pm-nav-label">{{ g.node.name }}</span>
                <span class="pm-count">{{ g.count }}</span>
            </div>
        </nav>

        <div class="pm-list">
            <div class="pm-list-head">
                <div class="pm-crumbs" *ngIf="!query && section === 'group'; else plainTitle">
                    <ng-container *ngFor="let crumb of crumbs; let last = last">
                        <a class="pm-crumb" [class.current]="last" (click)="selectGroup(crumb.id)">{{ crumb.name }}</a>
                        <i *ngIf="!last" class="fas fa-chevron-right pm-crumb-sep"></i>
                    </ng-container>
                </div>
                <ng-template #plainTitle>
                    <div class="pm-list-title">{{ listTitle }}</div>
                </ng-template>
                <span class="pm-count">{{ itemCount }}</span>
                <button type="button" class="pm-chip" *ngIf="kindFilter" [attr.data-kind]="kindFilter" (click)="setKind(null)">
                    <i [ngClass]="kindIcon(kindFilter)"></i> {{ kindLabel(kindFilter) }} <i class="fas fa-times"></i>
                </button>
                <div class="pm-spacer"></div>
                <button type="button" class="btn btn-sm btn-primary" *ngIf="!query && section === 'folders'" (click)="addFolder()">
                    <i class="fas fa-plus"></i> {{ t('folders.add') }}
                </button>
                <ng-container *ngIf="!query && section !== 'folders'">
                    <button type="button" class="btn btn-sm btn-primary pm-head-btn" (click)="openNewHostMenu($event)">
                        <i class="fas fa-plus"></i> {{ t('new.host') }}
                    </button>
                    <button type="button" class="btn btn-sm btn-secondary pm-head-btn" *ngIf="section === 'all' || section === 'group'" (click)="newGroup(currentUserGroupId())">
                        <i class="fas fa-folder-plus"></i> {{ currentUserGroupId() ? t('new.subgroup') : t('new.group') }}
                    </button>
                    <button type="button" class="pm-iconbtn pm-head-more" *ngIf="section === 'group' && groupId" [title]="t('menu.more')" (click)="openGroupMenuById(groupId, $event)">
                        <i class="fas fa-ellipsis-v"></i>
                    </button>
                </ng-container>
            </div>

            <div class="pm-rows" #rowsContainer>
                <div
                    class="pm-row"
                    *ngFor="let row of rows; let i = index; trackBy: trackRow"
                    [attr.data-index]="i"
                    [class.active]="i === activeIndex"
                    [class.pm-row-quick]="row.type === 'quick'"
                    [class.drop-target]="row.type === 'group' && dropTarget === row.node.id"
                    [class.dragging]="row.type === 'item' && dragKey === row.item.key"
                    [attr.draggable]="canDrag(row) ? 'true' : null"
                    (mouseenter)="activeIndex = i"
                    (click)="activate(row)"
                    (contextmenu)="openRowMenu(row, $event)"
                    (dragstart)="onDragStart(row, $event)"
                    (dragend)="onDragEnd()"
                    (dragover)="onRowDragOver(row, $event)"
                    (dragleave)="onRowDragLeave(row)"
                    (drop)="onRowDrop(row, $event)"
                >
                    <ng-container [ngSwitch]="row.type">
                        <ng-container *ngSwitchCase="'quick'">
                            <div class="pm-row-icon"><i class="fas fa-bolt"></i></div>
                            <div class="pm-row-main">
                                <div class="pm-row-name">{{ t('quick.title') }}: <strong>{{ row.label }}</strong></div>
                                <div class="pm-row-desc" *ngIf="row.description">{{ row.description }}</div>
                            </div>
                            <span class="pm-hint">{{ t('quick.hint') }}</span>
                            <span class="pm-badge" [attr.data-kind]="row.kind">{{ kindLabel(row.kind) }}</span>
                        </ng-container>

                        <ng-container *ngSwitchCase="'group'">
                            <div class="pm-row-icon">
                                <profile-icon [icon]="row.node.icon || 'fas fa-folder'" [color]="row.node.color || undefined"></profile-icon>
                            </div>
                            <div class="pm-row-main">
                                <div class="pm-row-name">{{ row.node.name }}</div>
                            </div>
                            <span class="pm-count">{{ row.count }}</span>
                            <button type="button" class="pm-act" [title]="t('menu.more')" (click)="openRowMenu(row, $event)"><i class="fas fa-ellipsis-v"></i></button>
                            <i class="fas fa-chevron-right pm-row-chev"></i>
                        </ng-container>

                        <ng-container *ngSwitchCase="'item'">
                            <div class="pm-row-icon">
                                <profile-icon [icon]="row.item.icon" [color]="row.item.color || undefined"></profile-icon>
                            </div>
                            <div class="pm-row-main">
                                <div class="pm-row-name">{{ row.item.name }}</div>
                                <div class="pm-row-desc" *ngIf="row.item.description && row.item.description !== row.item.name">{{ row.item.description }}</div>
                            </div>
                            <div class="pm-row-group" *ngIf="showGroupColumn && row.item.groupPath" [title]="row.item.groupPath">
                                <i class="far fa-folder"></i> {{ row.item.groupPath }}
                            </div>
                            <span class="pm-badge" [attr.data-kind]="row.item.kind">{{ kindLabel(row.item.kind) }}</span>
                            <button
                                type="button"
                                class="pm-act"
                                *ngIf="row.item.source === 'folder'"
                                [title]="t('folders.remove')"
                                (click)="removeFolder(row.item, $event)"
                            ><i class="fas fa-trash-alt"></i></button>
                            <button
                                type="button"
                                class="pm-act pm-star"
                                [class.on]="row.item.favorite"
                                [title]="row.item.favorite ? t('fav.remove') : t('fav.add')"
                                (click)="toggleFavorite(row.item, $event)"
                            ><i [ngClass]="row.item.favorite ? 'fas fa-star' : 'far fa-star'"></i></button>
                            <button
                                type="button"
                                class="pm-act"
                                [title]="t('menu.more')"
                                (click)="openRowMenu(row, $event)"
                            ><i class="fas fa-ellipsis-v"></i></button>
                        </ng-container>
                    </ng-container>
                </div>

                <div class="pm-empty" *ngIf="!rows.length && !loading">
                    <i class="fas" [ngClass]="query ? 'fa-search' : section === 'favorites' ? 'fa-star' : section === 'folders' ? 'fa-folder-open' : 'fa-inbox'"></i>
                    <div>{{ emptyText }}</div>
                    <button type="button" class="btn btn-sm btn-primary mt-3" *ngIf="!query && section === 'folders'" (click)="addFolder()">
                        <i class="fas fa-plus"></i> {{ t('folders.add') }}
                    </button>
                </div>
            </div>
        </div>
    </section>

    <footer class="pm-footer">{{ t('footer.keys') }} · {{ t('footer.mouse') }}</footer>
</div>
`,
    styles: [`
:host {
    display: flex;
    flex: auto;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
    overflow: hidden;
}

.pm-root {
    display: flex;
    flex-direction: column;
    flex: 1 1 0;
    min-height: 0;
    width: 100%;
    max-width: 1280px;
    margin: 0 auto;
    padding: 22px 28px 10px;
    gap: 14px;
    box-sizing: border-box;
}

.pm-header {
    display: flex;
    align-items: baseline;
    flex-wrap: wrap;
    gap: 6px 16px;
    flex: none;
}

.pm-title {
    font-size: 1.7rem;
    font-weight: 300;
    line-height: 1.2;
}

.pm-title i {
    color: var(--theme-primary, #0275d8);
    margin-right: .55rem;
    font-size: 1.4rem;
}

.pm-subtitle {
    opacity: .55;
    font-size: .9rem;
}

/* ---------- connection type tiles ---------- */

.pm-kinds {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(128px, 1fr));
    gap: 10px;
    flex: none;
}

.pm-kind {
    display: grid;
    grid-template-columns: auto 1fr;
    grid-template-rows: auto auto;
    column-gap: 12px;
    align-items: center;
    padding: 12px 14px;
    text-align: left;
    border-radius: 10px;
    border: 1px solid var(--theme-secondary, rgba(127, 127, 127, .35));
    background: var(--theme-bg-more-2, rgba(255, 255, 255, .03));
    color: var(--theme-fg, inherit);
    cursor: pointer;
    transition: border-color .12s, background-color .12s, transform .12s;
}

.pm-kind:hover {
    border-color: var(--theme-primary, #0275d8);
    transform: translateY(-1px);
}

.pm-kind:focus-visible {
    outline: 2px solid var(--theme-primary, #0275d8);
    outline-offset: 2px;
}

.pm-kind-icon {
    grid-row: 1 / span 2;
    font-size: 1.55rem;
    width: 1.9rem;
    text-align: center;
}

.pm-kind-label {
    font-weight: 600;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.pm-kind-count {
    font-size: .8rem;
    opacity: .6;
}

.pm-kind.dim {
    opacity: .45;
}

.pm-kind.active {
    background: var(--theme-primary, #0275d8);
    border-color: var(--theme-primary, #0275d8);
    color: var(--theme-primary-fg, #fff);
    opacity: 1;
}

.pm-kind.active .pm-kind-icon,
.pm-kind.active .pm-kind-count {
    color: inherit !important;
    opacity: .9;
}

[data-kind="all"] .pm-kind-icon { color: var(--theme-fg-more, inherit); }
[data-kind="local"] .pm-kind-icon, .pm-badge[data-kind="local"], .pm-chip[data-kind="local"] { color: #7aa7ff; }
[data-kind="wsl"] .pm-kind-icon, .pm-badge[data-kind="wsl"], .pm-chip[data-kind="wsl"] { color: #f2a54a; }
[data-kind="ssh"] .pm-kind-icon, .pm-badge[data-kind="ssh"], .pm-chip[data-kind="ssh"] { color: #4fc98a; }
[data-kind="serial"] .pm-kind-icon, .pm-badge[data-kind="serial"], .pm-chip[data-kind="serial"] { color: #e6c35c; }
[data-kind="telnet"] .pm-kind-icon, .pm-badge[data-kind="telnet"], .pm-chip[data-kind="telnet"] { color: #c58af9; }
[data-kind="other"] .pm-kind-icon, .pm-badge[data-kind="other"], .pm-chip[data-kind="other"] { color: #9aa5b1; }

/* ---------- search ---------- */

.pm-search {
    display: flex;
    align-items: center;
    gap: 8px;
    flex: none;
}

.pm-search-box {
    position: relative;
    flex: 1 1 auto;
}

.pm-search-box > .fa-search {
    position: absolute;
    left: 13px;
    top: 50%;
    transform: translateY(-50%);
    opacity: .5;
    pointer-events: none;
}

.pm-search-box input {
    height: 40px;
    padding-left: 38px;
    padding-right: 36px;
    font-size: 1rem;
    border-radius: 8px;
}

.pm-clear {
    position: absolute;
    right: 6px;
    top: 50%;
    transform: translateY(-50%);
    border: none;
    background: transparent;
    color: inherit;
    opacity: .6;
    padding: 4px 8px;
    cursor: pointer;
}

.pm-clear:hover {
    opacity: 1;
}

.pm-iconbtn {
    flex: none;
    width: 40px;
    height: 40px;
    border-radius: 8px;
    border: 1px solid var(--theme-secondary, rgba(127, 127, 127, .35));
    background: transparent;
    color: inherit;
    cursor: pointer;
    opacity: .8;
}

.pm-iconbtn:hover {
    opacity: 1;
    border-color: var(--theme-primary, #0275d8);
}

/* ---------- manual address ---------- */

.pm-connect {
    display: flex;
    align-items: center;
    gap: 8px;
    flex: none;
}

.pm-connect-label {
    flex: none;
    margin: 0;
    font-size: .9rem;
    opacity: .75;
    white-space: nowrap;
}

.pm-connect-label i {
    color: var(--theme-primary, #0275d8);
    margin-right: 4px;
}

.pm-connect input {
    flex: 1 1 auto;
    height: 36px;
    border-radius: 8px;
    font-family: var(--bs-font-monospace, monospace);
}

.pm-connect-btn {
    flex: none;
    height: 36px;
    min-width: 92px;
    border-radius: 8px;
}

.pm-connect-btn i {
    margin-right: 6px;
}

/* ---------- editing ---------- */

.pm-nav-add {
    border: none;
    background: transparent;
    color: inherit;
    width: 22px;
    height: 22px;
    border-radius: 5px;
    font-size: .75rem;
    cursor: pointer;
    opacity: .8;
}

.pm-nav-add:hover {
    opacity: 1;
    background: var(--theme-secondary, rgba(127, 127, 127, .2));
}

.pm-head-btn {
    white-space: nowrap;
}

.pm-head-btn i {
    margin-right: 5px;
}

.pm-head-more {
    width: 30px;
    height: 30px;
}

.drop-target {
    outline: 2px dashed var(--theme-primary, #0275d8);
    outline-offset: -2px;
    background: rgba(2, 117, 216, .15) !important;
}

.pm-row.dragging {
    opacity: .45;
}

.pm-row[draggable="true"] {
    cursor: grab;
}

/* ---------- body ---------- */

.pm-body {
    display: flex;
    gap: 14px;
    flex: 1 1 0;
    min-height: 0;
}

.pm-nav,
.pm-list {
    border-radius: 10px;
    border: 1px solid var(--theme-secondary, rgba(127, 127, 127, .35));
    background: var(--theme-bg-more-2, rgba(255, 255, 255, .03));
}

.pm-nav {
    flex: none;
    width: 250px;
    overflow-y: auto;
    padding: 8px;
}

.pm-nav-item {
    display: flex;
    align-items: center;
    gap: 7px;
    width: 100%;
    min-height: 32px;
    padding: 5px 8px;
    border: none;
    border-radius: 6px;
    background: transparent;
    color: inherit;
    text-align: left;
    cursor: pointer;
    font-size: .95rem;
}

.pm-nav-item:hover {
    background: var(--theme-secondary, rgba(127, 127, 127, .2));
}

.pm-nav-item.active {
    background: var(--theme-primary, #0275d8);
    color: var(--theme-primary-fg, #fff);
}

.pm-nav-label {
    flex: 1 1 auto;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.pm-nav-fa {
    width: 16px;
    flex: none;
    text-align: center;
}

.pm-nav-fa[data-nav="favorites"] { color: #f5c542; }
.pm-nav-item.active .pm-nav-fa { color: inherit; }

.pm-nav-icon {
    width: 16px;
    height: 16px;
    max-width: 16px;
    flex: none;
    justify-content: center;
}

.pm-twisty {
    width: 12px;
    flex: none;
    display: flex;
    justify-content: center;
    font-size: .6rem;
    opacity: .7;
}

.pm-nav-title {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin: 16px 8px 6px;
    font-size: .72rem;
    text-transform: uppercase;
    letter-spacing: .08em;
    opacity: .5;
}

.pm-count {
    flex: none;
    font-size: .72rem;
    line-height: 1.5;
    padding: 0 7px;
    border-radius: 10px;
    background: rgba(127, 127, 127, .18);
    opacity: .8;
}

.pm-list {
    flex: 1 1 0;
    min-width: 0;
    display: flex;
    flex-direction: column;
    overflow: hidden;
}

.pm-list-head {
    display: flex;
    align-items: center;
    gap: 10px;
    min-height: 48px;
    padding: 8px 14px;
    border-bottom: 1px solid var(--theme-secondary, rgba(127, 127, 127, .35));
    flex: none;
}

.pm-list-title {
    font-weight: 600;
    font-size: 1rem;
}

.pm-crumbs {
    display: flex;
    align-items: center;
    gap: 7px;
    min-width: 0;
    overflow: hidden;
    white-space: nowrap;
}

.pm-crumb {
    cursor: pointer;
    opacity: .65;
    text-decoration: none;
    color: inherit;
}

.pm-crumb:hover {
    opacity: 1;
}

.pm-crumb.current {
    opacity: 1;
    font-weight: 600;
}

.pm-crumb-sep {
    font-size: .6rem;
    opacity: .45;
}

.pm-chip {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: .78rem;
    padding: 1px 9px;
    border-radius: 12px;
    border: 1px solid currentColor;
    background: transparent;
    cursor: pointer;
}

.pm-spacer {
    flex: 1 1 auto;
}

.pm-rows {
    flex: 1 1 0;
    overflow-y: auto;
    padding: 6px;
}

.pm-row {
    display: flex;
    align-items: center;
    gap: 12px;
    min-height: 46px;
    padding: 6px 10px;
    border-radius: 7px;
    cursor: pointer;
}

.pm-row.active {
    background: var(--theme-secondary, rgba(127, 127, 127, .2));
}

.pm-row-quick {
    border: 1px dashed var(--theme-primary, #0275d8);
    margin-bottom: 4px;
}

.pm-row-icon {
    width: 26px;
    height: 26px;
    flex: none;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 1.1rem;
}

.pm-row-icon profile-icon {
    width: 20px;
    height: 20px;
    max-width: 20px;
    justify-content: center;
}

.pm-row-quick .pm-row-icon {
    color: var(--theme-primary, #0275d8);
}

.pm-row-main {
    flex: 1 1 auto;
    min-width: 0;
}

.pm-row-name,
.pm-row-desc,
.pm-row-group {
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.pm-row-name {
    font-weight: 500;
}

.pm-row-desc {
    font-size: .8rem;
    opacity: .55;
}

.pm-row-group {
    flex: 0 1 auto;
    max-width: 32%;
    font-size: .8rem;
    opacity: .55;
}

.pm-row-chev {
    font-size: .7rem;
    opacity: .45;
}

.pm-badge {
    flex: none;
    font-size: .7rem;
    padding: 1px 8px;
    border-radius: 10px;
    border: 1px solid currentColor;
    opacity: .8;
    white-space: nowrap;
}

.pm-hint {
    flex: none;
    font-size: .75rem;
    opacity: .5;
}

.pm-act {
    flex: none;
    width: 30px;
    height: 30px;
    border: none;
    border-radius: 6px;
    background: transparent;
    color: inherit;
    cursor: pointer;
    opacity: 0;
}

.pm-row:hover .pm-act,
.pm-row.active .pm-act {
    opacity: .55;
}

.pm-act:hover {
    opacity: 1 !important;
    background: rgba(127, 127, 127, .2);
}

.pm-star.on {
    opacity: 1 !important;
    color: #f5c542;
}

.pm-empty {
    padding: 48px 20px;
    text-align: center;
    opacity: .6;
}

.pm-empty > .fas {
    font-size: 2rem;
    margin-bottom: 12px;
    opacity: .6;
}

.pm-footer {
    flex: none;
    font-size: .75rem;
    opacity: .4;
    text-align: center;
}

@media (max-width: 760px) {
    .pm-nav { width: 180px; }
    .pm-row-group, .pm-hint, .pm-subtitle { display: none; }
}
`],
})
export class PlacesTabComponent extends BaseTabComponent {
    @ViewChild('searchInput') searchInput?: ElementRef<HTMLInputElement>
    @ViewChild('rowsContainer') rowsContainer?: ElementRef<HTMLElement>
    @ViewChild('addressInput') addressInput?: ElementRef<HTMLInputElement>

    query = ''
    address = ''
    kindFilter: Kind | null = null
    section: Section = 'all'
    groupId: string | null = null
    collapsed = new Set<string>()

    loading = true
    snapshot: PlacesSnapshot = { items: [], groups: [], recentKeys: [] }

    tiles: KindTile[] = []
    totalCount = 0
    nav: NavEntry[] = []
    groupRows: GroupRow[] = []
    rows: ListRow[] = []
    crumbs: { id: string, name: string }[] = []
    itemCount = 0
    activeIndex = 0
    listTitle = ''
    emptyText = ''
    showGroupColumn = false

    dragKey: string | null = null
    dropTarget: string | null = null

    private reloadTimer: any = null
    private loadSequence = 0
    private nodeById = new Map<string, GroupNode>()
    private parentById = new Map<string, string | null>()

    constructor (
        @Inject(Injector) injector: Injector,
        @Inject(PlacesService) private places: PlacesService,
        @Inject(I18nService) private i18n: I18nService,
        @Inject(AppService) private app: AppService,
        @Inject(PlacesEditor) private editor: PlacesEditor,
        @Inject(PlatformService) private platform: PlatformService,
        @Inject(NgZone) private zone: NgZone,
    ) {
        super(injector)
        this.setTitle(this.i18n.t('title'))
        this.icon = 'fas fa-compass'
        this.restoreUiState()
    }

    ngOnInit (): void {
        this.reload()
        // config changes arrive from Electron IPC, outside Angular's zone – re-enter it so the view updates
        this.subscribeUntilDestroyed(this.config.changed$, () => this.zone.run(() => this.scheduleReload()))
        this.subscribeUntilDestroyed(this.focused$, () => {
            this.focusSearch()
            this.scheduleReload()
        })
    }

    ngAfterViewInit (): void {
        this.focusSearch()
    }

    ngOnDestroy (): void {
        if (this.reloadTimer) {
            clearTimeout(this.reloadTimer)
        }
        super.ngOnDestroy()
    }

    /* ---------- template helpers ---------- */

    t (key: string, params?: Record<string, string | number>): string {
        return this.i18n.t(key, params)
    }

    kindLabel (kind: Kind): string {
        return this.places.kindLabel(kind)
    }

    kindIcon (kind: Kind): string {
        return KIND_ICONS[kind]
    }

    trackTile (_: number, tile: KindTile): string { return tile.id }
    trackNav (_: number, entry: NavEntry): string { return entry.id }
    trackGroupRow (_: number, row: GroupRow): string { return row.node.id }
    trackRow (_: number, row: ListRow): string { return row.key }

    /* ---------- data ---------- */

    async reload (): Promise<void> {
        const sequence = ++this.loadSequence
        this.loading = true
        try {
            const snapshot = await this.places.load()
            if (sequence !== this.loadSequence) {
                return
            }
            this.snapshot = snapshot
        } catch (error) {
            console.error('[places-manager] failed to load places', error)
        } finally {
            if (sequence === this.loadSequence) {
                this.loading = false
            }
        }
        // the plugin language may have been switched in Settings
        if (this.title !== this.i18n.t('title')) {
            this.setTitle(this.i18n.t('title'))
        }
        this.recompute(true)
    }

    private scheduleReload (): void {
        if (this.reloadTimer) {
            clearTimeout(this.reloadTimer)
        }
        this.reloadTimer = setTimeout(() => {
            this.reloadTimer = null
            this.reload()
        }, 150)
    }

    private recompute (keepActive = false): void {
        const all = this.snapshot.items

        // index the group tree
        this.nodeById.clear()
        this.parentById.clear()
        const indexNodes = (nodes: GroupNode[], parent: string | null): void => {
            for (const node of nodes) {
                this.nodeById.set(node.id, node)
                this.parentById.set(node.id, parent)
                indexNodes(node.children, node.id)
            }
        }
        indexNodes(this.snapshot.groups, null)

        if (this.section === 'group' && (!this.groupId || !this.nodeById.has(this.groupId))) {
            this.section = 'all'
            this.groupId = null
        }

        // tiles (always counted over everything)
        const kindCounts = new Map<Kind, number>()
        for (const item of all) {
            kindCounts.set(item.kind, (kindCounts.get(item.kind) ?? 0) + 1)
        }
        this.totalCount = all.length
        const tileKinds: Kind[] = [...KINDS]
        if (kindCounts.get('other')) {
            tileKinds.push('other')
        }
        this.tiles = tileKinds.map(kind => ({
            id: kind,
            label: this.kindLabel(kind),
            icon: KIND_ICONS[kind],
            count: kindCounts.get(kind) ?? 0,
        }))

        // everything below respects the type filter
        const scoped = this.kindFilter ? all.filter(item => item.kind === this.kindFilter) : all
        const byKey = new Map(scoped.map(item => [item.key, item]))

        const favorites = scoped.filter(item => item.favorite).sort(compareItems)
        const recentSeen = new Set<string>()
        const recent: PlaceItem[] = []
        for (const key of this.snapshot.recentKeys) {
            const item = byKey.get(key)
            if (item && !recentSeen.has(key)) {
                recentSeen.add(key)
                recent.push(item)
            }
        }
        const folders = scoped.filter(item => item.source === 'folder').sort(compareItems)

        this.nav = [
            { id: 'favorites', label: this.t('nav.favorites'), icon: 'fas fa-star', count: favorites.length },
            { id: 'recent', label: this.t('nav.recent'), icon: 'fas fa-history', count: recent.length },
            { id: 'folders', label: this.t('nav.folders'), icon: 'fas fa-folder', count: folders.length },
            { id: 'all', label: this.t('nav.all'), icon: 'fas fa-list', count: scoped.length },
        ]

        // group tree counts (direct + nested)
        const directCounts = new Map<string, number>()
        for (const item of scoped) {
            if (item.source === 'profile') {
                directCounts.set(item.groupId, (directCounts.get(item.groupId) ?? 0) + 1)
            }
        }
        const subtreeCounts = new Map<string, number>()
        const countSubtree = (node: GroupNode): number => {
            let count = directCounts.get(node.id) ?? 0
            for (const child of node.children) {
                count += countSubtree(child)
            }
            subtreeCounts.set(node.id, count)
            return count
        }
        this.snapshot.groups.forEach(countSubtree)

        const isShown = (node: GroupNode): boolean => {
            const count = subtreeCounts.get(node.id) ?? 0
            return count > 0 || (this.kindFilter === null && node.editable)
        }

        const groupRows: GroupRow[] = []
        const walk = (nodes: GroupNode[], depth: number): void => {
            for (const node of nodes) {
                if (!isShown(node)) {
                    continue
                }
                const collapsed = this.collapsed.has(node.id)
                groupRows.push({
                    node,
                    depth,
                    count: subtreeCounts.get(node.id) ?? 0,
                    hasChildren: node.children.some(isShown),
                    collapsed,
                })
                if (!collapsed) {
                    walk(node.children, depth + 1)
                }
            }
        }
        walk(this.snapshot.groups, 0)
        this.groupRows = groupRows

        // list contents
        const rows: ListRow[] = []
        const query = this.query.trim()
        this.crumbs = []

        if (query) {
            const tokens = normalize(query).split(/\s+/).filter(Boolean)
            const scored: { item: PlaceItem, score: number }[] = []
            for (const item of scoped) {
                if (!tokens.every(token => item.haystack.includes(token))) {
                    continue
                }
                const name = normalize(item.name)
                let score = item.favorite ? 1 : 0
                for (const token of tokens) {
                    score += name.startsWith(token) ? 4 : name.includes(token) ? 2 : 0
                }
                scored.push({ item, score })
            }
            scored.sort((a, b) => b.score - a.score || compareItems(a.item, b.item))

            const quick = this.quickConnectRow(query, scored.length)
            if (quick) {
                rows.push(quick)
            }
            for (const { item } of scored) {
                rows.push({ type: 'item', key: item.key, item })
            }
            this.itemCount = scored.length
            this.listTitle = this.t('search.results')
            this.emptyText = this.t('empty.search')
            this.showGroupColumn = true
        } else {
            let items: PlaceItem[] = []
            this.showGroupColumn = true
            switch (this.section) {
                case 'favorites':
                    items = favorites
                    this.listTitle = this.t('nav.favorites')
                    this.emptyText = this.t('empty.favorites')
                    break
                case 'recent':
                    items = recent
                    this.listTitle = this.t('nav.recent')
                    this.emptyText = this.t('empty.recent')
                    break
                case 'folders':
                    items = folders
                    this.showGroupColumn = false
                    this.listTitle = this.t('nav.folders')
                    this.emptyText = this.t('empty.folders')
                    break
                case 'group': {
                    const node = this.nodeById.get(this.groupId!)!
                    this.showGroupColumn = false
                    for (const child of node.children.filter(isShown)) {
                        rows.push({ type: 'group', key: `group:${child.id}`, node: child, count: subtreeCounts.get(child.id) ?? 0 })
                    }
                    items = scoped.filter(item => item.source === 'profile' && item.groupId === node.id).sort(compareItems)
                    this.crumbs = this.groupChain(node.id)
                    this.listTitle = node.name
                    this.emptyText = this.t('empty.default')
                    break
                }
                default:
                    items = [...scoped].sort(compareItems)
                    this.listTitle = this.t('nav.all')
                    this.emptyText = this.t('empty.default')
            }
            for (const item of items) {
                rows.push({ type: 'item', key: item.key, item })
            }
            this.itemCount = items.length
            if (!items.length && this.kindFilter && this.section !== 'folders') {
                this.emptyText = this.t('empty.kind')
            }
        }

        this.rows = rows
        if (!keepActive) {
            this.activeIndex = 0
        }
        this.activeIndex = Math.max(0, Math.min(this.activeIndex, rows.length - 1))
    }

    private quickConnectRow (query: string, matches: number): ListRow | null {
        if (/\s/.test(query)) {
            return null
        }
        const looksLikeAddress = /[@:]/.test(query) || /^\d{1,3}(\.\d{1,3}){3}$/.test(query) || /^[\w-]+(\.[\w-]+)+$/.test(query)
        if (!looksLikeAddress && matches > 0) {
            return null
        }
        const profile = this.places.parseQuickConnect(query)
        if (!profile) {
            return null
        }
        const kind = kindOfProfile(profile)
        if (this.kindFilter && this.kindFilter !== kind) {
            return null
        }
        return {
            type: 'quick',
            key: `quick:${query}`,
            profile,
            kind,
            label: query,
            description: this.places.describe(profile),
        }
    }

    private groupChain (id: string): { id: string, name: string }[] {
        const chain: { id: string, name: string }[] = []
        let current: string | null | undefined = id
        const seen = new Set<string>()
        while (current && !seen.has(current)) {
            seen.add(current)
            const node = this.nodeById.get(current)
            if (!node) {
                break
            }
            chain.unshift({ id: node.id, name: node.name })
            current = this.parentById.get(current)
        }
        return chain
    }

    /* ---------- interaction ---------- */

    setKind (kind: Kind | null): void {
        this.kindFilter = this.kindFilter === kind ? null : kind
        if (this.kindFilter) {
            this.section = 'all'
            this.groupId = null
        }
        this.saveUiState()
        this.recompute()
        this.focusSearch()
    }

    selectSection (section: NavSection): void {
        this.section = section
        this.groupId = null
        this.query = ''
        this.saveUiState()
        this.recompute()
    }

    selectGroup (id: string): void {
        this.section = 'group'
        this.groupId = id
        this.query = ''
        // make sure the selected group is visible in the tree
        let parent = this.parentById.get(id)
        while (parent) {
            this.collapsed.delete(parent)
            parent = this.parentById.get(parent)
        }
        this.saveUiState()
        this.recompute()
    }

    toggleCollapse (id: string, event: MouseEvent): void {
        event.stopPropagation()
        if (this.collapsed.has(id)) {
            this.collapsed.delete(id)
        } else {
            this.collapsed.add(id)
        }
        this.saveUiState()
        this.recompute(true)
    }

    onQueryChange (): void {
        this.recompute()
    }

    clearQuery (): void {
        this.query = ''
        this.recompute()
        this.focusSearch()
    }

    async activate (row: ListRow | undefined): Promise<void> {
        if (!row) {
            return
        }
        if (row.type === 'group') {
            this.selectGroup(row.node.id)
            return
        }
        if (row.type === 'quick') {
            await this.places.launchProfile(row.profile)
        } else {
            await this.places.launch(row.item)
        }
        this.afterLaunch()
    }

    private afterLaunch (): void {
        if (this.query) {
            this.query = ''
            this.recompute()
        }
        if (this.config.store.placesManager?.closeAfterLaunch) {
            this.app.closeTab(this)
        }
    }

    async toggleFavorite (item: PlaceItem, event?: MouseEvent): Promise<void> {
        event?.stopPropagation()
        item.favorite = !item.favorite
        this.recompute(true)
        await this.places.toggleFavorite(item.key)
    }

    async removeFolder (item: PlaceItem, event?: MouseEvent): Promise<void> {
        event?.stopPropagation()
        if (item.folder) {
            await this.places.removeFolder(item.folder.id)
            await this.reload()
        }
    }

    async addFolder (): Promise<void> {
        const folder = await this.places.addFolder()
        if (folder) {
            this.section = 'folders'
            this.groupId = null
            this.query = ''
            this.saveUiState()
            await this.reload()
        }
    }

    async connectTo (type: 'ssh' | 'telnet'): Promise<void> {
        const address = this.address.trim()
        if (!address) {
            this.addressInput?.nativeElement.focus()
            return
        }
        if (await this.places.connectTo(type, address)) {
            this.address = ''
            this.afterLaunch()
        }
    }

    /* ---------- creating & editing ---------- */

    /** The user group currently open in the list, if any (new hosts/subgroups go there). */
    currentUserGroupId (): string | null {
        return this.section === 'group' && this.isEditableGroup(this.groupId) ? this.groupId : null
    }

    /** Groups stored in the config (not the ones Tabby generates, like "Built-in" or the .ssh/config import). */
    private isEditableGroup (id: string | null | undefined): id is string {
        return isUserGroup(id) && !!this.nodeById.get(id)?.editable
    }

    /** Menu callbacks come from a native menu – bring them back into Angular. */
    private run (action: () => Promise<unknown>): void {
        this.zone.run(() => {
            action()
                .catch(error => console.error('[places-manager]', error))
                // Tabby re-reads the saved config right after config.changed$ fires,
                // so refresh once more after the action has fully settled
                .finally(() => setTimeout(() => this.zone.run(() => this.scheduleReload()), 400))
        })
    }

    private popup (menu: MenuItemOptions[], event: MouseEvent): void {
        event.preventDefault()
        event.stopPropagation()
        this.platform.popupContextMenu(menu, event)
    }

    private newHostItems (groupId: string | null): MenuItemOptions[] {
        return this.editor.availableCreatable().map(entry => ({
            label: this.t(`newKind.${entry.kind}`),
            click: () => this.run(() => this.editor.newProfile(entry.providerId, groupId)),
        }))
    }

    openNewHostMenu (event: MouseEvent): void {
        this.popup(this.newHostItems(this.currentUserGroupId()), event)
    }

    newGroup (parentId: string | null): void {
        this.run(() => this.editor.newGroup(parentId))
    }

    openSaveMenu (event: MouseEvent): void {
        const address = this.address.trim()
        if (!address) {
            return
        }
        const save = (providerId: 'ssh' | 'telnet'): void => this.run(async () => {
            const preset = this.places.parseAddress(providerId, address)
            if (preset && await this.editor.newProfile(providerId, this.currentUserGroupId(), preset)) {
                this.address = ''
            }
        })
        this.popup([
            { label: this.t('save.asSsh'), click: () => save('ssh') },
            { label: this.t('save.asTelnet'), click: () => save('telnet') },
        ], event)
    }

    /** User groups as a flat, indented list – used for "Move to group". */
    private userGroupList (): { id: string, label: string }[] {
        const result: { id: string, label: string }[] = []
        const walk = (nodes: GroupNode[], depth: number): void => {
            for (const node of nodes) {
                if (this.isEditableGroup(node.id)) {
                    result.push({ id: node.id, label: `${'    '.repeat(depth)}${node.name}` })
                    walk(node.children, depth + 1)
                }
            }
        }
        walk(this.snapshot.groups, 0)
        return result
    }

    private itemMenu (row: ListRow & { type: 'item' }): MenuItemOptions[] {
        const item = row.item
        const menu: MenuItemOptions[] = [
            { label: this.t('menu.open'), click: () => this.run(() => this.activate(row)) },
        ]
        if (item.source === 'folder' && item.folder) {
            const folder = item.folder
            menu.push(
                { label: this.t('menu.rename'), click: () => this.run(() => this.editor.renameFolder(folder)) },
            )
        } else if (item.profile) {
            const profile = item.profile
            if (!item.builtin) {
                menu.push({ label: this.t('menu.edit'), click: () => this.run(() => this.editor.editProfile(profile)) })
            }
            menu.push({ label: this.t('menu.duplicate'), click: () => this.run(() => this.editor.duplicateProfile(profile)) })
            if (!item.builtin) {
                const current = this.isEditableGroup(profile.group) ? profile.group : null
                menu.push({
                    label: this.t('menu.moveTo'),
                    submenu: [
                        {
                            label: this.t('menu.noGroup'),
                            type: 'checkbox',
                            checked: current === null,
                            click: () => this.run(() => this.editor.moveProfile(profile, null)),
                        },
                        { type: 'separator' },
                        ...this.userGroupList().map(group => ({
                            label: group.label,
                            type: 'checkbox' as const,
                            checked: current === group.id,
                            click: () => this.run(() => this.editor.moveProfile(profile, group.id)),
                        })),
                    ],
                })
            }
        }
        menu.push(
            { type: 'separator' },
            {
                label: item.favorite ? this.t('fav.remove') : this.t('fav.add'),
                click: () => this.run(() => this.toggleFavorite(item)),
            },
        )
        if (item.source === 'folder') {
            menu.push({ type: 'separator' }, { label: this.t('folders.remove'), click: () => this.run(() => this.removeFolder(item)) })
        } else if (item.profile && !item.builtin) {
            const profile = item.profile
            menu.push({ type: 'separator' }, { label: this.t('menu.delete'), click: () => this.run(() => this.editor.deleteProfile(profile)) })
        }
        return menu
    }

    private groupMenu (node: GroupNode): MenuItemOptions[] {
        const menu: MenuItemOptions[] = [
            { label: this.t('menu.openGroup'), click: () => this.zone.run(() => this.selectGroup(node.id)) },
        ]
        if (this.isEditableGroup(node.id) || node.id === 'ungrouped') {
            const target = this.isEditableGroup(node.id) ? node.id : null
            menu.push({ type: 'separator' }, { label: this.t('new.hostHere'), submenu: this.newHostItems(target) })
        }
        if (this.isEditableGroup(node.id)) {
            menu.push(
                { label: this.t('new.subgroup'), click: () => this.newGroup(node.id) },
                { type: 'separator' },
                { label: this.t('menu.editGroup'), click: () => this.run(() => this.editor.editGroup(node.id)) },
                { label: this.t('menu.deleteGroup'), click: () => this.run(() => this.editor.deleteGroup(node.id)) },
            )
        }
        return menu
    }

    openRowMenu (row: ListRow, event: MouseEvent): void {
        if (row.type === 'item') {
            this.popup(this.itemMenu(row), event)
        } else if (row.type === 'group') {
            this.popup(this.groupMenu(row.node), event)
        } else {
            event.preventDefault()
        }
    }

    openGroupMenu (node: GroupNode, event: MouseEvent): void {
        this.popup(this.groupMenu(node), event)
    }

    openGroupMenuById (id: string, event: MouseEvent): void {
        const node = this.nodeById.get(id)
        if (node) {
            this.openGroupMenu(node, event)
        }
    }

    /* ---------- drag & drop: move a host onto a group ---------- */

    canDrag (row: ListRow): boolean {
        return row.type === 'item' && row.item.source === 'profile' && !row.item.builtin
    }

    private canDropOn (groupId: string): boolean {
        return !!this.dragKey && (this.isEditableGroup(groupId) || groupId === 'ungrouped')
    }

    onDragStart (row: ListRow, event: DragEvent): void {
        if (!this.canDrag(row) || row.type !== 'item') {
            event.preventDefault()
            return
        }
        this.dragKey = row.item.key
        event.dataTransfer?.setData('text/plain', row.item.name)
        if (event.dataTransfer) {
            event.dataTransfer.effectAllowed = 'move'
        }
    }

    onDragEnd (): void {
        this.dragKey = null
        this.dropTarget = null
    }

    onDragOver (groupId: string, event: DragEvent): void {
        if (!this.canDropOn(groupId)) {
            return
        }
        event.preventDefault()
        if (event.dataTransfer) {
            event.dataTransfer.dropEffect = 'move'
        }
        this.dropTarget = groupId
    }

    onDragLeave (groupId: string): void {
        if (this.dropTarget === groupId) {
            this.dropTarget = null
        }
    }

    onDrop (groupId: string, event: DragEvent): void {
        event.preventDefault()
        const item = this.snapshot.items.find(i => i.key === this.dragKey)
        const allowed = this.canDropOn(groupId)
        this.onDragEnd()
        if (allowed && item?.profile) {
            const profile = item.profile
            this.run(() => this.editor.moveProfile(profile, this.isEditableGroup(groupId) ? groupId : null))
        }
    }

    onRowDragOver (row: ListRow, event: DragEvent): void {
        if (row.type === 'group') {
            this.onDragOver(row.node.id, event)
        }
    }

    onRowDragLeave (row: ListRow): void {
        if (row.type === 'group') {
            this.onDragLeave(row.node.id)
        }
    }

    onRowDrop (row: ListRow, event: DragEvent): void {
        if (row.type === 'group') {
            this.onDrop(row.node.id, event)
        }
    }

    onKeydown (event: KeyboardEvent): void {
        // the manual address line handles its own keys: Enter = SSH
        if (event.target === this.addressInput?.nativeElement) {
            if (event.key === 'Enter') {
                event.preventDefault()
                this.connectTo('ssh')
            } else if (event.key === 'Escape') {
                this.address = ''
            }
            return
        }
        const inInput = event.target === this.searchInput?.nativeElement
        switch (event.key) {
            case 'ArrowDown':
                this.moveActive(1)
                event.preventDefault()
                return
            case 'ArrowUp':
                this.moveActive(-1)
                event.preventDefault()
                return
            case 'PageDown':
                this.moveActive(10)
                event.preventDefault()
                return
            case 'PageUp':
                this.moveActive(-10)
                event.preventDefault()
                return
            case 'Enter':
                if (inInput || !(event.target instanceof HTMLButtonElement)) {
                    this.activate(this.rows[this.activeIndex])
                    event.preventDefault()
                }
                return
            case 'Escape':
                if (this.query) {
                    this.clearQuery()
                    event.preventDefault()
                }
                return
            case 'Backspace':
                if (inInput && !this.query && this.section === 'group' && this.groupId) {
                    const parent = this.parentById.get(this.groupId)
                    if (parent) {
                        this.selectGroup(parent)
                    } else {
                        this.selectSection('all')
                    }
                    event.preventDefault()
                }
                return
        }
        if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'f') {
            this.focusSearch(true)
            event.preventDefault()
            return
        }
        // start typing anywhere in the tab -> goes into the search box
        if (!inInput && event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
            this.focusSearch()
        }
    }

    private moveActive (delta: number): void {
        if (!this.rows.length) {
            return
        }
        this.activeIndex = Math.max(0, Math.min(this.rows.length - 1, this.activeIndex + delta))
        setTimeout(() => {
            const element = this.rowsContainer?.nativeElement.querySelector(`[data-index="${this.activeIndex}"]`)
            element?.scrollIntoView({ block: 'nearest' })
        })
    }

    focusSearch (select = false): void {
        setTimeout(() => {
            const input = this.searchInput?.nativeElement
            if (!input) {
                return
            }
            input.focus()
            if (select) {
                input.select()
            }
        })
    }

    /* ---------- UI state persistence ---------- */

    private restoreUiState (): void {
        try {
            const state: Partial<UiState> = JSON.parse(window.localStorage.getItem(UI_STATE_KEY) ?? '{}')
            if (state.section) {
                this.section = state.section
            }
            this.groupId = state.groupId ?? null
            this.kindFilter = state.kindFilter ?? null
            this.collapsed = new Set(state.collapsed ?? [])
        } catch {
            // ignore broken state
        }
    }

    private saveUiState (): void {
        const state: UiState = {
            section: this.section,
            groupId: this.groupId,
            kindFilter: this.kindFilter,
            collapsed: [...this.collapsed],
        }
        window.localStorage.setItem(UI_STATE_KEY, JSON.stringify(state))
    }
}
