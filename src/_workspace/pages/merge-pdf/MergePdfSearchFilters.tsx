import { useState } from 'react'

import {
  Button,
  Card,
  CardContent,
  CardHeader,
  Collapse,
  Grid,
  IconButton,
  Checkbox,
  FormControlLabel,
  Divider,
  Typography,
  Box
} from '@mui/material'
import classNames from 'classnames'
import { Controller, useFormContext } from 'react-hook-form'

import { useDxContext } from '@/_template/DxContextProvider'
import CustomTextField from '@/components/mui/TextField'
import SelectCustom from '@/components/react-select/SelectCustom'
import AppReactDatepicker from '@/libs/styles/AppReactDatepicker'

import { declarationStatusOptions, mergePdfStatusOptions, type MergePdfListValues } from './validationSchema'

import { useDocumentWorkflow } from './DocumentWorkflowContext'
import { initialDateRangeOpen } from './dateRangeFilters'
import TeamMemberFilterField from './TeamMemberFilterField'
import { useUserTeams } from '@/_workspace/react-query/hooks/useUserTeams'
import { exportMemberOptions } from '@/_workspace/pages/common-settings/userTeams'

interface Props {
  onSearch: (filters: MergePdfListValues['searchFilters']) => void
}

const MergePdfSearchFilters = ({ onSearch }: Props) => {
  const { isGeneral, isExport, isExportFamily } = useDocumentWorkflow()
  const [collapse, setCollapse] = useState(false)
  const { control, getValues, handleSubmit, setValue } = useFormContext<MergePdfListValues>()

  const [dateRangeOpen, setDateRangeOpen] = useState(() =>
    initialDateRangeOpen(isExportFamily, getValues('searchFilters'))
  )
  const { setIsEnableFetching, setPagination } = useDxContext()
  // โหลดรายชื่อเฉพาะเมนู Export ถ้าโหลดไม่ได้ก็ยังพิมพ์รหัสเองได้
  const teamQuery = useUserTeams(isExportFamily)
  const exportMembers = exportMemberOptions(teamQuery.data?.data.Status ? teamQuery.data.data.ResultOnDb : [])
  const search = () => {
    onSearch(getValues('searchFilters'))
    setPagination({ pageIndex: 0, pageSize: getValues('searchResults.pageSize') ?? 10 })
    setIsEnableFetching(true)
  }

  const clear = () => {
    setValue(
      'searchFilters',
      {
        documentName: '',
        hawb: '',
        status: null,
        includingCancelled: false,
        createdBy: '',
        createDateFrom: null,
        createDateTo: null,
        updatedBy: '',
        updateDateFrom: null,
        updateDateTo: null,
        merNo: '',
        declarationNo: '',
        declarationStatus: null,
        invoiceDateFrom: null,
        invoiceDateTo: null
      },
      { shouldValidate: true }
    )
    search()
  }

  return (
    <Card style={{ overflow: 'visible', zIndex: 4 }}>
      <CardHeader
        title='Search filters'
        titleTypographyProps={{ variant: 'h5' }}
        action={
          <IconButton size='small' aria-label='collapse' onClick={() => setCollapse(value => !value)}>
            <i className={classNames(collapse ? 'tabler-chevron-down' : 'tabler-chevron-up', 'text-xl')} />
          </IconButton>
        }
      />
      <Collapse in={!collapse}>
        <CardContent component='form' onSubmit={handleSubmit(search)}>
          <Grid container spacing={4}>
            <Grid size={12}>
              <Divider textAlign='left'>
                <Typography variant='body2' color='primary' sx={{ color: 'var(--primary-color)' }}>
                  Document
                </Typography>
              </Divider>
            </Grid>
            <Grid size={{ xs: 12, sm: isGeneral ? 6 : 3 }}>
              <Controller
                name='searchFilters.documentName'
                control={control}
                render={({ field }) => (
                  <CustomTextField
                    {...field}
                    fullWidth
                    label={isExport ? 'Index or Invoice' : 'Document Name'}
                    placeholder='Enter ...'
                    autoComplete='off'
                  />
                )}
              />
            </Grid>
            {!isGeneral && (
              <Grid size={{ xs: 12, sm: 3 }}>
                <Controller
                  name='searchFilters.hawb'
                  control={control}
                  render={({ field }) => (
                    <CustomTextField
                      {...field}
                      fullWidth
                      label='HAWB'
                      placeholder='Enter ...'
                      autoComplete='off'
                      inputProps={{ maxLength: 1000 }}
                    />
                  )}
                />
              </Grid>
            )}
            <Grid size={{ xs: 12, sm: 3 }}>
              <Controller
                name='searchFilters.status'
                control={control}
                render={({ field }) => (
                  <SelectCustom
                    {...field}
                    isClearable
                    label='Status'
                    options={mergePdfStatusOptions}
                    placeholder='Select ...'
                    classNamePrefix='select'
                  />
                )}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 3 }} sx={{ display: 'flex', alignItems: 'flex-end' }}>
              <Controller
                name='searchFilters.includingCancelled'
                control={control}
                render={({ field: { value, ...field } }) => (
                  <FormControlLabel
                    control={<Checkbox {...field} checked={!!value} color='warning' />}
                    label='Including Cancelled'
                  />
                )}
              />
            </Grid>
            {isExport && (
              <>
                <Grid size={{ xs: 12, sm: 2 }}>
                  <Controller
                    name='searchFilters.merNo'
                    control={control}
                    render={({ field }) => (
                      <CustomTextField
                        {...field}
                        fullWidth
                        label='MER No.'
                        placeholder='Enter ...'
                        autoComplete='off'
                        inputProps={{ maxLength: 255 }}
                      />
                    )}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 2 }}>
                  <Controller
                    name='searchFilters.declarationNo'
                    control={control}
                    render={({ field }) => (
                      <CustomTextField
                        {...field}
                        fullWidth
                        label='เลขที่ใบขน'
                        placeholder='Enter ...'
                        autoComplete='off'
                        inputProps={{ maxLength: 255 }}
                      />
                    )}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 2 }}>
                  <Controller
                    name='searchFilters.declarationStatus'
                    control={control}
                    render={({ field }) => (
                      <SelectCustom
                        {...field}
                        isClearable
                        label='สถานะเลขที่ใบขน'
                        options={declarationStatusOptions}
                        placeholder='Select ...'
                        classNamePrefix='select'
                      />
                    )}
                  />
                </Grid>
                {(['From', 'To'] as const).map(bound => {
                  const fieldName = bound === 'From' ? 'invoiceDateFrom' : 'invoiceDateTo'
                  const otherFieldName = bound === 'From' ? 'invoiceDateTo' : 'invoiceDateFrom'

                  return (
                    <Grid key={fieldName} size={{ xs: 12, sm: 3 }}>
                      <Controller
                        name={`searchFilters.${fieldName}`}
                        control={control}
                        render={({ field: { value, onChange, ...field } }) => (
                          <AppReactDatepicker
                            {...field}
                            id={`merge-pdf-${fieldName}`}
                            selected={value}
                            onChange={(date: Date | null) => {
                              const otherDate = getValues(`searchFilters.${otherFieldName}`)
                              if (date && otherDate && (bound === 'From' ? date > otherDate : date < otherDate)) {
                                setValue(`searchFilters.${otherFieldName}`, null, {
                                  shouldDirty: true,
                                  shouldValidate: true
                                })
                              }
                              onChange(date)
                            }}
                            isClearable
                            showMonthDropdown
                            showYearDropdown
                            dropdownMode='select'
                            dateFormat='yyyy-MMM-dd'
                            placeholderText='Select ...'
                            customInput={<CustomTextField fullWidth label={`Invoice Date [${bound}]`} />}
                          />
                        )}
                      />
                    </Grid>
                  )
                })}
              </>
            )}
            <Grid size={12}>
              <Divider textAlign='left'>
                {isExportFamily ? (
                  <Button
                    size='small'
                    variant='text'
                    aria-expanded={dateRangeOpen}
                    aria-controls='merge-pdf-date-range'
                    onClick={() => setDateRangeOpen(value => !value)}
                    endIcon={<i className={classNames(dateRangeOpen ? 'tabler-chevron-up' : 'tabler-chevron-down')} />}
                    sx={{ color: 'var(--primary-color)', textTransform: 'none', px: 1 }}
                  >
                    Date range
                  </Button>
                ) : (
                  <Typography variant='body2' color='primary' sx={{ color: 'var(--primary-color)' }}>
                    Date range
                  </Typography>
                )}
              </Divider>
            </Grid>
            <Grid size={12}>
              <Collapse in={dateRangeOpen} id='merge-pdf-date-range'>
                <Grid container spacing={4}>
                  {(
                    [
                      {
                        title: 'Created',
                        by: 'createdBy',
                        from: 'createDateFrom',
                        to: 'createDateTo'
                      },
                      {
                        title: 'Updated',
                        by: 'updatedBy',
                        from: 'updateDateFrom',
                        to: 'updateDateTo'
                      }
                    ] as const
                  ).map(group => (
                    <Grid key={group.title} size={{ xs: 12, lg: 6 }}>
                      <Box
                        sx={{ border: '1px solid var(--mui-palette-divider)', borderRadius: 1, p: 3, height: '100%' }}
                      >
                        <Typography variant='body2' sx={{ mb: 3 }}>
                          {group.title}
                        </Typography>
                        <Grid container spacing={3}>
                          <Grid size={{ xs: 12, sm: 4 }}>
                            <Controller
                              name={`searchFilters.${group.by}`}
                              control={control}
                              render={({ field }) =>
                                isExportFamily ? (
                                  <TeamMemberFilterField
                                    label={`${group.title} By`}
                                    value={field.value ?? ''}
                                    options={exportMembers}
                                    onChange={field.onChange}
                                  />
                                ) : (
                                  <CustomTextField
                                    {...field}
                                    fullWidth
                                    label={`${group.title} By`}
                                    placeholder='Enter ...'
                                    autoComplete='off'
                                  />
                                )
                              }
                            />
                          </Grid>
                          {(['From', 'To'] as const).map(bound => {
                            const fieldName = group[bound === 'From' ? 'from' : 'to']
                            const otherFieldName = group[bound === 'From' ? 'to' : 'from']

                            return (
                              <Grid key={fieldName} size={{ xs: 12, sm: 4 }}>
                                <Controller
                                  name={`searchFilters.${fieldName}`}
                                  control={control}
                                  render={({ field: { value, onChange, ...field } }) => (
                                    <AppReactDatepicker
                                      {...field}
                                      id={`merge-pdf-${fieldName}`}
                                      selected={value}
                                      onChange={(date: Date | null) => {
                                        if (!date) {
                                          onChange(null)
                                          if (bound === 'From') {
                                            setValue(`searchFilters.${otherFieldName}`, null, {
                                              shouldDirty: true,
                                              shouldValidate: true
                                            })
                                          }
                                          return
                                        }
                                        const nextDate = new Date(date)
                                        if (!value)
                                          nextDate.setHours(bound === 'From' ? 8 : 20, bound === 'From' ? 0 : 30, 0, 0)
                                        const otherDate = getValues(`searchFilters.${otherFieldName}`)
                                        if (
                                          otherDate &&
                                          (bound === 'From' ? nextDate > otherDate : nextDate < otherDate)
                                        ) {
                                          setValue(`searchFilters.${otherFieldName}`, null, {
                                            shouldDirty: true,
                                            shouldValidate: true
                                          })
                                        }
                                        onChange(nextDate)
                                      }}
                                      isClearable
                                      showTimeSelect
                                      timeFormat='HH:mm'
                                      timeIntervals={15}
                                      showMonthDropdown
                                      showYearDropdown
                                      dropdownMode='select'
                                      dateFormat='yyyy-MMM-dd HH:mm'
                                      placeholderText='Select ...'
                                      customInput={
                                        <CustomTextField fullWidth label={`${group.title} Date [${bound}]`} />
                                      }
                                    />
                                  )}
                                />
                              </Grid>
                            )
                          })}
                        </Grid>
                      </Box>
                    </Grid>
                  ))}
                </Grid>
              </Collapse>
            </Grid>
            <Grid className='flex gap-4' size={12}>
              <Button variant='contained' type='submit'>
                Search
              </Button>
              <Button variant='tonal' color='secondary' type='button' onClick={clear}>
                Clear
              </Button>
            </Grid>
          </Grid>
        </CardContent>
      </Collapse>
    </Card>
  )
}

export default MergePdfSearchFilters
