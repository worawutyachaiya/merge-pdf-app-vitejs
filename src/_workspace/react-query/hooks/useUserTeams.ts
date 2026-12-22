import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import UserTeamServices from '@/_workspace/services/user-teams/UserTeamServices'

export const PREFIX_QUERY_KEY = 'USER_TEAMS'

export const useUserTeams = (enabled = true) =>
  useQuery({
    queryKey: [PREFIX_QUERY_KEY],
    queryFn: UserTeamServices.members,
    enabled,
    staleTime: 0,
    gcTime: 0,
    retry: false
  })

export const useMyTeam = (employeeCode: string) =>
  useQuery({
    queryKey: [PREFIX_QUERY_KEY, 'mine', employeeCode],
    queryFn: () => UserTeamServices.mine(employeeCode),
    enabled: employeeCode.length > 0,
    staleTime: 0,
    gcTime: 0,
    retry: false
  })

export const useSaveUserTeams = (onError: (error: Error) => void) => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: UserTeamServices.save,
    onSuccess: response => {
      if (response.data.Status) void queryClient.invalidateQueries({ queryKey: [PREFIX_QUERY_KEY] })
    },
    onError
  })
}
