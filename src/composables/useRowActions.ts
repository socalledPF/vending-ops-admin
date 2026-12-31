import { reactive } from 'vue'
import type { FieldSchema, Recordable } from '@hotshoe/shared'
import { useForm, useHotshoe, type CrudApi } from '@hotshoe/vue'

interface RowActionsOptions<T extends object> {
  schema: FieldSchema<T>[]
  api: Required<Pick<CrudApi<T>, 'detail' | 'update' | 'remove'>>
  entity: string
  nameOf: (row: T) => string
  reload: () => unknown
}

/**
 * 修改与删除。HsCrudPage 内置的这两个操作不能按行隐藏，而超级管理员那一行不能有，
 * 所以由页面自己放按钮，这里提供它们的行为。
 */
export function useRowActions<T extends object>(options: RowActionsOptions<T>) {
  const { schema, api, entity, nameOf, reload } = options
  const { feedback } = useHotshoe()
  const form = useForm<T>({ schema })
  const dialog = reactive({ open: false })
  let latest = 0

  async function edit(row: T) {
    const request = ++latest
    try {
      const record = (await api.detail(row)) as Partial<T>
      // 等待期间又点了另一行：以最后一次为准。
      if (request !== latest) return
      form.reset({ ...row, ...record })
      dialog.open = true
    } catch {
      // 请求层已经提示。
    }
  }

  async function save(payload: Recordable) {
    await api.update(payload)
    feedback.message({ type: 'success', content: `修改${entity}成功` })
    void reload()
  }

  async function remove(rows: T[]) {
    const target = rows.length === 1 ? `“${nameOf(rows[0]!)}”` : `选中的 ${rows.length} 项`
    if (!(await feedback.confirm({ content: `确定删除${entity}${target}吗？` }))) return
    try {
      await api.remove(rows)
      feedback.message({ type: 'success', content: '删除成功' })
      void reload()
    } catch {
      // 请求层已经提示。
    }
  }

  return { form, dialog, edit, save, remove }
}
