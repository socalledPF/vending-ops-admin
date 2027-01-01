import type { Locator } from '@playwright/test'
import { expect, expectAccessible, test, type Api } from './support/test'
import { choose, confirm, dialogOf, expectToast, rowOf } from './support/ui'

const PATH = '/system/role'
// 后端初始数据里的测试部门。
const DEPT = 105
const find = (api: Api, key: string) => api.rows(`${PATH}/list?roleKey=${key}`)

const removeAll = async (api: Api, key: string) => {
  for (const { roleId } of await find(api, key)) await api.call('DELETE', `${PATH}/${roleId}`)
}

const menusOf = async (api: Api, roleId: number) =>
  (await api.call('GET', `/system/menu/roleMenuTreeselect/${roleId}`)).checkedKeys as number[]

const addRole = async (api: Api, tag: string, menuIds: number[] = []) => {
  await api.save('POST', PATH, {
    roleName: tag,
    roleKey: tag,
    roleSort: 9,
    status: '0',
    menuCheckStrictly: true,
    deptCheckStrictly: true,
    menuIds,
    deptIds: []
  })
  return (await find(api, tag))[0].roleId as number
}

const check = (tree: Locator, label: string) =>
  tree
    .locator('.el-tree-node__content')
    .filter({ has: tree.page().getByText(label, { exact: true }) })
    .locator('.el-checkbox')
    .click()

// 菜单编号见后端的 sql：运营管理 > 售货柜管理 > 售货柜查询。
const CABINET_MENUS = [2000, 2010, 20100]

test('create and edit a role', async ({ page, api, tag, cleanup }) => {
  cleanup(() => removeAll(api, tag))
  await page.goto(PATH)
  await expect(rowOf(page, '超级管理员').getByRole('button')).toHaveText(['查看'])
  await page.getByRole('button', { name: '新增', exact: true }).click()
  const create = await dialogOf(page, '新增角色')
  await create.getByLabel('角色名称').fill(tag)
  await create.getByLabel('权限字符').fill(tag)
  await create.getByLabel('显示顺序').fill('9')
  await create.getByRole('button', { name: '全部展开' }).click()
  await check(create, '售货柜查询')
  await create.getByRole('button', { name: '提交' }).click()
  await expectToast(page, '新增成功')

  // 只勾了一个按钮，上级菜单也要存下，否则侧边栏里没有入口。
  const [{ roleId }] = await find(api, tag)
  const request = page.waitForRequest((r) => r.method() === 'PUT' && r.url().endsWith(PATH))
  const before = await menusOf(api, roleId)
  await rowOf(page, tag).getByRole('button', { name: '修改' }).click()
  const edit = await dialogOf(page, '修改角色')
  await edit.getByRole('button', { name: '全部展开' }).click()
  await expect(edit.locator('.el-tree .el-checkbox.is-checked').first()).toBeVisible()
  await expectAccessible(page)
  await edit.getByLabel('备注').fill('只改备注')
  await edit.getByRole('button', { name: '提交' }).click()
  const ids: number[] = (await request).postDataJSON().menuIds
  expect(ids.sort((a, b) => a - b)).toEqual(CABINET_MENUS)
  await expectToast(page, '修改角色成功')
  expect(await menusOf(api, roleId)).toEqual(before)
  expect((await api.call('GET', `${PATH}/${roleId}`)).data).toMatchObject({
    remark: '只改备注',
    menuCheckStrictly: true,
    deptCheckStrictly: true
  })
})

test('disable a role and limit its data', async ({ page, api, tag, cleanup }) => {
  cleanup(() => removeAll(api, tag))
  const roleId = await addRole(api, tag, CABINET_MENUS)
  const role = async () => (await api.call('GET', `${PATH}/${roleId}`)).data
  const depts = async () => (await api.call('GET', `${PATH}/deptTree/${roleId}`)).checkedKeys
  await page.goto(PATH)
  const row = rowOf(page, tag)

  await row.locator('.el-switch').click()
  await confirm(page)
  await expectToast(page, '停用成功')
  expect(await role()).toMatchObject({ status: '1', menuCheckStrictly: true })

  const open = async () => {
    await row.getByRole('button', { name: '数据范围' }).click()
    return dialogOf(page, `数据范围：${tag}`)
  }
  let dialog = await open()
  await expect(dialog.locator('.el-tree')).toHaveCount(0)
  await choose(dialog, 'dataScope', '自定义部门')
  await dialog.getByRole('button', { name: '全部展开' }).click()
  await check(dialog, '测试部门')
  await dialog.getByRole('button', { name: '提交' }).click()
  await expectToast(page, '数据范围已保存')
  expect(await role()).toMatchObject({ dataScope: '2' })
  expect(await depts()).toEqual([DEPT])
  await expect(dialog).toBeHidden()

  dialog = await open()
  await choose(dialog, 'dataScope', '仅本人')
  await dialog.getByRole('button', { name: '提交' }).click()
  await expect(dialog).toBeHidden()
  expect(await role()).toMatchObject({ dataScope: '5' })
  expect(await depts()).toEqual([])

  await row.getByRole('button', { name: '删除' }).click()
  await confirm(page)
  await expectToast(page, '删除成功')
  expect(await find(api, tag)).toEqual([])
})

test('assign users to a role', async ({ page, api, tag, cleanup }) => {
  cleanup(() => removeAll(api, tag))
  cleanup(async () => {
    for (const { userId } of await api.rows(`/system/user/list?userName=${tag}`))
      await api.call('DELETE', `/system/user/${userId}`)
  })
  const roleId = await addRole(api, tag)
  await api.save('POST', '/system/user', {
    userName: tag,
    nickName: '待分配',
    password: 'Abc12345',
    status: '0',
    postIds: [],
    roleIds: []
  })
  const members = () => api.rows(`${PATH}/authUser/allocatedList?roleId=${roleId}`)
  await page.goto(PATH)
  await rowOf(page, tag).getByRole('button', { name: '分配用户' }).click()
  const drawer = await dialogOf(page, `分配用户：${tag}`)
  await drawer.getByRole('button', { name: '添加用户' }).click()
  const picker = await dialogOf(page, '添加用户')
  await picker.getByLabel('用户账号').fill(tag)
  await picker.getByRole('button', { name: '查询' }).click()
  await expect(picker.locator('tbody tr')).toHaveCount(1)
  await rowOf(picker, tag).locator('.el-checkbox').click()
  await picker.getByRole('button', { name: '添加', exact: true }).click()
  await expectToast(page, '已添加用户')
  await expect(rowOf(drawer, tag)).toBeVisible()
  expect(await members()).toMatchObject([{ userName: tag }])

  await rowOf(drawer, tag).getByRole('button', { name: '取消授权' }).click()
  await confirm(page)
  await expectToast(page, '已取消授权')
  await expect(rowOf(drawer, tag)).toHaveCount(0)
  expect(await members()).toEqual([])
})
