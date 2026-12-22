import { Autocomplete } from '@mui/material'

import CustomTextField from '@/components/mui/TextField'
import { filterInputText, filterValueFromInput, type MemberOption } from '@/_workspace/pages/common-settings/userTeams'

interface Props {
  label: string
  value: string
  options: readonly MemberOption[]
  onChange: (value: string) => void
}

// UAT ข้อ 12: เลือกสมาชิก Export ได้ แต่ยังพิมพ์รหัสเองได้ (freeSolo) เพื่อหาเอกสารของคนที่ลาออกหรือย้ายทีมแล้ว
const TeamMemberFilterField = ({ label, value, options, onChange }: Props) => (
  <Autocomplete
    freeSolo
    fullWidth
    options={options as MemberOption[]}
    getOptionLabel={option => (typeof option === 'string' ? option : option.label)}
    isOptionEqualToValue={(option, selected) =>
      typeof selected !== 'string' && option.employeeCode === selected.employeeCode
    }
    value={options.find(option => option.employeeCode === value) ?? (value || null)}
    inputValue={filterInputText(value, options)}
    onInputChange={(_, text, reason) => {
      // reset เกิดตอน MUI ซิงก์ค่าเอง ถ้ารับไว้จะทับรหัสด้วยข้อความที่แสดง
      if (reason !== 'reset') onChange(filterValueFromInput(text, options))
    }}
    onChange={(_, next) => onChange(next == null ? '' : typeof next === 'string' ? next : next.employeeCode)}
    renderInput={params => <CustomTextField {...params} label={label} placeholder='Choose or type ...' />}
  />
)

export default TeamMemberFilterField
