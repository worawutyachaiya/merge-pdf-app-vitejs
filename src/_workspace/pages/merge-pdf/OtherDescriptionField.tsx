import { Autocomplete } from '@mui/material'

import CustomTextField from '@/components/mui/TextField'

interface Props {
  value: string
  options: readonly string[]
  disabled: boolean
  onChange: (value: string) => void
}

// UAT ข้อ 8: เลือกจากรายการใน Settings ได้ แต่ยังพิมพ์เองได้ (freeSolo) เพราะเอกสาร Other มีหลายแบบที่ไม่อยู่ในรายการ
const OtherDescriptionField = ({ value, options, disabled, onChange }: Props) => (
  <Autocomplete
    freeSolo
    fullWidth
    disabled={disabled}
    options={options as string[]}
    inputValue={value}
    value={value}
    onInputChange={(_, next, reason) => {
      // reset เกิดตอน MUI ซิงก์ค่าเอง ไม่ใช่ user พิมพ์ ถ้ารับไว้จะทับค่าที่กำลังแก้
      if (reason !== 'reset' || next !== value) onChange(next.slice(0, 1000))
    }}
    onChange={(_, next) => onChange(typeof next === 'string' ? next.slice(0, 1000) : '')}
    renderInput={params => (
      <CustomTextField
        {...params}
        label='Page description (optional)'
        placeholder='Choose or type ...'
        inputProps={{ ...params.inputProps, maxLength: 1000 }}
      />
    )}
  />
)

export default OtherDescriptionField
