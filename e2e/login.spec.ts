import { nextCaptcha, signIn, submitLogin } from './support/sign-in'
import { expect, test } from './support/test'
import { expectToast } from './support/ui'

// 登录会作废验证码、退出会作废令牌，所以这里不用共用的登录状态。
test.use({ storageState: { cookies: [], origins: [] }, trace: 'off', screenshot: 'off' })

test('a deep link survives the login, also after a wrong captcha', async ({ page }) => {
  const first = nextCaptcha(page)
  await page.goto('/vending/cabinet?from=mail')
  await expect(page).toHaveURL(/\/login\?redirect=/)
  await first

  const second = nextCaptcha(page)
  await submitLogin(page, Promise.resolve('-1'), 'admin')
  await expectToast(page, '验证码错误')
  await submitLogin(page, second, 'admin')

  await expect(page).toHaveURL('/vending/cabinet?from=mail')
  await expect(page.getByRole('heading', { name: '售货柜管理' })).toBeVisible()
})

test('signing out ends the session', async ({ page }) => {
  await signIn(page, 'ry')
  const token = await page.evaluate(() => localStorage.getItem('Admin-Token'))
  await page.locator('.layout__user').click()
  await page.getByRole('menuitem', { name: '退出登录' }).click()
  await expect(page).toHaveURL(/\/login/)

  const response = await page.request.get('/dev-api/getInfo', {
    headers: { Authorization: `Bearer ${token}` }
  })
  expect(await response.json()).toMatchObject({ code: 401 })
  await page.goto('/vending/photo')
  await expect(page).toHaveURL(/\/login\?redirect=/)
})
