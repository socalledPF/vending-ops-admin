import { expect, type Locator, type Page } from '@playwright/test'
import type { spreadsheet } from './files'

export const rowOf = (root: Page | Locator, text: string) =>
  root.locator('tbody tr', { hasText: text })

export const field = (form: Locator, prop: string) => form.locator(`[data-prop="${prop}"]`)

/** 列表上方的查询表单；弹窗里也有同名的字段。 */
export const queryForm = (page: Page) => page.locator('.hs-crud-page form').first()

export const expectToast = (page: Page, text: string) =>
  expect(page.locator('.el-message', { hasText: text }).last()).toBeVisible()

/** 打开弹窗的按钮要等详情返回，弹窗以标题为名。 */
export async function dialogOf(page: Page, name: string) {
  const dialog = page.getByRole('dialog', { name, exact: true })
  await expect(dialog).toBeVisible()
  return dialog
}

export const confirm = (page: Page) =>
  page
    .locator('.el-message-box')
    .getByRole('button', { name: /^(确\s*定|确\s*认)$/ })
    .click()

/** 只在这个下拉框自己的选项里找：上一个可能还在收起，选项也可能相同。 */
export async function choose(form: Locator, prop: string, option: string) {
  const select = field(form, prop).locator('.el-select')
  const options = await select.locator('input[role=combobox]').getAttribute('aria-controls')
  await select.click()
  await form
    .page()
    .locator(`[id="${options}"]`)
    .locator('.el-select-dropdown__item, .el-tree-node__content')
    .filter({ hasText: option })
    .first()
    .click()
}

export async function fillDate(form: Locator, prop: string, ...dates: string[]) {
  const inputs = field(form, prop).locator('input')
  for (const [index, date] of dates.entries()) await inputs.nth(index).fill(date)
  await inputs.nth(dates.length - 1).press('Enter')
}

/** 导入窗口只收一个文件，再选一个就替换掉原来的。 */
export async function pickImport(dialog: Locator, file: ReturnType<typeof spreadsheet>) {
  await dialog.locator('input[type=file]').setInputFiles(file)
  await expect(dialog.locator('.hs-upload__item')).toHaveCount(1)
}

/** 执行操作并等到列表重新加载，返回这次请求的参数和结果。 */
export async function listAfter(page: Page, path: string, act: () => Promise<unknown>) {
  const [response] = await Promise.all([
    page.waitForResponse((r) => new URL(r.url()).pathname.endsWith(`${path}/list`)),
    act()
  ])
  return { query: new URL(response.url()).searchParams, ...(await response.json()) }
}

export const search = (page: Page, path: string) =>
  listAfter(page, path, () => page.getByRole('button', { name: '查询', exact: true }).click())

export const reset = (page: Page, path: string) =>
  listAfter(page, path, () => page.getByRole('button', { name: '重置', exact: true }).click())
