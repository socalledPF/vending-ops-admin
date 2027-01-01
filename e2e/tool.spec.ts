import { sql } from './support/server'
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

test('build a form and generate its schema', async ({ page }) => {
  await page.goto('/tool/build')
  const canvas = page.getByRole('region', { name: '画布' })
  const settings = page.getByRole('region', { name: '字段设置' })
  await page.getByRole('button', { name: '单行文本' }).click()
  await settings.getByLabel('标题').fill('柜机名称')
  await settings.getByLabel('字段名').fill('cabinetName')
  await field(settings, 'required').locator('.el-switch').click()
  await expect(canvas.getByRole('button', { name: /柜机名称/ })).toContainText('cabinetName')

  // 拖进来放在第一个之前；字段名不合法时画布保持原样。
  await page.getByRole('button', { name: '下拉选择' }).dragTo(canvas.locator('li').first())
  await expect(canvas.locator('li').first()).toContainText('下拉选择')
  await settings.getByLabel('字段名').fill('cabinetName')
  await expect(settings).toContainText('已有同名的字段')
  await settings.getByLabel('字段名').fill('area')
  await settings.getByLabel('标题').fill('片区')
  await expect(canvas.locator('li').first()).toContainText('area')
  await expectAccessible(page)
  await canvas.getByRole('button', { name: '下移' }).click()
  await expect(canvas.locator('li').first()).toContainText('cabinetName')

  await page.getByRole('button', { name: '预览' }).click()
  const preview = await dialogOf(page, '预览')
  await preview.getByRole('button', { name: '提交' }).click()
  await expect(field(preview, 'cabinetName').getByRole('alert')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(preview).toBeHidden()

  await page.getByRole('button', { name: '生成代码' }).click()
  const code = await dialogOf(page, '生成代码')
  await expect(code.getByLabel('schema.ts', { exact: true }).locator('code')).toContainText(
    "{ prop: 'cabinetName', label: '柜机名称', rules: [{ required: true }] }"
  )
  await page.keyboard.press('Escape')
  // 刷新后还在。
  await page.reload()
  await expect(canvas.locator('li')).toHaveCount(2)
})

test('import a table, configure it and generate code', async ({ page, api, tag, cleanup }) => {
  const PATH = '/tool/gen'
  const table = `demo_${tag.toLowerCase()}`
  const find = () => api.rows(`${PATH}/list?tableName=${table}`)
  cleanup(() => sql(`drop table if exists ${table};`))
  cleanup(async () => {
    for (const { tableId } of await find()) await api.call('DELETE', `${PATH}/${tableId}`)
  })
  await page.goto(PATH)
  await page.getByRole('button', { name: '创建表' }).click()
  const create = await dialogOf(page, '创建表')
  await create
    .getByLabel('建表语句')
    .fill(
      `create table ${table} (demo_id bigint(20) not null auto_increment comment '编号', demo_name varchar(50) comment '名称', parent_id bigint(20) comment '上级', primary key (demo_id)) comment = '演示表'`
    )
  await create.getByRole('button', { name: '提交' }).click()
  await expectToast(page, '已建表并导入')
  const [{ tableId }] = await find()

  // 从列表里去掉后，可以重新导入。
  await api.call('DELETE', `${PATH}/${tableId}`)
  await page.getByRole('button', { name: '导入表' }).click()
  const importer = await dialogOf(page, '导入表')
  await importer.getByLabel('表名称').fill(table)
  await importer.getByRole('button', { name: '查询' }).click()
  await expect(importer.locator('tbody tr')).toHaveCount(1)
  await rowOf(importer, table).locator('.el-checkbox').click()
  await importer.getByRole('button', { name: '导入', exact: true }).click()
  await expectToast(page, '导入成功')
  await expect(importer).toBeHidden()

  await queryForm(page).getByLabel('表名称').fill(table)
  await search(page, PATH)
  const row = rowOf(page, table)
  await row.getByRole('button', { name: '配置' }).click()
  const drawer = await dialogOf(page, `生成配置：${table}`)
  await expect(drawer.getByLabel('demo_name Java 属性')).toHaveValue('demoName')
  await drawer.getByLabel('demo_name 描述').fill('演示名称')
  await rowOf(drawer, 'demo_name').locator('.el-checkbox').last().click()
  await expectAccessible(page)
  await drawer.getByRole('tab', { name: '生成信息' }).click()
  await drawer.getByLabel('业务名').fill('demo')
  await drawer.getByLabel('功能名').fill('演示功能')
  await choose(drawer, 'tplCategory', '树表')
  // 出错的字段在另一个页签里时，要切过去。
  await drawer.getByRole('tab', { name: '基本信息' }).click()
  await drawer.getByRole('button', { name: '提交' }).click()
  await expect(field(drawer, 'treeCode').getByRole('alert')).toBeVisible()
  await choose(drawer, 'treeCode', 'demo_id')
  await choose(drawer, 'treeParentCode', 'parent_id')
  await choose(drawer, 'treeName', 'demo_name')
  await drawer.getByRole('button', { name: '提交' }).click()
  await expectToast(page, '修改成功')
  await expect(drawer).toBeHidden()

  const [{ tableId: saved }] = await find()
  const { info, rows } = (await api.call('GET', `${PATH}/${saved}`)).data
  expect(info).toMatchObject({
    tplCategory: 'tree',
    functionName: '演示功能',
    treeName: 'demo_name'
  })
  expect(rows.find((column: any) => column.columnName === 'demo_name')).toMatchObject({
    columnComment: '演示名称',
    isRequired: '1'
  })

  await row.getByRole('button', { name: '预览' }).click()
  const preview = await dialogOf(page, `预览：${table}`)
  await expect(preview.getByLabel('domain.java').locator('code')).toContainText('演示功能')
  await page.keyboard.press('Escape')
  await expect(preview).toBeHidden()
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    row.getByRole('button', { name: '下载' }).click()
  ])
  expect(download.suggestedFilename()).toBe('ruoyi.zip')
  await row.getByRole('button', { name: '同步' }).click()
  await confirm(page)
  await expectToast(page, '同步成功')
})

test('call an interface from its documentation', async ({ page }) => {
  await page.goto('/tool/swagger')
  await page.getByText('cabinet-controller').click()
  await page
    .locator('.opblock-get', { hasText: '/vending/cabinet/list' })
    .locator('.opblock-summary-control')
    .click()
  await page.getByRole('button', { name: 'Try it out' }).click()
  await page.getByRole('button', { name: 'Execute' }).click()
  await expect(page.locator('.live-responses-table tbody .response-col_description')).toContainText(
    '"code": 200'
  )
  await page.getByText('系统管理', { exact: true }).last().click()
  await expect(page.getByText('sys-user-controller')).toBeVisible()
})
