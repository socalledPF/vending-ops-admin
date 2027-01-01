import type { FormController } from '@hotshoe/vue'

/**
 * 同一份表单的一部分，给分组显示的 `HsProForm` 用：数据、校验和提交仍是整张表单的，
 * 只有 `fields` 缩小到这一组。
 */
export function formSection<M extends object>(
  form: FormController<M>,
  props: readonly string[]
): FormController<M> {
  return new Proxy(form, {
    get: (target, key) =>
      key === 'fields'
        ? target.fields.filter(({ prop }) => props.includes(prop))
        : Reflect.get(target, key)
  })
}
