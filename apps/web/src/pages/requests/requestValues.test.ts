import { describe, expect, it } from 'vitest'
import { createSeed } from '../../data/seed'
import {
  checkRequest,
  emptyRequestForm,
  moveStart,
  readMoment,
  type RequestFormValues,
  toMomentInput,
} from './requestValues'

const NOW = '2026-12-21T09:30:00.000Z'
const BERLIN = 'Europe/Berlin'
const { assets, reservations } = createSeed(NOW)

const VALUES: RequestFormValues = {
  assetId: 'ld-03',
  customerId: 'nordbau-customer-bauer-s-hne-tiefbau',
  jobId: 'nordbau-job-darmstadt',
  start: '2027-02-01T07:00',
  end: '2027-02-03T07:00',
}

function check(changes: Partial<RequestFormValues>) {
  const values = { ...VALUES, ...changes }
  const asset = assets.find(({ id }) => id === values.assetId)
  return checkRequest(values, asset, { reservations, timeZone: BERLIN, now: NOW })
}

describe('reading times', () => {
  it('uses the time zone of the company', () => {
    expect(readMoment('2027-02-01T07:00', BERLIN)).toBe('2027-02-01T06:00:00.000Z')
    expect(readMoment('2027-07-01T07:00', BERLIN)).toBe('2027-07-01T05:00:00.000Z')
    expect(toMomentInput('2027-02-01T06:00:00.000Z', BERLIN)).toBe('2027-02-01T07:00')
  })

  it('gives nothing while the date is not complete', () => {
    for (const text of ['', '2027-02', '2027-02-30T07:00', '2027-02-01']) {
      expect(readMoment(text, BERLIN)).toBeNull()
    }
  })

  it('starts with one day from tomorrow', () => {
    expect(emptyRequestForm(NOW, BERLIN)).toMatchObject({
      start: '2026-12-22T07:00',
      end: '2026-12-23T07:00',
    })
  })
})

describe('moving the start', () => {
  const move = (start: string) => moveStart(VALUES, start, BERLIN).end

  it('leaves the end alone while it is still later', () => {
    expect(move('2027-02-02T07:00')).toBe('2027-02-03T07:00')
  })

  it('moves the end along when the start would pass it', () => {
    expect(move('2027-02-03T07:00')).toBe('2027-02-05T07:00')
    expect(move('2027-03-10T12:00')).toBe('2027-03-12T12:00')
  })

  it('waits until the new start is complete', () => {
    expect(move('')).toBe('2027-02-03T07:00')
  })
})

describe('checking a request', () => {
  it('accepts a complete request for a free asset', () => {
    expect(check({})).toEqual({
      period: { startAt: '2027-02-01T06:00:00.000Z', endAt: '2027-02-03T06:00:00.000Z' },
      problem: null,
      input: {
        assetId: 'ld-03',
        customerId: VALUES.customerId,
        jobId: VALUES.jobId,
        startAt: '2027-02-01T06:00:00.000Z',
        endAt: '2027-02-03T06:00:00.000Z',
      },
    })
  })

  it('finds no problem but accepts nothing before a job is chosen', () => {
    expect(check({ jobId: '' })).toMatchObject({ problem: null, input: null })
  })

  it.each([
    [
      'the end is not after the start',
      { end: '2027-02-01T07:00' },
      'The end must be at least 1 hour after the start.',
    ],
    [
      'the start is over',
      { start: '2026-12-20T07:00' },
      'The start cannot be in the past.',
    ],
    [
      'a time is not a whole hour',
      { start: '2027-02-01T07:30' },
      'Start and end must be on whole hours.',
    ],
    [
      'the asset is booked',
      { assetId: 'ex-12', start: '2026-12-24T07:00', end: '2026-12-26T07:00' },
      'EX-12 is already booked 18–24 Dec',
    ],
  ])('refuses a request when %s', (_, changes, problem) => {
    expect(check(changes)).toMatchObject({ problem, input: null })
  })
})
