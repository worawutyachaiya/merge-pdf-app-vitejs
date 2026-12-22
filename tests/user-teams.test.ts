import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { VerticalMenuDataType } from '../src/types/menuTypes'
import { filterMenuByPermission } from '../src/_workspace/navigation/filterMenuByPermission'
import {
  EXPORT_LANDING_PATH,
  IMPORT_LANDING_PATH,
  changedCount,
  draftOf,
  exportMemberOptions,
  filterInputText,
  filterValueFromInput,
  memberLabel,
  landingPath,
  parseTeam,
  savePayload,
  teamLabel
} from '../src/_workspace/pages/common-settings/userTeams'
import type { UserTeamMember } from '../src/_workspace/types/user-teams/UserTeam'

// พนักงานสมมติ
const members: UserTeamMember[] = [
  { employeeCode: 'T0001', name: 'Alpha Test', team: 'IMPORT' },
  { employeeCode: 'T0002', name: 'Bravo Sample', team: null },
  { employeeCode: 'T0003', name: 'Charlie Demo', team: 'EXPORT' }
]

test('UAT 11: Export staff land on Oversea; everyone else keeps the Import page', () => {
  assert.equal(EXPORT_LANDING_PATH, '/export-control/combination')
  assert.equal(landingPath('EXPORT'), EXPORT_LANDING_PATH)
  for (const team of ['IMPORT', 'BOTH', null, undefined, '', 'export', 'OTHER', 1])
    assert.equal(landingPath(team), IMPORT_LANDING_PATH)
})

test('parseTeam accepts only the three teams and treats anything else as not set', () => {
  assert.equal(parseTeam('IMPORT'), 'IMPORT')
  assert.equal(parseTeam('EXPORT'), 'EXPORT')
  assert.equal(parseTeam('BOTH'), 'BOTH')
  for (const value of ['', 'import', ' EXPORT', null, undefined, 0]) assert.equal(parseTeam(value), null)
  assert.deepEqual(
    [null, 'IMPORT', 'EXPORT', 'BOTH'].map(t => teamLabel(t as never)),
    ['Not set', 'Import', 'Export', 'Import & Export']
  )
})

test('saving sends every employee, including cleared ones, because the API replaces the whole list', () => {
  const draft = { ...draftOf(members), T0001: null, T0002: 'BOTH' as const }
  assert.equal(changedCount(members, draftOf(members)), 0)
  assert.equal(changedCount(members, draft), 2)
  assert.deepEqual(savePayload(members, draft), [
    { employeeCode: 'T0001', team: null },
    { employeeCode: 'T0002', team: 'BOTH' },
    { employeeCode: 'T0003', team: 'EXPORT' }
  ])
  // คนที่ไม่มีใน draft ถือว่าไม่ได้กำหนด
  assert.deepEqual(
    savePayload(members, {}),
    members.map(m => ({ employeeCode: m.employeeCode, team: null }))
  )
  assert.deepEqual(savePayload([], {}), [])
})

test('Common Settings menu (808) shows only with its permission', () => {
  const menu = [
    { label: 'Common', isSection: true, children: [] },
    { id: 797, label: 'General Documents', href: '/general-documents' },
    { id: 808, label: 'Common Settings', href: '/common-settings' }
  ] as unknown as VerticalMenuDataType[]
  const labels = (items: VerticalMenuDataType[]) => items.map(item => item.label)
  assert.deepEqual(labels(filterMenuByPermission(menu, [{ id: 797 }])), ['Common', 'General Documents'])
  assert.deepEqual(labels(filterMenuByPermission(menu, [{ id: 808 }])), ['Common', 'Common Settings'])
})

test('UAT 12: member label is code, first name and surname initial', () => {
  assert.equal(memberLabel('T0001', 'Alpha Test'), 'T0001-Alpha T.')
  assert.equal(memberLabel('T0002', '  bravo   middle  sample '), 'T0002-bravo S.')
  assert.equal(memberLabel('T0003', 'Charlie'), 'T0003-Charlie')
  assert.equal(memberLabel('T0004', '   '), 'T0004')
  assert.equal(memberLabel('T0005', ''), 'T0005')
})

test('UAT 12: Created/Updated By choices list only the Export team', () => {
  const all: UserTeamMember[] = [...members, { employeeCode: 'T0004', name: 'Delta Both', team: 'BOTH' }]
  assert.deepEqual(exportMemberOptions(all), [{ employeeCode: 'T0003', label: 'T0003-Charlie D.' }])
  assert.deepEqual(exportMemberOptions([]), [])
})

test('UAT 12: the filter keeps the employee code but shows the label; typed text stays as typed', () => {
  const options = exportMemberOptions(members)
  assert.equal(filterInputText('T0003', options), 'T0003-Charlie D.')
  assert.equal(filterInputText('', options), '')
  assert.equal(filterInputText('X9999', options), 'X9999')
  assert.equal(filterValueFromInput('T0003-Charlie D.', options), 'T0003')
  assert.equal(filterValueFromInput(' T0003-Charlie D. ', options), 'T0003')
  // พิมพ์เองหรือคนนอกรายการ ส่งไปค้นหาตามที่พิมพ์
  assert.equal(filterValueFromInput('X9999', options), 'X9999')
  assert.equal(filterValueFromInput('T0003-Char', options), 'T0003-Char')
  assert.equal(filterValueFromInput('', options), '')
  assert.equal(filterValueFromInput('T0003-Charlie D.', []), 'T0003-Charlie D.')
})
