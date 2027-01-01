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

export async function choose(form: Locator, prop: string, option: string) {
  await field(form, prop).locator('.el-select').click()
  await form
    .page()
    .locator('.el-select__popper:visible')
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

/** 导入窗口只收一个文件，已有的要先删掉。 */
export async function pickImport(dialog: Locator, file: ReturnType<typeof spreadsheet>) {
  const picked = dialog.locator('.hs-upload__item')
  if (await picked.count()) await picked.getByRole('button', { name: /^删除/ }).click()
  await dialog.locator('input[type=file]').setInputFiles(file)
  await expect(picked).toHaveCount(1)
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
