// 由 @hotshoe/codegen 从 OpenAPI 的 Cabinet 生成。
import type { CrudApi } from '@hotshoe/vue'
import { ruoyiExport, ruoyiImport, ruoyiImportTemplate } from '@hotshoe/adapter-ruoyi'
import { request } from '@/hotshoe'
import { masked } from '@/utils/masked'
import type { Cabinet } from './schema'

export const cabinetApi: CrudApi<Cabinet> = {
  list: (params, { signal }) => request.get('/vending/cabinet/list', { params, signal }),
  detail: masked((row) => request.get(`/vending/cabinet/${row.cabinetId}`)),
  create: (payload) => request.post('/vending/cabinet', payload),
  update: (payload) => request.put('/vending/cabinet', payload),
  remove: masked((rows) =>
    request.delete(`/vending/cabinet/${rows.map((row) => row.cabinetId).join(',')}`)
  ),
  export: ruoyiExport(request, '/vending/cabinet/export', { fileName: '售货柜.xlsx' }),
  import: ruoyiImport(request, '/vending/cabinet/importData'),
  importTemplate: ruoyiImportTemplate(
    request,
    '/vending/cabinet/importTemplate',
    '售货柜导入模板.xlsx'
  )
}
