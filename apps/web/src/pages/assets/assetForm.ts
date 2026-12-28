import { assetErrors, type AssetField, type AssetInput, type FieldErrors } from '../../domain/assets'
import { parseMoney, toMoneyInput } from '../../domain/money'
import { RATE_UNITS } from '../../domain/pricing'
import type {
  Acquisition,
  AcquisitionType,
  AppData,
  Asset,
  Cents,
  LocalDate,
  RateUnit,
} from '../../domain/types'

/** The form as text, exactly as typed. Switching the acquisition type keeps what was entered. */
export interface AssetFormValues {
  number: string
  name: string
  typeId: string
  makeModel: string
  /** One field in the design: "2025 · SN-994120". */
  yearAndSerial: string
  notes: string
  acquisition: AcquisitionType
  price: string
  purchaseDate: LocalDate
  downPayment: string
  alreadyPaid: string
  monthlyPayment: string
  firstPaymentDate: LocalDate
  lastPaymentDate: LocalDate
  leaseEndDate: LocalDate
  buyout: string
  rates: Record<RateUnit, string>
}

export type AssetFormErrors = FieldErrors<AssetField | RateUnit>

export function emptyAssetForm(typeId: string, today: LocalDate): AssetFormValues {
  return {
    number: '',
    name: '',
    typeId,
    makeModel: '',
    yearAndSerial: '',
    notes: '',
    acquisition: 'purchase',
    price: '',
    purchaseDate: today,
    downPayment: '',
    alreadyPaid: '',
    monthlyPayment: '',
    firstPaymentDate: '',
    lastPaymentDate: '',
    leaseEndDate: '',
    buyout: '',
    rates: { hourly: '', daily: '', weekly: '', block28: '' },
  }
}

export function assetToForm(asset: Asset): AssetFormValues {
  const { acquisition, rates } = asset
  const form: AssetFormValues = {
    ...emptyAssetForm(asset.typeId, ''),
    number: asset.number,
    name: asset.name,
    makeModel: asset.makeModel,
    yearAndSerial: [asset.year, asset.serial].filter(Boolean).join(' · '),
    notes: asset.notes,
    acquisition: acquisition.type,
    rates: {
      hourly: toMoneyInput(rates.hourly),
      daily: toMoneyInput(rates.daily),
      weekly: toMoneyInput(rates.weekly),
      block28: toMoneyInput(rates.block28),
    },
  }
  switch (acquisition.type) {
    case 'purchase':
      return {
        ...form,
        price: toMoneyInput(acquisition.priceCents),
        purchaseDate: acquisition.date,
      }
    case 'financed':
      return {
        ...form,
        downPayment: toMoneyInput(acquisition.downPaymentCents),
        alreadyPaid: toMoneyInput(acquisition.alreadyPaidCents),
        monthlyPayment: toMoneyInput(acquisition.monthlyPaymentCents),
        firstPaymentDate: acquisition.firstPaymentDate,
        lastPaymentDate: acquisition.lastPaymentDate,
      }
    case 'lease':
      return {
        ...form,
        alreadyPaid: toMoneyInput(acquisition.alreadyPaidCents),
        monthlyPayment: toMoneyInput(acquisition.monthlyPaymentCents),
        firstPaymentDate: acquisition.firstPaymentDate,
        leaseEndDate: acquisition.endDate,
        buyout: toMoneyInput(acquisition.buyoutCents),
      }
  }
}

const NOT_AN_AMOUNT = 'Enter an amount such as 2,450.00.'

/** Turns the text into an asset. Errors are about text that could not be read at all. */
function readAssetForm(form: AssetFormValues): {
  input: AssetInput
  errors: AssetFormErrors
} {
  const errors: AssetFormErrors = {}
  const read = (text: string, field: AssetField | RateUnit): Cents | null => {
    if (!text.trim()) return null
    const cents = parseMoney(text)
    if (cents === null) errors[field] = NOT_AN_AMOUNT
    return cents
  }

  const acquisition = ((): Acquisition => {
    switch (form.acquisition) {
      case 'purchase':
        if (!form.price.trim()) errors.priceCents = 'Enter the purchase price.'
        return {
          type: 'purchase',
          priceCents: read(form.price, 'priceCents') ?? 0,
          date: form.purchaseDate,
        }
      case 'financed':
        return {
          type: 'financed',
          downPaymentCents: read(form.downPayment, 'downPaymentCents') ?? 0,
          alreadyPaidCents: read(form.alreadyPaid, 'alreadyPaidCents') ?? 0,
          monthlyPaymentCents: read(form.monthlyPayment, 'monthlyPaymentCents') ?? 0,
          firstPaymentDate: form.firstPaymentDate,
          lastPaymentDate: form.lastPaymentDate,
        }
      case 'lease':
        return {
          type: 'lease',
          alreadyPaidCents: read(form.alreadyPaid, 'alreadyPaidCents') ?? 0,
          monthlyPaymentCents: read(form.monthlyPayment, 'monthlyPaymentCents') ?? 0,
          firstPaymentDate: form.firstPaymentDate,
          endDate: form.leaseEndDate,
          buyoutCents: read(form.buyout, 'buyoutCents'),
        }
    }
  })()

  const { number, name, typeId, makeModel, notes, rates } = form
  return {
    input: {
      number,
      name,
      typeId,
      makeModel,
      ...readYearAndSerial(form.yearAndSerial),
      notes,
      acquisition,
      rates: {
        hourly: read(rates.hourly, 'hourly'),
        daily: read(rates.daily, 'daily'),
        weekly: read(rates.weekly, 'weekly'),
        block28: read(rates.block28, 'block28'),
      },
    },
    errors,
  }
}

/** Reads the form and checks it against the rules. It can be saved when there are no errors. */
export function checkAssetForm(
  form: AssetFormValues,
  data: AppData,
  companyId: string,
  assetId?: string,
): { input: AssetInput; errors: AssetFormErrors } {
  const { input, errors } = readAssetForm(form)
  const broken = assetErrors(data, companyId, input, assetId)
  // A rate that cannot be read has its own message already.
  if (RATE_UNITS.some((unit) => errors[unit])) delete broken.rates
  return { input, errors: { ...broken, ...errors } }
}

/** Reads "2025 · SN-994120", "2025, SN-994120", "2025" or just "SN-994120". */
export function readYearAndSerial(text: string): { year: number | null; serial: string } {
  const [, year, serial] = /^((?:19|20)\d{2})(?:\s*[·,;/|]\s*|\s+|$)(.*)$/.exec(text.trim()) ?? []
  return year ? { year: Number(year), serial: serial.trim() } : { year: null, serial: text.trim() }
}
