import { spreadsheet } from './support/files'
import { expect, expectAccessible, test, type Api } from './support/test'
import {
  choose,
  confirm,
  dialogOf,
  expectToast,
  listAfter,
  pickImport,
  queryForm,
  reset,
  rowOf,
  search
} from './support/ui'

const PATH = '/system/user'
// 后端初始数据里的测试部门、普通员工岗位和普通角色。
const DEPT = 105
const POST = 4
const ROLE = 2
const find = (api: Api, name: string) => api.rows(`${PATH}/list?userName=${name}`)

const removeAll = async (api: Api, name: string) => {
  for (const { userId } of await find(api, name)) await api.call('DELETE', `${PATH}/${userId}`)
}

const addUser = async (api: Api, name: string) => {
  await api.save('POST', PATH, {
    userName: name,
    nickName: '测试用户',
    password: 'Abc12345',
    deptId: DEPT,
    postIds: [POST],
    roleIds: [ROLE],
    status: '0'
  })
  return (await find(api, name))[0].userId as number
}

test('create and edit a user', async ({ page, api, tag, cleanup }) => {
  cleanup(() => removeAll(api, tag))
  await page.goto(PATH)
  await expect(rowOf(page, 'admin')).toBeVisible()
  await page.getByRole('button', { name: '新增', exact: true }).click()
  const create = await dialogOf(page, '新增用户')
  await create.getByLabel('用户账号').fill(tag)
  await create.getByLabel('用户昵称').fill('测试用户')
  await create.getByLabel('用户密码').fill('Abc12345')
  await choose(create, 'deptId', '测试部门')
  await choose(create, 'postIds', '普通员工')
  await page.keyboard.press('Escape')
  await choose(create, 'roleIds', '普通角色')
  await page.keyboard.press('Escape')
  await create.getByRole('button', { name: '提交' }).click()
  await expectToast(page, '新增成功')
  const [{ userId }] = await find(api, tag)
  const saved = { data: { nickName: '测试用户', deptId: DEPT }, postIds: [POST], roleIds: [ROLE] }
  expect(await api.call('GET', `${PATH}/${userId}`)).toMatchObject(saved)

  await queryForm(page).getByLabel('用户账号').fill(tag)
  await search(page, PATH)
  await rowOf(page, tag).getByRole('button', { name: '修改' }).click()
  const edit = await dialogOf(page, '修改用户')
  await expect(edit.getByLabel('用户账号')).toBeDisabled()
  await expect(edit.getByLabel('用户密码')).toHaveCount(0)
  await expectAccessible(page)
  await edit.getByLabel('用户昵称').fill('改过昵称')
  await edit.getByRole('button', { name: '提交' }).click()
  await expectToast(page, '修改用户成功')
  // 后端按提交的内容整体替换岗位和角色，漏带就会被清空。
  saved.data.nickName = '改过昵称'
  expect(await api.call('GET', `${PATH}/${userId}`)).toMatchObject(saved)
})

test('the actions on a user', async ({ page, api, tag, cleanup }) => {
  cleanup(() => removeAll(api, tag))
  const userId = await addUser(api, tag)
  await page.goto(PATH)
  await queryForm(page).getByLabel('用户账号').fill(tag)
  await search(page, PATH)
  const row = rowOf(page, tag)

  await row.locator('.el-switch').click()
  await confirm(page)
  await expectToast(page, '停用成功')
  expect(await find(api, tag)).toMatchObject([{ status: '1' }])

  await row.getByRole('button', { name: '分配角色' }).click()
  const roles = await dialogOf(page, `分配角色：${tag}`)
  await expect(roles.getByRole('checkbox', { name: '普通角色' })).toBeChecked()
  await roles.locator('.el-checkbox', { hasText: '普通角色' }).click()
  await roles.getByRole('button', { name: '提交' }).click()
  await expectToast(page, '角色已保存')
  expect(await api.call('GET', `${PATH}/${userId}`)).toMatchObject({ roleIds: [] })

  await row.getByRole('button', { name: '重置密码' }).click()
  const password = await dialogOf(page, `重置密码：${tag}`)
  await password.getByLabel('新密码').fill('123')
  await password.getByRole('button', { name: '提交' }).click()
  await expect(password.locator('.el-form-item__error')).toBeVisible()
  await password.getByLabel('新密码').fill('Xyz98765')
  await password.getByRole('button', { name: '提交' }).click()
  await expectToast(page, '密码已重置')

  await row.getByRole('button', { name: '删除' }).click()
  await confirm(page)
  await expectToast(page, '删除成功')
  expect(await find(api, tag)).toEqual([])
})

test('filter by department', async ({ page }) => {
  await page.goto(PATH)
  const admin = rowOf(page, 'admin')
  await expect(admin.getByRole('button')).toHaveText(['查看'])
  const filtered = await listAfter(page, PATH, () =>
    page.locator('.dept-tree .el-tree-node__content', { hasText: '测试部门' }).click()
  )
  expect(filtered.query.get('deptId')).toBe(String(DEPT))
  expect(filtered.rows.length).toBeGreaterThan(0)
  for (const { deptId } of filtered.rows) expect(deptId).toBe(DEPT)
  expect((await reset(page, PATH)).query.has('deptId')).toBe(false)
})

test('import and export users', async ({ page, api, tag, cleanup }) => {
  cleanup(() => removeAll(api, tag))
  await addUser(api, tag)
  const line = (name: string) => ({
    登录名称: name,
    用户名称: '导入用户',
    部门编号: DEPT,
    用户性别: '男',
    账号状态: '正常'
  })
  await page.goto(PATH)
  await page.getByRole('button', { name: '导入', exact: true }).click()
  const dialog = await dialogOf(page, '导入用户')
  const [template] = await Promise.all([
    page.waitForEvent('download'),
    dialog.getByRole('button', { name: '下载模板' }).click()
  ])
  expect(template.suggestedFilename()).toMatch(/\.xlsx$/)
  await pickImport(dialog, spreadsheet([line(`${tag}A`), line(tag)]))
  await dialog.getByRole('button', { name: '开始导入' }).click()
  await expectToast(page, tag)
  expect(await find(api, `${tag}A`)).toMatchObject([{ nickName: '导入用户' }])
  await dialog.getByRole('button', { name: '取消' }).click()

  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: '导出', exact: true }).click()
  ])
  expect(download.suggestedFilename()).toMatch(/\.xlsx$/)
})
