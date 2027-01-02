import { signIn } from './support/sign-in'
import { expect, expectAccessible, test } from './support/test'
import { confirm, dialogOf, expectToast, choose, queryForm, rowOf, search } from './support/ui'

// “清空”和“全部清理”影响整个后端，只测到确认框为止。

test('operation log', async ({ page, api, tag, cleanup }) => {
  await api.save('POST', '/system/post', { postCode: tag, postName: tag, postSort: 1, status: '0' })
  cleanup(async () => {
    for (const { postId } of await api.rows(`/system/post/list?postCode=${tag}`))
      await api.call('DELETE', `/system/post/${postId}`)
  })
  const PATH = '/monitor/operlog'
  await page.goto('/system/log/operlog')
  await queryForm(page).getByLabel('操作模块').fill('岗位管理')
  await choose(queryForm(page), 'businessType', '新增')
  const { rows } = await search(page, PATH)
  // 日志是异步写的，可能晚一点才有。
  await expect(async () => {
    await page.getByRole('button', { name: '刷新', exact: true }).click()
    await expect(page.locator('tbody tr').first()).toContainText('成功')
  }).toPass()
  expect(rows.every((row: any) => row.businessType === 1)).toBe(true)
  await page.locator('tbody tr').first().getByRole('button', { name: '查看' }).click()
  const detail = await dialogOf(page, '操作日志详情')
  for (const text of ['新增', '/system/post', 'POST']) await expect(detail).toContainText(text)
  await expect(detail.locator('[data-prop="costTime"]')).toHaveText(/\d+ 毫秒$/)
  await expectAccessible(page)
  await page.keyboard.press('Escape')
  await expect(detail).toBeHidden()
  await page.getByRole('button', { name: '清空', exact: true }).click()
  await expect(page.locator('.el-message-box')).toContainText('清空后不能恢复')
})

test('login log', async ({ page, api, tag, cleanup }) => {
  const PATH = '/monitor/logininfor'
  const find = () => api.rows(`${PATH}/list?userName=${tag}`)
  cleanup(async () => {
    for (const { infoId } of await find()) await api.call('DELETE', `${PATH}/${infoId}`)
  })
  await api.call('POST', '/login', { username: tag, password: tag, code: '0', uuid: tag })
  await expect.poll(async () => (await find()).length).toBe(1)
  await page.goto('/system/log/logininfor')
  await queryForm(page).getByLabel('用户账号').fill(tag)
  await search(page, PATH)
  const row = rowOf(page, tag)
  await expect(row).toContainText('失败')
  await row.getByRole('button', { name: '解锁账号' }).click()
  await confirm(page)
  await expectToast(page, '已解锁')
  await row.getByRole('button', { name: '删除' }).click()
  await confirm(page)
  await expectToast(page, '删除成功')
  expect(await find()).toEqual([])
})

test('force a user to sign out', async ({ page, browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, storageState: undefined })
  const other = await context.newPage()
  await signIn(other, 'ry')
  await page.goto('/monitor/online')
  await page.locator('form').first().getByLabel('用户账号').fill('ry')
  await page.getByRole('button', { name: '查询', exact: true }).click()
  await expect(page.locator('tbody tr').first().locator('td').first()).toHaveText('ry')
  // 最近登录的排在最前。
  await page.locator('tbody tr').first().getByRole('button', { name: '强制退出' }).click()
  await confirm(page)
  await expectToast(page, '已强制退出')
  await other.goto('/vending/cabinet')
  await expect(other).toHaveURL(/\/login/)
  await context.close()
})

