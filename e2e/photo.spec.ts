import type { Page } from '@playwright/test'
import { sql } from './support/server'
import { expect, expectAccessible, test, type Api } from './support/test'
import { confirm, expectToast, fillDate, reset, search } from './support/ui'

const PATH = '/vending/photo'
const find = (api: Api, code: string) => api.rows(`${PATH}/list?pageSize=50&cabinetCode=${code}`)

const removePhotos = (tag: string) => sql(`delete from vd_photo where cabinet_code like '${tag}%';`)

/**
 * 造 `count` 张待审核的照片：编号 <tag>01 起，满陈率 5%、10%……，置信度 95%、90%……，
 * 前两张拍于 2020-01-02 深夜，其余逐日往前。
 */
function addPhotos(tag: string, count: number) {
  sql(`insert into vd_photo (cabinet_id, cabinet_code, shelf_image, shot_time, product_count, fill_rate, confidence, review_status, create_by, create_time)
with recursive seq (n) as (select 1 union all select n + 1 from seq where n < ${count})
select 0, concat('${tag}', lpad(n, 2, '0')), concat('/profile/demo/shelf-', mod(n, 6) + 1, '.svg'),
  if(n <= 2, '2020-01-02 23:30:00', date_sub('2020-01-02 12:00:00', interval n day)),
  n, n * 5, 100 - n * 5, '0', 'admin', sysdate() from seq;`)
}

const cards = (page: Page) => page.locator('.photo-card')
const codes = (page: Page) => cards(page).locator('strong').allInnerTexts()
const viewer = (page: Page) => page.getByRole('dialog', { name: /^陈列照片/ })

async function showOnly(page: Page, tag: string, total: number) {
  await page.goto(PATH)
  await page.getByLabel('柜机编号', { exact: true }).fill(tag)
  await search(page, PATH)
  await expect(page.locator('.el-pagination__total')).toHaveText(new RegExp(`^共 ${total} 条$`))
  return codes(page)
}

test('search photos by rates and days', async ({ page, tag, cleanup }) => {
  cleanup(() => removePhotos(tag))
  addPhotos(tag, 16)
  await showOnly(page, tag, 16)
  await expect(cards(page)).toHaveCount(12)
  await expect
    .poll(() =>
      cards(page)
        .locator('img')
        .evaluateAll((images: HTMLImageElement[]) => images.some((img) => img.naturalWidth > 0))
    )
    .toBe(true)

  const field = (name: string) => page.getByLabel(name, { exact: true })
  await page.getByRole('button', { name: '展开' }).click()
  await field('满陈率上限').fill('15')
  expect((await search(page, PATH)).total).toBe(3)
  await field('满陈率下限').fill('10')
  expect((await search(page, PATH)).total).toBe(2)
  await field('满陈率下限').fill('')
  await field('满陈率上限').fill('')
  await field('置信度下限').fill('85')
  expect((await search(page, PATH)).total).toBe(3)

  await reset(page, PATH)
  await expect(field('置信度下限')).toHaveValue('')
  await field('柜机编号').fill(tag)
  // 结束日期当天的照片也要包含在内。
  await fillDate(page.locator('form').first(), 'shotTime', '2020-01-02', '2020-01-02')
  expect((await search(page, PATH)).total).toBe(2)
  await expectAccessible(page)

  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: '导出' }).click()
  ])
  expect(download.suggestedFilename()).toMatch(/\.xlsx$/)
})

test('review photos one by one', async ({ page, api, tag, cleanup }) => {
  cleanup(() => removePhotos(tag))
  addPhotos(tag, 5)
  const order = await showOnly(page, tag, 5)
  const drawer = viewer(page)
  const shows = (index: number) =>
    expect(page.getByRole('dialog', { name: `陈列照片：${order[index]}` })).toBeVisible()
  const button = (name: string) => drawer.getByRole('button', { name, exact: true })

  await cards(page).first().getByRole('button').click()
  await shows(0)
  await expect(drawer.getByText('驳回原因')).toHaveCount(0)
  await button('下一张').click()
  await shows(1)
  await button('上一张').click()
  await shows(0)
  await drawer.locator('.photo-viewer__image img').click()
  const zoom = page.locator('.el-image-viewer__wrapper')
  await expect(zoom).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(zoom).toBeHidden()
  await shows(0)

  await button('通过').click()
  await expectToast(page, `${order[0]} 已通过`)
  await shows(1)

  await button('驳回').click()
  const reasons = page.getByRole('dialog', { name: `驳回 ${order[1]}` })
  const reject = reasons.getByRole('button', { name: '驳回' })
  await reject.click()
  await expect(reasons.getByText('驳回原因不能为空')).toBeVisible()
  await reasons.getByText('其他').click()
  await reject.click()
  await expect(reasons.getByText('具体原因不能为空')).toBeVisible()
  await reasons.getByRole('textbox').fill('有人挡住了柜门')
  await reject.click()
  await expect(reasons).toBeHidden()
  await shows(2)
  await button('上一张').click()
  await shows(1)
  await expect(drawer.getByText('有人挡住了柜门')).toBeVisible()
  await button('下一张').click()
  await shows(2)

  const saved = async (index: number) =>
    (await find(api, tag)).find((photo) => photo.cabinetCode === order[index])!
  expect(await saved(0)).toMatchObject({ reviewStatus: '1', rejectReason: null })
  expect(await saved(1)).toMatchObject({ reviewStatus: '2', rejectReason: '有人挡住了柜门' })

  // 别人抢先审核了这一张：提示，然后跳到下一张。
  const { photoId } = await saved(2)
  await api.save('PUT', `${PATH}/review`, { photoIds: [photoId], reviewStatus: '1' })
  await button('通过').click()
  await expectToast(page, '已被审核')
  await shows(3)

  await button('通过').click()
  await shows(4)
  await button('通过').click()
  await expectToast(page, '都审核完了')
  await expect(drawer).toBeHidden()
  await expect(page.getByText('没有符合条件的照片')).toBeVisible()
})

test('review photos in batches', async ({ page, api, tag, cleanup }) => {
  cleanup(() => removePhotos(tag))
  addPhotos(tag, 5)
  const order = await showOnly(page, tag, 5)
  const box = (index: number) => cards(page).nth(index).locator('.photo-card__check')

  await box(0).click()
  await box(1).click()
  await expect(page.getByText('已选 2 张')).toBeVisible()
  await page.getByRole('button', { name: '批量通过' }).click()
  await confirm(page)
  await expectToast(page, '2 张照片 已通过')
  await expect(cards(page)).toHaveCount(3)
  expect(await codes(page)).toEqual(order.slice(2))
  await expect(page.getByText(/^已选/)).toHaveCount(0)

  await page.getByText('全选本页').click()
  await expect(page.getByText('已选 3 张')).toBeVisible()
  await box(0).click()
  await page.getByRole('button', { name: '批量驳回' }).click()
  const reasons = page.getByRole('dialog', { name: '驳回 2 张照片' })
  await reasons.getByText('柜门反光').click()
  await reasons.getByRole('button', { name: '驳回' }).click()
  await expect(cards(page)).toHaveCount(1)
  expect(await codes(page)).toEqual([order[2]])

  const photos = await find(api, tag)
  expect(photos.filter((photo) => photo.reviewStatus === '1')).toHaveLength(2)
  expect(photos.filter((photo) => photo.rejectReason === '柜门反光')).toHaveLength(2)
})
