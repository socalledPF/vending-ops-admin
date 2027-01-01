import { computed, ref, watch } from 'vue'
import { useHotshoe, type TableController } from '@hotshoe/vue'
import { useUserStore } from '@/stores/user'
import { reviewPhotos, type Verdict } from './api'
import { APPROVED, PENDING, type Photo } from './schema'

export const isPending = (photo: Photo) => photo.reviewStatus === PENDING

/** 审核操作，以及逐张审核时“现在看哪一张”。 */
export function useReview(table: TableController<Photo>) {
  const { feedback } = useHotshoe()
  const user = useUserStore()
  const saving = ref(false)
  const viewing = ref(false)
  const currentId = ref<number>()
  const index = computed(() => table.list.findIndex(({ photoId }) => photoId === currentId.value))
  const current = computed<Photo | undefined>(() => table.list[index.value])
  // 逐张审核时不刷新列表，免得照片的位置变来变去；关上抽屉再刷新。
  let stale = false

  const stillPending = (photo: Photo) =>
    table.list.some((item) => item.photoId === photo.photoId && isPending(item))

  /** 成功返回 true。失败时请求层已经提示；可能是别人先审了，所以取回最新的状态。 */
  async function save(photos: Photo[], verdict: Verdict) {
    if (saving.value) return false
    saving.value = true
    try {
      await reviewPhotos(
        photos.map(({ photoId }) => photoId),
        verdict
      )
      const name = photos.length === 1 ? photos[0]!.cabinetCode : `${photos.length} 张照片`
      const result = verdict.reviewStatus === APPROVED ? '已通过' : '已驳回'
      feedback.message({ type: 'success', content: `${name} ${result}`, duration: 1500 })
      return true
    } catch {
      await table.refresh()
      return false
    } finally {
      saving.value = false
    }
  }

  /** 审完一张看下一张待审核的；这一页没有了就取新的，再没有就关上。 */
  async function advance() {
    const rest = [...table.list.slice(index.value + 1), ...table.list.slice(0, index.value + 1)]
    let next = rest.find(isPending)
    if (!next) {
      await table.refresh()
      stale = false
      next = table.list.find(isPending)
    }
    if (next) return void (currentId.value = next.photoId)
    viewing.value = false
    feedback.message({ type: 'info', content: '这一页的照片都审核完了' })
  }

  /** 审核一批照片，或者抽屉里正在看的那一张。返回 false 表示没有审成，可以重试。 */
  async function review(photos: Photo[], verdict: Verdict) {
    const saved = await save(photos, verdict)
    if (!viewing.value) {
      if (saved) await table.refresh()
    } else if (saved) {
      stale = true
      const patch = { ...verdict, reviewer: user.user?.userName }
      for (const photo of photos) table.updateRow(photo, patch)
      await advance()
    } else if (!photos.every(stillPending)) {
      await advance()
    }
    return saved || !photos.every(stillPending)
  }

  function view(photo: Photo) {
    currentId.value = photo.photoId
    viewing.value = true
  }

  function step(offset: number) {
    const photo = table.list[index.value + offset]
    if (photo) currentId.value = photo.photoId
  }

  watch(viewing, (open) => {
    if (open || !stale) return
    stale = false
    void table.refresh()
  })

  return { saving, viewing, current, index, review, view, step }
}
