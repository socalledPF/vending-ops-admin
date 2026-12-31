import type { Component } from 'vue'
import type { RouteRecordRaw } from 'vue-router'

/** A node of RuoYi's `/getRouters`. */
export interface MenuNode {
  path: string
  name?: string
  hidden?: boolean
  /** `Layout`, `ParentView`, `InnerLink` or a page below `src/views`, e.g. `system/user/index`. */
  component?: string | null
  /** Default query of the page, as JSON. */
  query?: string | null
  /** Missing on the wrapper RuoYi puts around a page at the top level. */
  meta?: { title: string; icon?: string | null; link?: string | null } | null
  children?: MenuNode[] | null
}

export interface MenuItem {
  title: string
  /** Where the entry goes; an external address when `external` is set. Groups have no page. */
  path: string
  external?: boolean
  query?: Record<string, string>
  children: MenuItem[]
}

type Loader = () => Promise<unknown>

export interface MenuViews {
  /** The page behind a `component` name; undefined when the project has none yet. */
  page: (component: string) => Loader | undefined
  /** Shown for a menu whose page does not exist in the project. */
  missing: Component
  /** Shows a web address inside the layout. */
  frame: Component
}

const isUrl = (path: string) => /^https?:\/\//.test(path)
const join = (base: string, path: string) =>
  isUrl(path) ? path : `${base}/${path}`.replace(/\/{2,}/g, '/')

function parseQuery(query?: string | null) {
  if (!query) return undefined
  try {
    return JSON.parse(query) as Record<string, string>
  } catch {
    // Typed by hand in RuoYi's menu page; a typo must not break the whole menu.
    return undefined
  }
}

/** One flat list of routes with full paths, to add as children of the layout. */
export function toRoutes(nodes: MenuNode[], views: MenuViews, base = ''): RouteRecordRaw[] {
  return nodes.flatMap((node): RouteRecordRaw[] => {
    const path = join(base, node.path)
    if (node.children?.length) return toRoutes(node.children, views, path)
    // Directories without a page, and links that open in a new tab.
    if (!node.component || ['Layout', 'ParentView'].includes(node.component) || isUrl(path)) {
      return []
    }
    // RuoYi's own route names repeat across directories, and a repeated name replaces a route.
    const route = { path, name: path, meta: { title: node.meta?.title } }
    if (node.component === 'InnerLink') {
      return [{ ...route, component: views.frame, props: { url: node.meta?.link } }]
    }
    const page = views.page(node.component)
    return [
      page
        ? { ...route, component: page }
        : { ...route, component: views.missing, props: { view: node.component } }
    ]
  })
}

/** The visible entries for the sidebar. */
export function toMenu(nodes: MenuNode[], base = ''): MenuItem[] {
  return nodes.flatMap((node): MenuItem[] => {
    if (node.hidden) return []
    const path = join(base, node.path)
    const children = toMenu(node.children ?? [], path)
    if (!node.meta) return children
    const group = !node.component || ['Layout', 'ParentView'].includes(node.component)
    if (group && !children.length && !isUrl(path)) return []
    return [
      {
        title: node.meta.title,
        path,
        ...(isUrl(path) && { external: true }),
        query: parseQuery(node.query),
        children
      }
    ]
  })
}
