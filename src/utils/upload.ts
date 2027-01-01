import { ref } from 'vue'
import type { FieldRule, UploadItem, UploadRequest } from '@hotshoe/shared'
import { fileUrl } from './file'

const running = ref(0)

export const trackUploads =
  (upload: UploadRequest): UploadRequest =>
  async (file, context) => {
    running.value++
    try {
      return await upload(file, {
        ...context,
        // 进度只统计发出的字节，代理很快就收完了；后端返回结果前不能显示 100%。
        onProgress: (percent) => context.onProgress(Math.min(percent, 99))
      })
    } finally {
      running.value--
    }
  }

/** 文件没传完就提交，表单里还没有它，会被悄悄漏掉。 */
export const uploadsFinished = <M>(): FieldRule<M> => ({
  validator: () => running.value === 0 || '文件还在上传，请稍候再提交'
})

/** 后端只存一个路径，上传字段的值是文件列表；`id` 里放原来的路径，提交时取回来。 */
export const toUploadItems = (path: unknown): UploadItem[] =>
  typeof path === 'string' && path
    ? [{ name: path.split('/').pop()!, url: fileUrl(path), id: path }]
    : []

export const uploadedPath = (items: unknown) => String((items as UploadItem[])?.[0]?.id ?? '')
