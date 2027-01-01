import { execFile, execFileSync } from 'node:child_process'
import { promisify } from 'node:util'

// vending-ops-server 的 docker compose 目录；设了 E2E_SERVER_HOST 就经 SSH 到那台机器上执行。
const dir = process.env.E2E_SERVER_DIR ?? '../vending-ops-server'
const host = process.env.E2E_SERVER_HOST

function commandLine(command: string): [string, string[]] {
  const script = `cd ${dir} && ${command}`
  return host
    ? ['ssh', ['-o', 'BatchMode=yes', '-o', 'ConnectTimeout=15', host, script]]
    : ['sh', ['-c', script]]
}

const run = (command: string, input = '') =>
  execFileSync(...commandLine(command), { input, encoding: 'utf8' }).trim()

export type Account = 'admin' | 'ry'

export const passwordOf = (account: Account) =>
  run(
    `grep '^${account === 'admin' ? 'VENDING_ADMIN_PASSWORD' : 'VENDING_USER_PASSWORD'}=' .env | cut -d= -f2-`
  )

/** 验证码不关闭，答案从 Redis 里读。不阻塞测试进程，否则经 SSH 读完时页面上的提示已经消失。 */
export async function captchaAnswer(uuid: string) {
  if (!/^[\w-]+$/.test(uuid)) throw new Error('unexpected captcha id')
  const { stdout } = await promisify(execFile)(
    ...commandLine(`docker compose exec -T redis redis-cli get captcha_codes:${uuid} < /dev/null`)
  )
  return stdout.trim().replaceAll('"', '')
}

/** 只用来准备接口造不出来的数据：陈列照片来自设备，没有新增接口。 */
export const sql = (statements: string) =>
  run(
    `docker compose exec -T mysql sh -c 'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" mysql -uroot --default-character-set=utf8mb4 "$MYSQL_DATABASE"'`,
    statements
  )
