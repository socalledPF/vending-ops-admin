import type { FieldOption, Recordable } from '@hotshoe/shared'
import type { CrudApi } from '@hotshoe/vue'
import { request } from '@/hotshoe'
import { toTreeOptions, type TreeNode } from '@/utils/tree'

export interface GenTable {
  tableId: number
  tableName: string
  tableComment: string
  className: string
  functionAuthor: string
  remark?: string
  /** crud 单表、tree 树表、sub 主子表。 */
  tplCategory: string
  tplWebType: string
  packageName: string
  moduleName: string
  businessName: string
  functionName: string
  parentMenuId?: number
  treeCode?: string
  treeParentCode?: string
  treeName?: string
  subTableName?: string
  subTableFkName?: string
  createTime?: string
  updateTime?: string
}

/** 标记都是 '1' 或空。 */
export interface GenColumn {
  columnId: number
  columnName: string
  columnComment: string
  columnType: string
  javaType: string
  javaField: string
  isInsert?: string
  isEdit?: string
  isList?: string
  isQuery?: string
  isRequired?: string
  queryType: string
  htmlType: string
  dictType?: string
}

export interface GenDetail {
  info: GenTable
  rows: GenColumn[]
  /** 已导入的全部表，用来选子表。 */
  tables: (GenTable & { columns: GenColumn[] })[]
}

const PATH = '/tool/gen'

export const genApi = {
  list: (params, { signal }) => request.get(`${PATH}/list`, { params, signal }),
  remove: (rows) => request.delete(`${PATH}/${rows.map((row) => row.tableId).join(',')}`)
} satisfies CrudApi<GenTable>

export const loadTable = (tableId: number) => request.get<GenDetail>(`${PATH}/${tableId}`)

/** 树表的字段和上级菜单，后端从 `params` 里读。 */
export const saveTable = (info: Recordable, columns: GenColumn[]) => {
  const { treeCode, treeParentCode, treeName, parentMenuId } = info
  return request.put(PATH, {
    ...info,
    columns,
    params: { treeCode, treeParentCode, treeName, parentMenuId }
  })
}

export const previewTable = (tableId: number) =>
  request.get<Record<string, string>>(`${PATH}/preview/${tableId}`)

export const syncTable = (tableName: string) => request.get(`${PATH}/synchDb/${tableName}`)

export const downloadCode = (tableNames: string[]) =>
  request.download(`${PATH}/batchGenCode`, { params: { tables: tableNames.join(',') } })

/** 数据库里还没有导入的表。 */
export const loadDbTables = (params: Recordable, { signal }: { signal?: AbortSignal }) =>
  request.get(`${PATH}/db/list`, { params, signal })

export const importTables = (tableNames: string[], tplWebType: string) =>
  request.post(`${PATH}/importTable`, undefined, {
    params: { tables: tableNames.join(','), tplWebType }
  })

// 建表语句可能很长，放在请求体里。
export const createTables = (sql: string, tplWebType: string) =>
  request.post(`${PATH}/createTable`, new URLSearchParams({ sql, tplWebType }))

export const loadMenuOptions = () =>
  request.get<TreeNode[]>('/system/menu/treeselect').then(toTreeOptions)

export const loadDictTypes = () =>
  request
    .get<{ dictName: string; dictType: string }[]>('/system/dict/type/optionselect')
    .then((types) =>
      types.map(({ dictName, dictType }): FieldOption => ({
        label: `${dictName}（${dictType}）`,
        value: dictType
      }))
    )

/** 生成哪一种前端页面。 */
export const webTypes: FieldOption<string>[] = [
  { label: 'Vue 3 + Element Plus（TypeScript）', value: 'element-plus-typescript' },
  { label: 'Vue 3 + Element Plus（JavaScript）', value: 'element-plus' },
  { label: 'Vue 2 + Element UI', value: 'element-ui' }
]
