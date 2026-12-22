import assert from 'node:assert/strict'
import { test } from 'node:test'

import { createRenderQueue } from '../src/_workspace/pages/merge-pdf/renderQueue'

const deferred = () => {
  let resolve!: () => void, reject!: (error: Error) => void
  const promise = new Promise<void>((done, fail) => ((resolve = done), (reject = fail)))
  return { promise, resolve, reject }
}

test('zoom renders never overlap, even when the previous render is cancelled', async () => {
  const enqueue = createRenderQueue()
  const events: string[] = []
  const first = deferred()
  const one = enqueue(async () => {
    events.push('start 1')
    await first.promise
    events.push('end 1')
  })
  const two = enqueue(async () => {
    events.push('start 2')
    return 2
  })
  await new Promise(resolve => setTimeout(resolve, 10))
  // งานที่ 2 ต้องรอ ถึงงานแรกจะถูกยกเลิก (reject) ก็ตาม
  assert.deepEqual(events, ['start 1'])
  first.reject(new Error('RenderingCancelledException'))
  await assert.rejects(one)
  assert.equal(await two, 2)
  assert.deepEqual(events, ['start 1', 'start 2'])
})

test('render queue runs jobs in order after a failure and with no jobs pending', async () => {
  const enqueue = createRenderQueue()
  const order: number[] = []
  await Promise.allSettled([
    enqueue(async () => order.push(1)),
    enqueue(async () => {
      throw new Error('render failed')
    }),
    enqueue(async () => order.push(3))
  ])
  assert.deepEqual(order, [1, 3])
  assert.equal(await enqueue(async () => 'later'), 'later')
})
