import { spreadsheet } from './support/files'
import { expect, expectAccessible, test, type Api } from './support/test'
import {
  choose,
  confirm,
  dialogOf,
  expectToast,
  field,
  fillDate,
  listAfter,
  pickImport,
  queryForm,
  reset,
  rowOf,
  search
} from './support/ui'

const PATH = '/vending/cabinet'
const find = (api: Api, code: string) => api.rows(`${PATH}/list?cabinetCode=${code}`)

const removeAll = async (api: Api, code: string) => {
  for (const { cabinetId } of await find(api, code))
    await api.call('DELETE', `${PATH}/${cabinetId}`)
}

const cabinet = (code: string) => ({
  cabinetCode: code,
  cabinetName: '已有柜机',
  cabinetType: '1',
  areaName: '东区',
  address: '虚构市测试路 1 号',
  slotCount: 30,
  validFrom: '2026-01-01',
  validUntil: '2035-06-30',
  contactName: '赵一',
  contactPhone: '13800009999'
})

/** 北京时间今天之后的第几天。 */
const daysFromNow = (days: number) =>
  new Date(Date.now() + days * 864e5).toLocaleDateString('sv', { timeZone: 'Asia/Shanghai' })

test('create a cabinet', async ({ page, api, tag, cleanup }) => {
  cleanup(() => removeAll(api, tag))
  await page.goto(PATH)
  await page.getByRole('button', { name: '新增', exact: true }).click()
  const dialog = await dialogOf(page, '新增售货柜')
  const submit = dialog.getByRole('button', { name: '提交' })

  await dialog.getByLabel('柜机编号').fill(tag)
  await dialog.getByLabel('柜机名称').fill('测试柜机')
  await choose(dialog, 'areaName', '南区')
  await fillDate(dialog, 'validFrom', '2026-06-01')
  await fillDate(dialog, 'validUntil', '2026-05-01')
  await submit.click()
  await expect(field(dialog, 'validUntil')).toContainText('不能早于合同开始日期')

  const until = daysFromNow(10)
  await fillDate(dialog, 'validUntil', until)
  const request = page.waitForRequest((r) => r.method() === 'POST' && r.url().endsWith(PATH))
  await submit.click()
  expect(Object.keys((await request).postDataJSON())).not.toContain('validUntilRange')
  await expectToast(page, '新增成功')

  await queryForm(page).getByLabel('柜机编号').fill(tag)
  await search(page, PATH)
  await expect(rowOf(page, tag)).toContainText('10 天后到期')
  expect(await find(api, tag)).toMatchObject([
    {
      cabinetName: '测试柜机',
      cabinetType: '1',
      areaName: '南区',
      slotCount: 40,
      validFrom: '2026-06-01',
      validUntil: until,
      status: '0'
    }
  ])
})

test('edit, view and delete a cabinet', async ({ page, api, tag, cleanup }) => {
  cleanup(() => removeAll(api, tag))
  await api.save('POST', PATH, cabinet(tag))
  const [before] = await find(api, tag)
  await page.goto(PATH)
  await queryForm(page).getByLabel('柜机编号').fill(tag)
  await search(page, PATH)
  const row = rowOf(page, tag)

  await row.getByRole('button', { name: '编辑' }).click()
  const dialog = await dialogOf(page, '编辑售货柜')
  await expect(dialog.getByLabel('柜机编号')).toBeDisabled()
  await expectAccessible(page)
  await dialog.getByLabel('联系电话').fill('')
  await dialog.getByLabel('投放地址').fill('虚构市测试路 2 号')
  await dialog.getByRole('button', { name: '提交' }).click()
  await expectToast(page, '修改成功')
  const [after] = await find(api, tag)
  expect(after).toEqual({
    ...before,
    contactPhone: '',
    address: '虚构市测试路 2 号',
    updateBy: after.updateBy,
    updateTime: after.updateTime
  })

  await row.getByRole('button', { name: '查看' }).click()
  const details = await dialogOf(page, '售货柜详情')
  for (const text of ['常温柜', '东区', '2035-06-30']) await expect(details).toContainText(text)
  await page.keyboard.press('Escape')
  await expect(details).toBeHidden()

  await row.getByRole('button', { name: '删除' }).click()
  await confirm(page)
  await expectToast(page, '删除成功')
  expect(await find(api, tag)).toEqual([])
})

test('search by contract date and area', async ({ page }) => {
  await page.goto(PATH)
  const query = queryForm(page)
  await page.getByRole('button', { name: '展开' }).click()
  await fillDate(query, 'validUntilRange', '2026-12-01', '2027-06-30')
  await choose(query, 'areaName', '南区')
  const found = await search(page, PATH)
  expect(found.query.get('params[beginValidUntil]')).toBe('2026-12-01')
  expect(found.rows.length).toBeGreaterThan(0)
  for (const { areaName, validUntil } of found.rows) {
    expect(areaName).toBe('南区')
    expect(validUntil >= '2026-12-01' && validUntil <= '2027-06-30').toBe(true)
  }
  const all = await reset(page, PATH)
  expect([...all.query.keys()].filter((key) => /areaName|params/.test(key))).toEqual([])
  expect(all.total).toBeGreaterThan(found.total)
})

test('import and export cabinets', async ({ page, api, tag, cleanup }) => {
  cleanup(() => removeAll(api, tag))
  await api.save('POST', PATH, cabinet(tag))
  const line = (code: string, name: string) => ({
    柜机编号: code,
    柜机名称: name,
    柜机类型: '冷藏',
    所属片区: '北区',
    货道数: 60,
    场地合同开始日期: '2026-01-01',
    场地合同结束日期: '2027-12-31',
    状态: '正常'
  })
  await page.goto(PATH)
  await page.getByRole('button', { name: '导入', exact: true }).click()
  const dialog = await dialogOf(page, '导入售货柜')

  // 有一行编号重复：新的照样存下，窗口留着，列表刷新。
  await pickImport(dialog, spreadsheet([line(`${tag}A`, '导入柜机'), line(tag, '没有存下')]))
  await listAfter(page, PATH, () => dialog.getByRole('button', { name: '开始导入' }).click())
  await expectToast(page, tag)
  await expect(dialog).toBeVisible()
  expect(await find(api, `${tag}A`)).toMatchObject([{ cabinetType: '2', validUntil: '2027-12-31' }])
  expect((await find(api, tag)).map((row) => row.cabinetName)).toContain('已有柜机')

  await pickImport(dialog, spreadsheet([line(tag, '改名')]))
  await dialog.locator('.el-switch').click()
  await dialog.getByRole('button', { name: '开始导入' }).click()
  await expect(dialog).toBeHidden()
  expect((await find(api, tag)).map((row) => row.cabinetName)).toContain('改名')

  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: '导出', exact: true }).click()
  ])
  expect(download.suggestedFilename()).toBe('售货柜.xlsx')
})
