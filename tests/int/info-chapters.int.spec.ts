import { getPayload, Payload } from 'payload'
import config from '@/payload.config'

import { describe, it, beforeAll, afterAll, expect } from 'vitest'

// The chapter hook moves its pages with raw SQL, outside Payload's own query
// builder. These tests catch a table named past the configured schema only
// when they run in one: `DATABASE_SCHEMA=cms pnpm test:int`, as deployed. In
// `public` a bare table name happens to resolve, which is how the bug that
// made every new chapter fail in production went unnoticed locally.

let payload: Payload
const suffix = Date.now().toString(36)
const created: { chapters: number[]; pages: number[] } = { chapters: [], pages: [] }

const content = {
  root: {
    type: 'root',
    children: [
      {
        type: 'paragraph',
        children: [{ type: 'text', text: 'Test', version: 1 }],
        version: 1,
      },
    ],
    direction: null,
    format: '',
    indent: 0,
    version: 1,
  },
}

describe('info chapters', () => {
  beforeAll(async () => {
    payload = await getPayload({ config: await config })
  })

  afterAll(async () => {
    for (const id of created.pages) await payload.delete({ collection: 'info-page', id })
    for (const id of created.chapters) await payload.delete({ collection: 'info-chapter', id })
  })

  it('creates a chapter', async () => {
    const chapter = await payload.create({
      collection: 'info-chapter',
      data: { name: `Kapitel ${suffix}`, slug: `kapitel-${suffix}`, order: 90 },
    })
    created.chapters.push(chapter.id)

    const found = await payload.findByID({ collection: 'info-chapter', id: chapter.id })
    expect(found.order).toBe(90)
  })

  it("moves its pages' position when the chapter is reordered", async () => {
    const chapter = await payload.create({
      collection: 'info-chapter',
      data: { name: `Flyttas ${suffix}`, slug: `flyttas-${suffix}`, order: 91 },
    })
    created.chapters.push(chapter.id)

    const page = await payload.create({
      collection: 'info-page',
      data: {
        title: `Sida ${suffix}`,
        slug: `sida-${suffix}`,
        chapter: chapter.id,
        order: 5,
        audience: 'publik',
        content,
      } as never,
    })
    created.pages.push(page.id)
    expect(page.position).toBe(91005)

    await payload.update({ collection: 'info-chapter', id: chapter.id, data: { order: 92 } })

    const moved = await payload.findByID({ collection: 'info-page', id: page.id, depth: 0 })
    expect(moved.position).toBe(92005)
  })
})
