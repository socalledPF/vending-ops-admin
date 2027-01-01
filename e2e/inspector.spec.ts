import type { Locator, Page } from '@playwright/test'
import { picture, spreadsheet } from './support/files'
import { expect, expectAccessible, test, type Api } from './support/test'
import {
  choose,
  confirm,
  dialogOf,
  expectToast,
  field,
  fillDate,
  pickImport,
  queryForm,
  rowOf,
  search
} from './support/ui'

const PATH = '/vending/inspector'
const DEMO_PHOTO = '/profile/demo/shelf-1.svg'
const find = (api: Api, code: string) => api.rows(`${PATH}/list?inspectorCode=${code}`)

const removeAll = async (api: Api, code: string) => {
  for (const { inspectorId } of await find(api, code))
    await api.call('DELETE', `${PATH}/${inspectorId}`)
}

const inspector = (code: string) => ({
  inspectorCode: code,
  inspectorName: '测试员甲',
  phone: '13800003333',
  areaName: '东区',
  hireDate: '2026-01-01',
  status: '0',
  photoImage: DEMO_PHOTO
})

const attach = (dialog: Locator, file: ReturnType<typeof picture>) =>
  dialog.locator('input[type=file]').setInputFiles(file)

const uploads = (dialog: Locator) => dialog.locator('.hs-upload__item')
const done = (dialog: Locator) => dialog.locator('.hs-upload__item.is-done')
const isLoaded = (image: Locator) =>
  expect.poll(() => image.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0)

/** 让上传停在半路，直到调用返回的函数。 */
async function holdUploads(page: Page) {
  let release = () => {}
  const gate = new Promise<void>((resolve) => (release = resolve))
  await page.route('**/common/upload', async (route) => {
    await gate
    // 表单关掉后请求已被取消。
    await route.continue().catch(() => {})
  })
  return release
}

async function openList(page: Page, code: string) {
  await page.goto(PATH)
  await queryForm(page).getByLabel('工号').fill(code)
  await search(page, PATH)
}

test('create an inspector with a photo', async ({ page, api, tag, cleanup }) => {
  cleanup(() => removeAll(api, tag))
  await openList(page, tag)
  await page.getByRole('button', { name: '新增', exact: true }).click()
  const dialog = await dialogOf(page, '新增巡检员')
  const submit = dialog.getByRole('button', { name: '提交' })
  await submit.click()
  await expect(dialog.locator('.el-form-item__error')).toHaveCount(5)

  await dialog.getByLabel('工号').fill(tag)
  await dialog.getByLabel('姓名').fill('测试员甲')
  await dialog.getByLabel('手机号码').fill('13800001111')
  await choose(dialog, 'areaName', '南区')
  await fillDate(dialog, 'hireDate', '2026-03-01')

  await attach(dialog, { ...picture('note.txt'), mimeType: 'text/plain' })
  await attach(dialog, picture('large.png', 6 * 1024 * 1024))
  await expect(page.locator('.el-message')).toHaveCount(2)
  await expect(uploads(dialog)).toHaveCount(0)

  const release = await holdUploads(page)
  let saved = 0
  page.on('request', (r) => r.method() === 'POST' && r.url().endsWith(PATH) && saved++)
  await attach(dialog, picture('face.png'))
  await submit.click()
  await expect(field(dialog, 'photoImage')).toContainText('文件还在上传')
  expect(saved).toBe(0)
  release()
  await expect(done(dialog)).toHaveCount(1)
  await expect(field(dialog, 'photoImage')).not.toContainText('文件还在上传')
  await isLoaded(dialog.locator('.hs-upload__thumb'))

  await submit.click()
  await expectToast(page, '新增成功')
  expect(await find(api, tag)).toMatchObject([
    {
      areaName: '南区',
      hireDate: '2026-03-01',
      photoImage: expect.stringMatching(/^\/profile\/upload\/.+\.png$/)
    }
  ])

  const thumbnail = rowOf(page, tag).locator('img')
  await isLoaded(thumbnail)
  await thumbnail.click()
  const zoom = page.locator('.el-image-viewer__img')
  await isLoaded(zoom)
  await page.keyboard.press('Escape')
  await expect(zoom).toBeHidden()

  await rowOf(page, tag).getByRole('button', { name: '查看' }).click()
  await isLoaded((await dialogOf(page, '巡检员详情')).locator('.hs-upload__thumb'))
})

