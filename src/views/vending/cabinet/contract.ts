export interface ContractState {
  text: string
  type: 'danger' | 'warning'
}

const DAY = 24 * 60 * 60 * 1000
const REMIND_DAYS = 30

/** `YYYY-MM-DD` 当天零点（本地时间）；直接 new Date(text) 会按 UTC 解析，差出一天。 */
const startOfDay = (text: string) => new Date(`${text}T00:00:00`).getTime()

/** 场地合同已经到期或快要到期时的提示；结束日期当天仍然有效。 */
export function contractState(
  validUntil: string | undefined,
  now = new Date()
): ContractState | undefined {
  if (!validUntil) return undefined
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  const days = Math.round((startOfDay(validUntil) - today) / DAY)
  if (days < 0) return { text: '已到期', type: 'danger' }
  if (days > REMIND_DAYS) return undefined
  return { text: days === 0 ? '今天到期' : `${days} 天后到期`, type: 'warning' }
}