test('scheduled jobs', async ({ page, api, tag, cleanup }) => {
  const PATH = '/monitor/job'
  const find = () => api.rows(`${PATH}/list?jobName=${tag}`)
  const logs = () => api.rows(`/monitor/jobLog/list?jobName=${tag}`)
  cleanup(async () => {
    for (const { jobId } of await find()) await api.call('DELETE', `${PATH}/${jobId}`)
    for (const { jobLogId } of await logs()) await api.call('DELETE', `/monitor/jobLog/${jobLogId}`)
  })
  await page.goto(PATH)
  await page.getByRole('button', { name: '新增', exact: true }).click()
  const create = await dialogOf(page, '新增任务')
  await create.getByLabel('任务名称').fill(tag)
  await create.getByLabel('调用方法').fill("ryTask.ryParams('demo')")
  await create.getByLabel('cron 表达式').click()
  await page.getByText('每月 1 日凌晨 1 点').click()
  await create.getByRole('button', { name: '提交' }).click()
  await expectToast(page, '新增成功')
  expect(await find()).toMatchObject([{ cronExpression: '0 0 1 1 * ?', status: '1' }])

  await queryForm(page).getByLabel('任务名称').fill(tag)
  await search(page, PATH)
  const row = rowOf(page, tag)
  await row.locator('.el-switch').click()
  await confirm(page)
  await expectToast(page, '启用成功')
  expect(await find()).toMatchObject([{ status: '0' }])

  await row.getByRole('button', { name: '执行一次' }).click()
  await confirm(page)
  await expectToast(page, '已开始执行')
  await expect.poll(async () => (await logs()).length).toBe(1)
  await row.getByRole('button', { name: '调度日志' }).click()
  const drawer = await dialogOf(page, `调度日志：${tag}`)
  await expect(rowOf(drawer, 'ryTask.ryParams')).toContainText('成功')
  await expectAccessible(page)
})

test('server and Redis', async ({ page }) => {
  await page.goto('/monitor/server')
  await expect(page.getByRole('heading', { name: '处理器' })).toBeVisible()
  await expect(page.getByRole('progressbar').first()).toBeVisible()

  await page.goto('/monitor/cache')
  await expect(page.getByText('standalone')).toHaveCount(0)
  await expect(page.getByText('单机')).toBeVisible()
  await page.getByText('表格', { exact: true }).click()
  await expect(page.locator('tbody tr', { hasText: 'get' }).first()).toBeVisible()
})

test('database', async ({ page }) => {
  await page.goto('/monitor/druid')
  await expect(page.getByText('最大连接数')).toBeVisible()
  await page.getByRole('tab', { name: 'SQL' }).click()
  const totals = () =>
    page
      .locator('.el-tab-pane:visible tbody tr td:nth-child(3)')
      .allInnerTexts()
      .then((all) => all.map(Number))
  await expect.poll(async () => (await totals()).length).toBeGreaterThan(1)
  const sorted = await totals()
  expect(sorted).toEqual([...sorted].sort((a, b) => b - a))
  await page.getByRole('tab', { name: '接口' }).click()
  await expect(page.locator('.el-tab-pane:visible tbody')).toContainText('/')
  await expectAccessible(page)
})

test('look into the cache and clear one key', async ({ page, api, tag, cleanup }) => {
  const type = `demo_${tag.toLowerCase()}`
  cleanup(async () => {
    for (const { dictCode } of await api.rows(`/system/dict/data/list?dictType=${type}`))
      await api.call('DELETE', `/system/dict/data/${dictCode}`)
    for (const { dictId } of await api.rows(`/system/dict/type/list?dictType=${type}`))
      await api.call('DELETE', `/system/dict/type/${dictId}`)
  })
  await api.save('POST', '/system/dict/type', { dictName: tag, dictType: type, status: '0' })
  await api.save('POST', '/system/dict/data', {
    dictType: type,
    dictLabel: '缓存里的标签',
    dictValue: '1',
    dictSort: 1,
    status: '0'
  })
  await page.goto('/monitor/cacheList')
  await page.getByRole('button', { name: '数据字典' }).click()
  await page.getByRole('button', { name: type }).click()
  await expect(page.getByLabel('缓存的值')).toHaveValue(/缓存里的标签/)
  await expectAccessible(page)
  await rowOf(page, type).getByRole('button', { name: '清理' }).click()
  await confirm(page)
  await expectToast(page, '已清理')
  await expect(page.getByRole('button', { name: type })).toHaveCount(0)
  await page.getByRole('button', { name: '全部清理' }).click()
  await expect(page.locator('.el-message-box')).toContainText('可能包括您自己')
})
