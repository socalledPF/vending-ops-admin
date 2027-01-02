import { expect, sessionOf, test } from './support/test'
import { dialogOf } from './support/ui'

// ry 只能看柜机与照片，见后端的 sql/vending.sql。
test.use({ storageState: sessionOf('ry') })

test('a restricted account can only look at cabinets', async ({ page }) => {
  await page.goto('/vending/cabinet')
  const list = page.locator('.hs-crud-page')
  await expect(list.getByRole('button', { name: '查看' }).first()).toBeVisible()
  await expect(list.getByRole('button', { name: '导出' })).toBeVisible()
  await expect(list.getByRole('button', { name: /新增|编辑|删除|导入/ })).toHaveCount(0)

  await list.getByRole('button', { name: '查看' }).first().click()
  await dialogOf(page, '售货柜详情')
})

test('a restricted account can look at photos but not review them', async ({ page }) => {
  await page.goto('/vending/photo')
  await page.locator('.photo-card__open').first().click()
  await expect(page.getByRole('dialog', { name: /陈列照片/ })).toBeVisible()
  await expect(page.getByRole('button', { name: /通过|驳回|导出/ })).toHaveCount(0)
  await expect(page.locator('.photo-card__check')).toHaveCount(0)
})

test('pages without permission are neither listed nor reachable', async ({ page }) => {
  await page.goto('/')
  const menu = page.getByRole('navigation', { name: '主菜单' })
  await expect(menu.getByText('售货柜管理')).toBeAttached()
  await expect(menu.getByText('陈列照片审核')).toBeAttached()
  await expect(menu.getByText(/识别参数|巡检员|系统|日志/)).toHaveCount(0)
  for (const path of ['/vending/recognition', '/system/user', '/monitor/druid']) {
    await page.goto(path)
    await expect(page.getByText('404 · 页面不存在')).toBeVisible()
  }
})
