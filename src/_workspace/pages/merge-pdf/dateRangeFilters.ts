import type { MergePdfListValues } from './validationSchema'

type DateRangeValues = Partial<
  Pick<
    MergePdfListValues['searchFilters'],
    'createdBy' | 'createDateFrom' | 'createDateTo' | 'updatedBy' | 'updateDateFrom' | 'updateDateTo'
  >
>

// UAT: Export ใช้ Date range ไม่บ่อยจึงหุบไว้ก่อน แต่ถ้ามีค่าค้างอยู่ต้องเปิดให้เห็น ไม่งั้น user จะไม่รู้ว่ากำลังถูกกรอง
// values อาจยังเป็น undefined ตอน render แรก เพราะฟอร์มยังโหลดค่าที่บันทึกไว้ไม่เสร็จ
export const initialDateRangeOpen = (isExportFamily: boolean, values: DateRangeValues | null | undefined): boolean =>
  !isExportFamily ||
  Boolean(
    values?.createdBy?.trim() ||
      values?.createDateFrom ||
      values?.createDateTo ||
      values?.updatedBy?.trim() ||
      values?.updateDateFrom ||
      values?.updateDateTo
  )
