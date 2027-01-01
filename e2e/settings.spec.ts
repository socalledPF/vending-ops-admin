import { expect, expectAccessible, test } from './support/test'
import {
  choose,
  confirm,
  dialogOf,
  expectToast,
  field,
  queryForm,
  rowOf,
  search
} from './support/ui'

test('manage posts', async ({ page, api, tag, cleanup }) => {
  const PATH = '/system/post'
  const find = () => api.rows(`${PATH}/list?postCode=${tag}`)
  cleanup(async () => {
    for (const { postId } of await find()) await api.call('DELETE', `${PATH}/${postId}`)
  })
  await page.goto(PATH)
  await page.getByRole('button', { name: '新增', exact: true }).click()
  const create = await dialogOf(page, '新增岗位')
  await create.getByLabel('岗位名称').fill(tag)
  await create.getByLabel('岗位编码').fill(tag)
  await create.getByRole('button', { name: '提交' }).click()
  await expectToast(page, '新增成功')
  await queryForm(page).getByLabel('岗位编码').fill(tag)
  await search(page, PATH)
  await rowOf(page, tag).getByRole('button', { name: '编辑' }).click()
  const edit = await dialogOf(page, '编辑岗位')
  await field(edit, 'status').getByText('停用', { exact: true }).click()
  await edit.getByRole('button', { name: '提交' }).click()
  await expectToast(page, '修改成功')
  expect(await find()).toMatchObject([{ postName: tag, postSort: 0, status: '1' }])
  await rowOf(page, tag).getByRole('button', { name: '删除' }).click()
  await confirm(page)
  await expectToast(page, '删除成功')
  expect(await find()).toEqual([])
})

test('manage dictionaries and their items', async ({ page, api, tag, cleanup }) => {
  const TYPE = '/system/dict/type'
  const DATA = '/system/dict/data'
  const type = `demo_${tag.toLowerCase()}`
  const items = () => api.rows(`${DATA}/list?dictType=${type}`)
  cleanup(async () => {
    for (const { dictCode } of await items()) await api.call('DELETE', `${DATA}/${dictCode}`)
    for (const { dictId } of await api.rows(`${TYPE}/list?dictType=${type}`))
      await api.call('DELETE', `${TYPE}/${dictId}`)
  })
  await page.goto('/system/dict')
  await page.getByRole('button', { name: '新增', exact: true }).click()
  const create = await dialogOf(page, '新增字典')
  await create.getByLabel('字典名称').fill(tag)
  await create.getByLabel('字典类型').fill('Demo-1')
  await create.getByRole('button', { name: '提交' }).click()
  await expect(field(create, 'dictType')).toContainText('以小写字母开头')
  await create.getByLabel('字典类型').fill(type)
  await create.getByRole('button', { name: '提交' }).click()
  await expectToast(page, '新增成功')
  await expect(create).toBeHidden()

  await queryForm(page).getByLabel('字典类型').fill(type)
  await search(page, TYPE)
  await rowOf(page, type).getByRole('button', { name: '字典数据' }).click()
  const drawer = await dialogOf(page, `字典数据：${tag}（${type}）`)
  await drawer.getByRole('button', { name: '新增', exact: true }).click()
  const item = await dialogOf(page, '新增字典数据')
  await item.getByLabel('字典标签').fill('补货中')
  await item.getByLabel('字典键值').fill('1')
  await choose(item, 'listClass', '警告')
  await item.getByRole('button', { name: '提交' }).click()
  await expect(item).toBeHidden()
  await expect(drawer.locator('.el-tag--warning')).toHaveText('补货中')
  await expectAccessible(page)
  expect(await items()).toMatchObject([
    { dictType: type, dictLabel: '补货中', listClass: 'warning', isDefault: 'N' }
  ])

  await rowOf(drawer, '补货中').getByRole('button', { name: '删除' }).click()
  await confirm(page)
  await expect(rowOf(drawer, '补货中')).toHaveCount(0)
  expect(await items()).toEqual([])
})

test('manage parameters', async ({ page, api, tag, cleanup }) => {
  const PATH = '/system/config'
  const find = () => api.rows(`${PATH}/list?configKey=${tag}`)
  cleanup(async () => {
    for (const { configId } of await find()) await api.call('DELETE', `${PATH}/${configId}`)
  })
  await page.goto(PATH)
  // 系统内置的参数不能删除。
  await expect(rowOf(page, 'sys.index.skinName').getByRole('button')).toHaveText(['查看', '编辑'])
  await page.getByRole('button', { name: '新增', exact: true }).click()
  const create = await dialogOf(page, '新增参数')
  await create.getByLabel('参数名称').fill(tag)
  await create.getByLabel('参数键名').fill(tag)
  await create.getByLabel('参数键值').fill('演示值')
  await create.getByRole('button', { name: '提交' }).click()
  await expectToast(page, '新增成功')
  expect(await find()).toMatchObject([{ configValue: '演示值', configType: 'N' }])
  // 按键名取参数时，值在 msg 里。
  expect(await api.call('GET', `${PATH}/configKey/${tag}`)).toMatchObject({ msg: '演示值' })
  await queryForm(page).getByLabel('参数键名').fill(tag)
  await search(page, PATH)
  await rowOf(page, tag).getByRole('button', { name: '删除' }).click()
  await confirm(page)
  await expectToast(page, '删除成功')
  expect(await find()).toEqual([])
})

test('write and read a notice', async ({ page, api, tag, cleanup }) => {
  const PATH = '/system/notice'
  const find = () => api.rows(`${PATH}/list?noticeTitle=${tag}`)
  cleanup(async () => {
    for (const { noticeId } of await find()) await api.call('DELETE', `${PATH}/${noticeId}`)
  })
  await page.goto(PATH)
  await page.getByRole('button', { name: '新增', exact: true }).click()
  const create = await dialogOf(page, '新增公告')
  await create.getByLabel('公告标题').fill(tag)
  await choose(create, 'noticeType', '通知')
  const editor = create.getByRole('textbox', { name: '公告内容' })
  await editor.click()
  await page.keyboard.press('ControlOrMeta+b')
  await page.keyboard.type('今晚维护')
  await expectAccessible(page)
  await create.getByRole('button', { name: '提交' }).click()
  await expectToast(page, '新增成功')
  const [notice] = await find()
  expect(notice).toMatchObject({
    noticeType: '1',
    noticeContent: '<p><strong>今晚维护</strong></p>'
  })

  // 内容可能来自别处：脚本和事件属性不能进入页面。
  await api.save('PUT', PATH, {
    ...notice,
    noticeContent:
      '<p onclick="window.hacked=1">正文</p><script>window.hacked=1</script><a href="javascript:window.hacked=1">链接</a>'
  })
  await queryForm(page).getByLabel('公告标题').fill(tag)
  await search(page, PATH)
  await rowOf(page, tag).getByRole('button', { name: '查看' }).click()
  const view = await dialogOf(page, tag)
  await expect(view.locator('.ql-editor')).toContainText('正文')
  await view.getByText('正文').click()
  expect(await view.locator('[onclick], script, a[href^="javascript"]').count()).toBe(0)
  expect(await page.evaluate(() => (window as any).hacked)).toBeUndefined()
})
