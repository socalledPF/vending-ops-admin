import { expect, expectAccessible, test, type Api } from './support/test'
import { choose, confirm, dialogOf, expectToast, field, rowOf } from './support/ui'

type Row = Record<string, any>
const list = async (api: Api, path: string, query: string) =>
  (await api.call('GET', `${path}/list?${query}`)).data as Row[]

test('manage menus', async ({ page, api, tag, cleanup }) => {
  const PATH = '/system/menu'
  const find = () => list(api, PATH, `menuName=${tag}`)
  // 先删下级，再删上级。
  cleanup(async () => {
    for (const { menuId } of (await find()).sort((a, b) => b.menuId - a.menuId))
      await api.call('DELETE', `${PATH}/${menuId}`)
  })
  await page.goto(PATH)
  await page.getByRole('button', { name: '新增', exact: true }).click()
  const create = await dialogOf(page, '新增菜单')
  await create.getByLabel('菜单名称').fill(tag)
  await create.getByLabel('路由地址').fill(tag)
  await field(create, 'isFrame').getByText('是', { exact: true }).click()
  await create.getByRole('button', { name: '提交' }).click()
  await expect(field(create, 'path')).toContainText('必须以 http(s):// 开头')
  await field(create, 'isFrame').getByText('否', { exact: true }).click()
  await field(create, 'visible').getByText('隐藏', { exact: true }).click()
  await create.getByRole('button', { name: '提交' }).click()
  await expectToast(page, '新增成功')
  await expect(create).toBeHidden()

  await page.locator('form').first().getByLabel('菜单名称').fill(tag)
  await page.getByRole('button', { name: '查询', exact: true }).click()
  await expect(page.locator('tbody tr')).toHaveCount(1)
  await rowOf(page, tag).getByRole('button', { name: '新增下级' }).click()
  const child = await dialogOf(page, '新增菜单')
  await expect(field(child, 'parentId')).toContainText(tag)
  await field(child, 'menuType').getByText('按钮', { exact: true }).click()
  await expect(field(child, 'path')).toHaveCount(0)
  await child.getByLabel('菜单名称').fill(`${tag}按钮`)
  await child.getByLabel('权限字符').fill('demo:test:list')
  await expectAccessible(page)
  await child.getByRole('button', { name: '提交' }).click()
  await expect(child).toBeHidden()

  const [parent, button] = (await find()).sort((a, b) => a.menuId - b.menuId)
  expect(parent).toMatchObject({ parentId: 0, menuType: 'M', visible: '1', isFrame: '1' })
  expect(button).toMatchObject({ parentId: parent.menuId, menuType: 'F', perms: 'demo:test:list' })

  await page.getByRole('button', { name: '全部展开' }).click()
  await expect(rowOf(page, `${tag}按钮`)).toBeVisible()
  const first = page.locator('tbody tr').first()
  await first.getByRole('button', { name: '删除' }).click()
  await confirm(page)
  await expectToast(page, '存在子菜单')
  await rowOf(page, `${tag}按钮`).getByRole('button', { name: '删除' }).click()
  await confirm(page)
  await expectToast(page, '删除成功')
  expect(await find()).toHaveLength(1)
})

test('manage departments', async ({ page, api, tag, cleanup }) => {
  const PATH = '/system/dept'
  const find = () => list(api, PATH, `deptName=${tag}`)
  cleanup(async () => {
    for (const { deptId } of await find()) await api.call('DELETE', `${PATH}/${deptId}`)
  })
  await page.goto(PATH)
  await rowOf(page, '长沙分公司').getByRole('button', { name: '新增下级' }).click()
  const create = await dialogOf(page, '新增部门')
  await create.getByLabel('部门名称').fill(tag)
  await create.getByLabel('邮箱').fill('不是邮箱')
  await create.getByRole('button', { name: '提交' }).click()
  await expect(field(create, 'email').getByRole('alert')).toBeVisible()
  await create.getByLabel('邮箱').fill('demo@example.com')
  await create.getByRole('button', { name: '提交' }).click()
  await expectToast(page, '新增成功')
  await expect(create).toBeHidden()

  await rowOf(page, tag).getByRole('button', { name: '编辑' }).click()
  const edit = await dialogOf(page, '编辑部门')
  await choose(edit, 'parentId', '深圳总公司')
  await edit.getByLabel('负责人').fill('赵一')
  await edit.getByRole('button', { name: '提交' }).click()
  await expectToast(page, '修改成功')
  expect(await find()).toMatchObject([{ parentId: 101, leader: '赵一', email: 'demo@example.com' }])

  // 顶层部门没有上级可选，提交时仍要带上 0。拦下请求，不改动初始数据。
  let saved: Row | undefined
  await page.route(`**${PATH}`, (route) => {
    if (route.request().method() !== 'PUT') return route.fallback()
    saved = route.request().postDataJSON()
    return route.fulfill({ json: { code: 200, msg: '操作成功' } })
  })
  await expect(edit).toBeHidden()
  await page.locator('tbody tr').first().getByRole('button', { name: '编辑' }).click()
  const root = await dialogOf(page, '编辑部门')
  await expect(field(root, 'parentId')).toHaveCount(0)
  await root.getByRole('button', { name: '提交' }).click()
  await expect(root).toBeHidden()
  expect(saved).toMatchObject({ deptId: 100, parentId: 0 })

  await rowOf(page, tag).getByRole('button', { name: '删除' }).click()
  await confirm(page)
  await expectToast(page, '删除成功')
  expect(await find()).toEqual([])
})
