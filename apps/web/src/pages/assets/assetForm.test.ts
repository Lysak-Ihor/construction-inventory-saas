import { describe, expect, it } from 'vitest'
import { createSeed } from '../../data/seed'
import { assetToForm, checkAssetForm, emptyAssetForm, readYearAndSerial } from './assetForm'

const data = createSeed('2026-12-21T09:30:00.000Z')
const form = {
  ...emptyAssetForm('nordbau-type-crane', '2026-12-21'),
  number: 'CR-99',
  name: 'Test crane',
  rates: { hourly: '', daily: '500', weekly: '', block28: '' },
}
const errorsOf = (changes: Partial<typeof form>) =>
  checkAssetForm({ ...form, ...changes }, data, 'nordbau').errors

describe('the asset form', () => {
  it.each(data.assets.map((asset) => [asset.number, asset] as const))(
    'saves %s unchanged when nothing was edited',
    (_, asset) => {
      const { input, errors } = checkAssetForm(assetToForm(asset), data, asset.companyId, asset.id)
      expect(errors).toEqual({})
      expect(asset).toMatchObject(input)
    },
  )

  it('says which amounts it cannot read', () => {
    const errors = errorsOf({
      acquisition: 'lease',
      monthlyPayment: 'about 2000',
      firstPaymentDate: '2027-01-01',
      leaseEndDate: '2028-01-01',
      rates: { hourly: '', daily: '5x0', weekly: '2.950,00', block28: '' },
    })
    expect(Object.keys(errors).sort()).toEqual(['daily', 'monthlyPaymentCents'])
  })

  it('asks for a purchase price, but accepts zero', () => {
    expect(errorsOf({})).toEqual({ priceCents: 'Enter the purchase price.' })
    expect(errorsOf({ price: '0' })).toEqual({})
  })

  it('asks for one rate only when none was typed', () => {
    const none = { hourly: '', daily: '', weekly: '', block28: '' }
    expect(errorsOf({ price: '1', rates: none })).toEqual({ rates: 'Enter at least one rate.' })
    expect(errorsOf({ price: '1', rates: { ...none, daily: 'x' } })).not.toHaveProperty('rates')
  })
})

describe('readYearAndSerial', () => {
  it.each([
    ['2025 · SN-994120', 2025, 'SN-994120'],
    ['2025, SN-994120', 2025, 'SN-994120'],
    ['2025 SN-994120', 2025, 'SN-994120'],
    ['2025', 2025, ''],
    ['SN-994120', null, 'SN-994120'],
    ['2025A77', null, '2025A77'],
    ['', null, ''],
  ])('reads "%s"', (text, year, serial) => {
    expect(readYearAndSerial(text)).toEqual({ year, serial })
  })
})
