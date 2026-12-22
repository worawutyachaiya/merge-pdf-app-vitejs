// ลากไฟล์มาวางได้ทีละไฟล์ (UAT ข้อ 2) ส่วนชนิด/ขนาดไฟล์ให้ selectFile ตรวจเหมือนกด Choose Excel
export const droppedWorkbook = <T>(files: readonly T[]): { file: T } | { error: string } =>
  files.length === 0
    ? { error: 'Drop an .xlsx workbook' }
    : files.length > 1
      ? { error: 'Drop one Excel file at a time' }
      : { file: files[0] }
