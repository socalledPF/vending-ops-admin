import { defineSchema } from '@hotshoe/core'

export interface Menu {
  menuId?: number
  parentId: number
  menuName: string
  /** M 目录、C 菜单、F 按钮。 */
  menuType: 'M' | 'C' | 'F'
  orderNum: number
  icon?: string
  path?: string
  component?: string
  query?: string
  routeName?: string
  perms?: string
  /** '0' 是外链，'1' 不是。 */
  isFrame: string
  /** '0' 缓存，'1' 不缓存。 */
  isCache: string
  visible: string
  status: string
  createTime?: string
}

const isPage = ({ menuType }: Menu) => menuType === 'C'
const hasRoute = ({ menuType }: Menu) => menuType !== 'F'

export const menuSchema = defineSchema<Menu>([
  {
    prop: 'parentId',
    label: '上级菜单',
    valueType: 'treeSelect',
    rules: [{ required: true }],
    table: false,
    form: { span: 2 }
  },
  {
    prop: 'menuType',
    label: '菜单类型',
    valueType: 'radio',
    options: [
      { label: '目录', value: 'M' },
      { label: '菜单', value: 'C' },
      { label: '按钮', value: 'F' }
    ],
    defaultValue: 'M',
    table: false,
    form: { span: 2 }
  },
  {
    prop: 'menuName',
    label: '菜单名称',
    rules: [{ required: true }, { max: 50 }],
    query: true,
    table: { minWidth: 200 }
  },
  {
    prop: 'orderNum',
    label: '显示顺序',
    valueType: 'number',
    rules: [{ required: true }, { min: 0 }],
    defaultValue: 0,
    table: { width: 90 }
  },
  {
    prop: 'isFrame',
    label: '是否外链',
    valueType: 'radio',
    options: [
      { label: '是', value: '0' },
      { label: '否', value: '1' }
    ],
    defaultValue: '1',
    visible: hasRoute,
    table: false
  },
  {
    prop: 'path',
    label: '路由地址',
    placeholder: '例如 user，外链以 https:// 开头',
    rules: [
      { required: true },
      { max: 200 },
      {
        validator: (value, { isFrame }) =>
          isFrame !== '0' || /^https?:\/\//.test(String(value)) || '外链必须以 http(s):// 开头',
        revalidateOn: ['isFrame']
      }
    ],
    visible: hasRoute,
    table: { width: 130 }
  },
  {
    prop: 'component',
    label: '组件路径',
    placeholder: '例如 system/user/index',
    rules: [{ max: 200 }],
    visible: isPage,
    table: { minWidth: 180 }
  },
  {
    prop: 'perms',
    label: '权限字符',
    placeholder: '例如 system:user:list',
    rules: [{ max: 100 }],
    visible: ({ menuType }) => menuType !== 'M',
    table: { minWidth: 180 }
  },
  {
    prop: 'query',
    label: '路由参数',
    placeholder: '例如 {"id": 1}',
    rules: [{ max: 255 }],
    visible: isPage,
    table: false
  },
  {
    prop: 'routeName',
    label: '路由名称',
    placeholder: '默认与路由地址相同',
    rules: [{ max: 50 }],
    visible: isPage,
    table: false
  },
  {
    prop: 'icon',
    label: '菜单图标',
    placeholder: '图标名称，本项目的侧栏不显示图标',
    rules: [{ max: 100 }],
    visible: hasRoute,
    table: false
  },
  {
    prop: 'isCache',
    label: '是否缓存',
    valueType: 'radio',
    options: [
      { label: '缓存', value: '0' },
      { label: '不缓存', value: '1' }
    ],
    defaultValue: '0',
    visible: isPage,
    table: false
  },
  {
    prop: 'visible',
    label: '侧栏显示',
    valueType: 'select',
    dict: 'sys_show_hide',
    defaultValue: '0',
    visible: hasRoute,
    form: { valueType: 'radio' },
    table: { width: 90 }
  },
  {
    prop: 'status',
    label: '状态',
    valueType: 'select',
    dict: 'sys_normal_disable',
    defaultValue: '0',
    query: true,
    form: { valueType: 'radio' },
    table: { width: 80 }
  }
])
