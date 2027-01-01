import type { FieldOption } from '@hotshoe/shared'
import { defineSchema } from '@hotshoe/core'
import { loadMenuOptions, webTypes, type GenColumn, type GenDetail, type GenTable } from './api'

const columnOptions = (columns: GenColumn[] = []): FieldOption[] =>
  columns.map(({ columnName, columnComment }) => ({
    label: `${columnName}：${columnComment}`,
    value: columnName
  }))

const isTree = ({ tplCategory }: GenTable) => tplCategory === 'tree'
const isSub = ({ tplCategory }: GenTable) => tplCategory === 'sub'

export const basicProps: (keyof GenTable)[] = [
  'tableName',
  'tableComment',
  'className',
  'functionAuthor',
  'remark'
]

/** 选项来自这张表的字段和其他已导入的表，所以每次打开时生成。 */
export const tableSchema = ({ info, rows, tables }: GenDetail) =>
  defineSchema<GenTable>([
    { prop: 'tableName', label: '表名称', rules: [{ required: true }] },
    { prop: 'tableComment', label: '表描述', rules: [{ required: true }] },
    { prop: 'className', label: '实体类名称', rules: [{ required: true }] },
    { prop: 'functionAuthor', label: '作者', rules: [{ required: true }] },
    { prop: 'remark', label: '备注', valueType: 'textarea', form: { span: 2 } },

    {
      prop: 'tplCategory',
      label: '生成模板',
      valueType: 'select',
      options: [
        { label: '单表（增删改查）', value: 'crud' },
        { label: '树表（增删改查）', value: 'tree' },
        { label: '主子表（增删改查）', value: 'sub' }
      ],
      defaultValue: 'crud',
      rules: [{ required: true }]
    },
    {
      prop: 'tplWebType',
      label: '前端类型',
      valueType: 'select',
      options: webTypes,
      rules: [{ required: true }]
    },
    {
      prop: 'packageName',
      label: '包路径',
      placeholder: '例如 com.ruoyi.vending',
      rules: [{ required: true }]
    },
    {
      prop: 'moduleName',
      label: '模块名',
      placeholder: '接口和权限的前一段，例如 vending',
      rules: [{ required: true }]
    },
    {
      prop: 'businessName',
      label: '业务名',
      placeholder: '接口和权限的后一段，例如 cabinet',
      rules: [{ required: true }]
    },
    {
      prop: 'functionName',
      label: '功能名',
      placeholder: '用作类的说明和菜单名称',
      rules: [{ required: true }]
    },
    {
      prop: 'parentMenuId',
      label: '上级菜单',
      valueType: 'treeSelect',
      options: loadMenuOptions,
      placeholder: '不选则放在“系统工具”下',
      parse: (record) => record.parentMenuId || undefined
    },

    {
      prop: 'treeCode',
      label: '树编码字段',
      valueType: 'select',
      options: columnOptions(rows),
      visible: isTree,
      rules: [{ required: true }]
    },
    {
      prop: 'treeParentCode',
      label: '树父编码字段',
      valueType: 'select',
      options: columnOptions(rows),
      visible: isTree,
      rules: [{ required: true }]
    },
    {
      prop: 'treeName',
      label: '树名称字段',
      valueType: 'select',
      options: columnOptions(rows),
      visible: isTree,
      rules: [{ required: true }]
    },
    {
      prop: 'subTableName',
      label: '子表',
      valueType: 'select',
      placeholder: '子表也要先导入',
      options: tables
        .filter(({ tableName }) => tableName !== info.tableName)
        .map(({ tableName, tableComment }) => ({
          label: `${tableName}：${tableComment}`,
          value: tableName
        })),
      visible: isSub,
      rules: [{ required: true }]
    },
    {
      prop: 'subTableFkName',
      label: '子表的外键',
      valueType: 'select',
      dependencies: ['subTableName'],
      options: async ({ model }) =>
        columnOptions(tables.find(({ tableName }) => tableName === model.subTableName)?.columns),
      visible: isSub,
      rules: [{ required: true }]
    }
  ])
