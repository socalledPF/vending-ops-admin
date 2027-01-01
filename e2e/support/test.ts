import { readFileSync } from 'node:fs'
import AxeBuilder from '@axe-core/playwright'
import { expect, test as base, type APIRequestContext, type Page } from '@playwright/test'
import type { Account } from './server'

export { expect }

export const sessionOf = (account: Account) => `e2e/.auth/${account}.json`

/** 直接调接口：准备数据、核对页面保存了什么、清理。 */
export class Api {
  constructor(private request: APIRequestContext) {}

  async call(method: 'GET' | 'POST' | 'PUT' | 'DELETE', path: string, data?: unknown) {
    const response = await this.request.fetch(`/dev-api${path}`, { method, data })
    return response.json()
  }

  async save(method: 'POST' | 'PUT', path: string, data: unknown) {
    expect(await this.call(method, path, data)).toMatchObject({ code: 200 })
  }

  async rows(path: string) {
    return (await this.call('GET', path)).rows as Record<string, any>[]
  }
}

interface Fixtures {
  /** 以 admin 的身份调接口。 */
  api: Api
  /** 每个测试不同的编号，造的数据都以它开头。 */
  tag: string
  /** 登记测试结束后的清理，后登记的先执行；失败的测试也会清理。 */
  cleanup: (run: () => Promise<unknown> | unknown) => void
  /** 页面不能有报错或警告；测试自己造成的先从里面删掉。 */
  problems: string[]
}

export const test = base.extend<Fixtures>({
  storageState: sessionOf('admin'),

  api: async ({ playwright, baseURL }, use) => {
    const { origins } = JSON.parse(readFileSync(sessionOf('admin'), 'utf8'))
    const token = origins[0].localStorage[0].value
    const request = await playwright.request.newContext({
      baseURL,
      extraHTTPHeaders: { Authorization: `Bearer ${token}` }
    })
    await use(new Api(request))
    await request.dispose()
  },

  tag: async ({}, use, info) => {
    await use(`E${info.workerIndex}${Date.now().toString(36).slice(-6).toUpperCase()}`)
  },

  // 依赖 api，保证清理时它还没有关闭。
  cleanup: async ({ api: _api }, use) => {
    const steps: Array<() => Promise<unknown> | unknown> = []
    await use((run) => steps.push(run))
    for (const run of steps.reverse()) await run()
  },

  problems: [
    async ({ page }, use) => {
      const problems: string[] = []
      page.on('pageerror', (error) => problems.push(error.message))
      page.on('console', (message) => {
        if (['error', 'warning'].includes(message.type())) problems.push(message.text())
      })
      await use(problems)
      expect(problems).toEqual([])
    },
    { auto: true }
  ]
})

export async function expectAccessible(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa'])
    // Element Plus 默认主题的主色按钮对比度不足，不是页面的问题。
    .disableRules(['color-contrast'])
    // Element Plus 树里的勾选框没有名称；名称、勾选状态和键盘操作都在外层的 treeitem 上。
    .exclude('.el-tree .el-checkbox')
    .analyze()
  expect(violations.map(({ id, nodes }) => `${id}: ${nodes[0].html}`)).toEqual([])
}
