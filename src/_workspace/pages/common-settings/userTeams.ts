import { USER_TEAMS, type UserTeam, type UserTeamMember } from '../../types/user-teams/UserTeam'

export const IMPORT_LANDING_PATH = '/merge-pdf'
export const EXPORT_LANDING_PATH = '/export-control/combination'

// UAT ข้อ 11: ทีม Export ไปหน้า Oversea; BOTH/ยังไม่กำหนด/โหลดไม่ได้ ใช้หน้า Import เหมือนเดิมเพื่อไม่ให้ใครติดหน้าเปล่า
export const landingPath = (team: unknown): string => (team === 'EXPORT' ? EXPORT_LANDING_PATH : IMPORT_LANDING_PATH)

export const parseTeam = (value: unknown): UserTeam | null =>
  typeof value === 'string' && (USER_TEAMS as readonly string[]).includes(value) ? (value as UserTeam) : null

export const teamLabel = (team: UserTeam | null): string =>
  team === 'IMPORT' ? 'Import' : team === 'EXPORT' ? 'Export' : team === 'BOTH' ? 'Import & Export' : 'Not set'

export type TeamDraft = Record<string, UserTeam | null>

export const draftOf = (members: readonly UserTeamMember[]): TeamDraft =>
  Object.fromEntries(members.map(member => [member.employeeCode, member.team]))

export const changedCount = (members: readonly UserTeamMember[], draft: TeamDraft): number =>
  members.filter(member => (draft[member.employeeCode] ?? null) !== member.team).length

// ส่งทุกคนในหน้า เพราะฝั่ง API แทนที่ชุดเดิมทั้งหมด ถ้าส่งเฉพาะที่เปลี่ยน คนอื่นจะถูกล้างทีม
export const savePayload = (members: readonly UserTeamMember[], draft: TeamDraft) =>
  members.map(member => ({ employeeCode: member.employeeCode, team: draft[member.employeeCode] ?? null }))

export interface MemberOption {
  employeeCode: string
  label: string
}

// UAT ข้อ 12: รูปแบบที่ user ขอ เช่น S226-Butsakorn S. (ชื่อ + อักษรแรกของนามสกุล)
export const memberLabel = (employeeCode: string, name: string): string => {
  const words = name.trim().split(/\s+/).filter(Boolean)
  if (!words.length) return employeeCode
  const surname = words.length > 1 ? ` ${words[words.length - 1].charAt(0).toUpperCase()}.` : ''
  return `${employeeCode}-${words[0]}${surname}`
}

// UAT ข้อ 12: เฉพาะทีม Export (ไม่รวม Import & Export) ตามที่ user เลือก
export const exportMemberOptions = (members: readonly UserTeamMember[]): MemberOption[] =>
  members
    .filter(member => member.team === 'EXPORT')
    .map(member => ({ employeeCode: member.employeeCode, label: memberLabel(member.employeeCode, member.name) }))

// ค่าที่ค้นหาเก็บเป็นรหัสพนักงาน เพราะ CREATE_BY/UPDATE_BY ในฐานข้อมูลเก็บรหัส ไม่ใช่ชื่อ
export const filterInputText = (value: string, options: readonly MemberOption[]): string =>
  options.find(option => option.employeeCode === value)?.label ?? value

export const filterValueFromInput = (text: string, options: readonly MemberOption[]): string =>
  options.find(option => option.label === text.trim())?.employeeCode ?? text
