import { expect, expectAccessible, test } from './support/test'
import { confirm, expectToast, field } from './support/ui'

const PATH = '/vending/recognition'

test('edit the settings of each cabinet type', async ({ page, api, cleanup, problems }) => {
  const before = await api.rows(`${PATH}/list`)
  // 没有新增和删除接口，只能改完再写回去；只有这个测试会改。
  cleanup(async () => {
    for (const row of before) await api.save('PUT', PATH, row)
  })
  await page.goto(PATH)
  const pane = page.locator('.el-tab-pane:visible')
  const input = (name: string) => pane.getByLabel(name, { exact: true })
  const button = (name: string) => pane.getByRole('button', { name, exact: true })
  const tab = (name: string) => page.getByRole('tab', { name })
  const set = async (name: string, value: string) => {
    await input(name).fill(value)
    await input(name).press('Tab')
  }
  await expect(page.getByRole('tab')).toHaveText(['常温柜', '冷藏柜', '冷冻柜'])
  await expect(button('保存')).toBeDisabled()

  await set('亮度下限', '230')
  await expect(tab('常温柜')).toContainText('未保存')
  await button('保存').click()
  await expect(field(pane, 'brightnessMax')).toContainText('必须大于亮度下限')
  await expect(input('亮度上限')).toBeFocused()
  await set('亮度下限', '45')
  await expect(field(pane, 'brightnessMax')).not.toContainText('必须大于亮度下限')
  await set('单张最多识别数', '5000')
  await expect(input('单张最多识别数')).toHaveValue('1000')
  await button('还原').click()
  await expect(input('亮度下限')).toHaveValue(String(before[0].brightnessMin))

  // 每种柜机各存各的，换标签不丢。
  await set('失败重试次数', '4')
  await input('备注').fill('')
  await tab('冷藏柜').click()
  await set('识别超时（秒）', '35')
  await tab('常温柜').click()
  await expect(input('失败重试次数')).toHaveValue('4')

  const leave = () => page.getByRole('link', { name: '售货柜管理' }).click()
  await leave()
  await page.locator('.el-message-box').getByRole('button', { name: '取消' }).click()
  await expect(page).toHaveURL(PATH)
  await expect(input('失败重试次数')).toHaveValue('4')

  await button('保存').click()
  await expectToast(page, '已保存')
  const saved = await api.rows(`${PATH}/list`)
  expect(saved[0]).toEqual({
    ...before[0],
    retryTimes: 4,
    remark: '',
    updateBy: 'admin',
    updateTime: saved[0].updateTime
  })
  expect(saved.slice(1)).toEqual(before.slice(1))
  await expect(tab('常温柜')).not.toContainText('未保存')
  await expect(tab('冷藏柜')).toContainText('未保存')

  await tab('冷藏柜').click()
  await page.route(`**/dev-api${PATH}`, (route) =>
    route.fulfill({ json: { code: 500, msg: '数据库繁忙' } })
  )
  await button('保存').click()
  await expectToast(page, '数据库繁忙')
  await expect(input('识别超时（秒）')).toHaveValue('35')
  await expect(button('保存')).toBeEnabled()
  await page.unroute(`**/dev-api${PATH}`)
  await expectAccessible(page)

  await leave()
  await confirm(page)
  await expect(page).toHaveURL('/vending/cabinet')
  expect(problems).toEqual([])
})

test('the settings are read-only without the edit permission', async ({ page }) => {
  // 演示账号里没有“能看不能改”的，所以改写返回的权限。
  await page.route('**/dev-api/getInfo', async (route) => {
    const response = await route.fetch()
    const permissions = ['vending:recognition:list', 'vending:recognition:query']
    await route.fulfill({
      response,
      json: { ...(await response.json()), roles: ['common'], permissions }
    })
  })
  await page.goto(PATH)
  const pane = page.locator('.el-tab-pane:visible')
  await expect(pane.getByText('亮度下限')).toBeVisible()
  await expect(pane.locator('input, textarea, button')).toHaveCount(0)
})
