import { defineConfig, devices } from '@playwright/test'

const url = 'http://localhost:4190'
const ci = Boolean(process.env.CI)

export default defineConfig({
  testDir: './e2e',
  // 每一步都经过真实的后端；本地连远程后端时一次请求就要半秒。
  timeout: 90_000,
  expect: { timeout: 10_000 },
  fullyParallel: true,
  forbidOnly: ci,
  retries: ci ? 1 : 0,
  workers: 2,
  reporter: ci ? [['github'], ['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    ...devices['Desktop Chrome'],
    ...(process.platform === 'darwin' ? { channel: 'chrome' } : {}),
    viewport: { width: 1440, height: 900 },
    baseURL: url,
    locale: 'zh-CN',
    timezoneId: 'Asia/Shanghai',
    actionTimeout: 15_000,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure'
  },
  projects: [
    // 登录时会输入真实密码，不留下记录。
    { name: 'sign-in', testMatch: 'sign-in.setup.ts', use: { trace: 'off', screenshot: 'off' } },
    { name: 'pages', dependencies: ['sign-in'] }
  ],
  // 测的是构建后的页面，接口由 vite preview 转发到 API_TARGET。
  webServer: {
    command:
      'node_modules/.bin/vite build && node_modules/.bin/vite preview --port 4190 --strictPort',
    url,
    reuseExistingServer: false,
    timeout: 120_000
  }
})
