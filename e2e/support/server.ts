import { execFileSync } from 'node:child_process'

// vending-ops-server 的 docker compose 目录；设了 E2E_SERVER_HOST 就经 SSH 到那台机器上执行。
const dir = process.env.E2E_SERVER_DIR ?? '../vending-ops-server'
const host = process.env.E2E_SERVER_HOST

function run(command: string, input = '') {
  const script = `cd ${dir} && ${command}`
  const [file, args] = host
    ? ['ssh', ['-o', 'BatchMode=yes', '-o', 'ConnectTimeout=15', host, script]]
    : ['sh', ['-c', script]]
  return execFileSync(file, args, { input, encoding: 'utf8' }).trim()
}

export type Account = 'admin' | 'ry'

export const passwordOf = (account: Account) =>
  run(
    `grep '^${account === 'admin' ? 'VENDING_ADMIN_PASSWORD' : 'VENDING_USER_PASSWORD'}=' .env | cut -d= -f2-`
  )

/** 验证码不关闭，答案从 Redis 里读。 */
export function captchaAnswer(uuid: string) {
  if (!/^[\w-]+$/.test(uuid)) throw new Error('unexpected captcha id')
  return run(
    `docker compose exec -T redis redis-cli get captcha_codes:${uuid} < /dev/null`
  ).replaceAll('"', '')
}

/** 只用来准备接口造不出来的数据：陈列照片来自设备，没有新增接口。 */
export const sql = (statements: string) =>
  run(
    `docker compose exec -T mysql sh -c 'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" mysql -uroot --default-character-set=utf8mb4 "$MYSQL_DATABASE"'`,
    statements
  )