test('replace and remove the photo', async ({ page, api, tag, cleanup }) => {
  cleanup(() => removeAll(api, tag))
  await api.save('POST', PATH, inspector(tag))
  await openList(page, tag)
  const edit = async () => {
    await rowOf(page, tag).getByRole('button', { name: '编辑' }).click()
    return dialogOf(page, '编辑巡检员')
  }
  const save = async (dialog: Locator) => {
    await dialog.getByRole('button', { name: '提交' }).click()
    await expect(dialog).toBeHidden()
  }

  let dialog = await edit()
  await page.route('**/common/upload', (route) =>
    route.fulfill({ json: { code: 500, msg: '上传失败' } })
  )
  await attach(dialog, picture('new.png'))
  // 新照片传成功之前，原来的一直在；失败的没处理就不能提交。
  await expect(dialog.locator('.hs-upload__item.is-error')).toHaveCount(1)
  await expect(done(dialog)).toHaveCount(1)
  await dialog.getByRole('button', { name: '提交' }).click()
  await expect(field(dialog, 'photoImage')).toContainText('有文件上传失败')
  await page.unroute('**/common/upload')
  await dialog.getByRole('button', { name: '重试' }).click()
  await expect(uploads(dialog)).toHaveCount(1)
  await expect(done(dialog)).toHaveCount(1)
  await expectAccessible(page)
  await save(dialog)
  const [replaced] = await find(api, tag)
  expect(replaced.photoImage).toMatch(/^\/profile\/upload\//)

  dialog = await edit()
  await field(dialog, 'photoImage').getByRole('button', { name: /删除/ }).click()
  await save(dialog)
  const [removed] = await find(api, tag)
  expect(removed.photoImage || '').toBe('')
})

test('an abandoned upload does not reach the next form', async ({ page, api, tag, cleanup }) => {
  cleanup(() => removeAll(api, tag))
  await api.save('POST', PATH, inspector(tag))
  await openList(page, tag)
  const release = await holdUploads(page)
  await page.getByRole('button', { name: '新增', exact: true }).click()
  const abandoned = await dialogOf(page, '新增巡检员')
  await attach(abandoned, picture('face.png'))
  await expect(uploads(abandoned)).toHaveCount(1)
  await abandoned.getByRole('button', { name: '取消' }).click()

  await rowOf(page, tag).getByRole('button', { name: '编辑' }).click()
  const dialog = await dialogOf(page, '编辑巡检员')
  await expect(done(dialog)).toHaveCount(1)
  await expect(uploads(dialog)).toHaveCount(1)
  await dialog.getByLabel('姓名').fill('测试员乙')
  await dialog.getByRole('button', { name: '提交' }).click()
  await expectToast(page, '修改成功')
  release()
  expect(await find(api, tag)).toMatchObject([
    { inspectorName: '测试员乙', photoImage: DEMO_PHOTO }
  ])

  await rowOf(page, tag).getByRole('button', { name: '删除' }).click()
  await confirm(page)
  await expectToast(page, '删除成功')
  expect(await find(api, tag)).toEqual([])
})

test('an import reports bad rows and keeps photos', async ({ page, api, tag, cleanup }) => {
  cleanup(() => removeAll(api, tag))
  await api.save('POST', PATH, inspector(tag))
  const line = (code: string, name: string, phone = '13900002222') => ({
    工号: code,
    姓名: name,
    手机号码: phone,
    负责片区: '北区',
    入职日期: '2026-02-01',
    状态: '正常'
  })
  await openList(page, tag)
  await page.getByRole('button', { name: '导入', exact: true }).click()
  const dialog = await dialogOf(page, '导入巡检员')
  await pickImport(
    dialog,
    spreadsheet([line(`${tag}A`, '导入人员'), line(`${tag}B`, '号码错误', '123')])
  )
  await dialog.getByRole('button', { name: '开始导入' }).click()
  await expectToast(page, `${tag}B`)
  await expect(rowOf(page, `${tag}A`)).toBeVisible()
  expect(await find(api, `${tag}B`)).toEqual([])

  await pickImport(dialog, spreadsheet([line(tag, '改名')]))
  await dialog.locator('.el-switch').click()
  await dialog.getByRole('button', { name: '开始导入' }).click()
  await expect(dialog).toBeHidden()
  const updated = (await find(api, tag)).find((row) => row.inspectorCode === tag)
  expect(updated).toMatchObject({ inspectorName: '改名', photoImage: DEMO_PHOTO })
})
