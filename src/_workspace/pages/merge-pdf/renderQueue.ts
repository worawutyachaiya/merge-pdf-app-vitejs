// pdf.js ยกเลิกงานวาดแบบไม่รอ ถ้าเริ่มงานใหม่ทันที งานเก่าที่ยังค้างจะปล่อยรูปที่งานใหม่ใช้อยู่
// (หน้าขาวเหลือแต่ตัวหนังสือ/จอดำ) จึงต้องให้งานถัดไปเริ่มหลังงานก่อนหน้าจบจริงเสมอ แม้งานก่อนหน้าจะล้มเหลว
export const createRenderQueue = () => {
  let tail: Promise<unknown> = Promise.resolve()
  return <T>(job: () => Promise<T>): Promise<T> => {
    const run = tail.then(job, job)
    tail = run.catch(() => undefined)
    return run
  }
}
