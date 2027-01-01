import { test as setup } from '@playwright/test'
import { signIn } from './support/sign-in'
import { sessionOf } from './support/test'

for (const account of ['admin', 'ry'] as const) {
  setup(`sign in as ${account}`, async ({ page }) => {
    await signIn(page, account)
    await page.context().storageState({ path: sessionOf(account) })
  })
}
