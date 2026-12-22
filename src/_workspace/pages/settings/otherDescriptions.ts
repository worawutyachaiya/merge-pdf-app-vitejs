export const OTHER_DESCRIPTION_MAX_LENGTH = 200
export const OTHER_DESCRIPTION_MAX_COUNT = 50

const normalize = (name: string) => name.trim().replace(/\s+/g, ' ')

/** ข้อความเตือนของรายการที่ยังบันทึกไม่ได้ หรือ null ถ้าบันทึกได้ (กติกาเดียวกับ API) */
export const otherDescriptionIssue = (names: readonly string[]): string | null => {
  if (names.length > OTHER_DESCRIPTION_MAX_COUNT) return `Keep at most ${OTHER_DESCRIPTION_MAX_COUNT} descriptions.`
  const cleaned = names.map(normalize)
  if (cleaned.some(name => !name)) return 'Enter a name or remove the empty row.'
  if (cleaned.some(name => name.length > OTHER_DESCRIPTION_MAX_LENGTH))
    return `Each description must be at most ${OTHER_DESCRIPTION_MAX_LENGTH} characters.`
  const lowered = cleaned.map(name => name.toLowerCase())
  if (new Set(lowered).size !== lowered.length) return 'Enter a different name for each description.'
  return null
}

export const cleanOtherDescriptions = (names: readonly string[]) => names.map(normalize)
