export const USER_TEAMS = ['IMPORT', 'EXPORT', 'BOTH'] as const
export type UserTeam = (typeof USER_TEAMS)[number]

export interface UserTeamMember {
  employeeCode: string
  name: string
  team: UserTeam | null
}
