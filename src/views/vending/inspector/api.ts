// 由 @hotshoe/codegen 从 OpenAPI 的 Inspector 生成。
import type { CrudApi } from '@hotshoe/vue'
import { ruoyiExport, ruoyiImport, ruoyiImportTemplate } from '@hotshoe/adapter-ruoyi'
import { request } from '@/hotshoe'
import { masked } from '@/utils/masked'
import type { Inspector } from './schema'

export const inspectorApi: CrudApi<Inspector> = {
  list: (params, { signal }) => request.get('/vending/inspector/list', { params, signal }),
  detail: masked((row) => request.get(`/vending/inspector/${row.inspectorId}`)),
  create: (payload) => request.post('/vending/inspector', payload),
  update: (payload) => request.put('/vending/inspector', payload),
  remove: masked((rows) =>
    request.delete(`/vending/inspector/${rows.map((row) => row.inspectorId).join(',')}`)
  ),
  export: ruoyiExport(request, '/vending/inspector/export', { fileName: '巡检员.xlsx' }),
  import: ruoyiImport(request, '/vending/inspector/importData'),
  importTemplate: ruoyiImportTemplate(
    request,
    '/vending/inspector/importTemplate',
    '巡检员导入模板.xlsx'
  )
}
