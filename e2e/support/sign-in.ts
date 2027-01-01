import { expect, type Page } from '@playwright/test'
import { captchaAnswer, passwordOf, type Account } from './server'

/** 填登录表单并提交；`code` 不传时填正确的验证码。验证码只能用一次，所以每次都等新的。 */
export async function submitLogin(page: Page, captcha: Promise<string>, account: Account) {
  await page.getByLabel('账号', { exact: true }).fill(account)
  await page.getByLabel('密码', { exact: true }).fill(passwordOf(account))
  await page.getByLabel('验证码', { exact: true }).fill(await captcha)
  await page.getByRole('button', { name: /登\s*录/ }).click()
}

/** 下一张验证码的答案；在会触发它的操作之前调用。 */
export const nextCaptcha = (page: Page) =>
  page
    .waitForResponse((response) => response.url().endsWith('/captchaImage'))
    .then(async (response) => captchaAnswer((await response.json()).uuid))

export async function signIn(page: Page, account: Account) {
  const captcha = nextCaptcha(page)
  await page.goto('/login')
  await submitLogin(page, captcha, account)
  await expect(page.getByRole('navigation')).toBeVisible()
}
