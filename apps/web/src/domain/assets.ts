import { type Actor, findOwn, replaceById, requirePermission, RuleError, sameText } from './actor'
import { holdsAsset, openMaintenance } from './availability'
import { duePayments, nextDueDate, openingEntries } from './ledger'
import { addDays, localDate } from './time'
import type {
  Acquisition,
  AppData,
  Asset,
  Cents,
  Instant,
  LedgerEntry,
  LedgerLine,
  Rates,
} from './types'

export interface AssetInput {
  number: string
  name: string
  typeId: string
  makeModel: string
  year: number | null
  serial: string
  notes: string
  acquisition: Acquisition
  rates: Rates
}

export type AssetField =
  | 'number'
  | 'name'
  | 'typeId'
  | 'priceCents'
  | 'date'
  | 'downPaymentCents'
  | 'alreadyPaidCents'
  | 'monthlyPaymentCents'
  | 'firstPaymentDate'
  | 'lastPaymentDate'
  | 'endDate'
  | 'buyoutCents'
  | 'rates'

export type FieldErrors<Field extends string> = Partial<Record<Field, string>>

/** Checks a new or edited asset. An empty result means it can be saved. */
export function assetErrors(
  data: AppData,
  companyId: string,
  input: AssetInput,
  assetId?: string,
): FieldErrors<AssetField> {
  const errors: FieldErrors<AssetField> = {}
  if (!input.number.trim()) errors.number = 'Enter an asset number.'
  else {
    const taken = data.assets.some(
      (asset) =>
        asset.companyId === companyId &&
        asset.id !== assetId &&
        sameText(asset.number, input.number),
    )
    if (taken) errors.number = `${input.number.trim()} is already in use.`
  }
  if (!input.name.trim()) errors.name = 'Enter a name.'
  if (!data.assetTypes.some((type) => type.companyId === companyId && type.id === input.typeId)) {
    errors.typeId = 'Choose a type.'
  }
  const rates = Object.values(input.rates).filter((rate) => rate !== null)
  if (rates.length === 0) errors.rates = 'Enter at least one rate.'
  else if (rates.some((rate) => rate <= 0)) errors.rates = 'Rates must be more than zero.'

  return { ...errors, ...acquisitionErrors(input.acquisition) }
}

function acquisitionErrors(acquisition: Acquisition): FieldErrors<AssetField> {
  const errors: FieldErrors<AssetField> = {}
  if (acquisition.type === 'purchase') {
    if (acquisition.priceCents < 0) errors.priceCents = 'The price cannot be negative.'
    if (!acquisition.date) errors.date = 'Enter the purchase date.'
    return errors
  }

  if (acquisition.monthlyPaymentCents <= 0) {
    errors.monthlyPaymentCents = 'Enter the monthly payment.'
  }
  if (acquisition.alreadyPaidCents < 0) errors.alreadyPaidCents = 'This cannot be negative.'
  if (!acquisition.firstPaymentDate) errors.firstPaymentDate = 'Enter the first payment date.'

  if (acquisition.type === 'financed') {
    if (acquisition.downPaymentCents < 0) errors.downPaymentCents = 'This cannot be negative.'
    if (!acquisition.lastPaymentDate) errors.lastPaymentDate = 'Enter the last payment date.'
    else if (acquisition.lastPaymentDate < acquisition.firstPaymentDate) {
      errors.lastPaymentDate = 'This must be after the first payment.'
    }
    return errors
  }

  if (acquisition.buyoutCents !== null && acquisition.buyoutCents < 0) {
    errors.buyoutCents = 'This cannot be negative.'
  }
  if (!acquisition.endDate) errors.endDate = 'Enter the lease end date.'
  else if (acquisition.endDate < acquisition.firstPaymentDate) {
    errors.endDate = 'This must be after the first payment.'
  }
  return errors
}

function refuseErrors(errors: FieldErrors<string>): void {
  const [first] = Object.values(errors)
  if (first) throw new RuleError(first)
}

/** A readable id for a new asset's address, e.g. "ex-15". */
export function newAssetId(data: AppData, number: string): string {
  const slug =
    number
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'asset'
  // "create" is the address of the form, so it can never be an asset.
  const taken = new Set(['create', ...data.assets.map((asset) => asset.id)])
  if (!taken.has(slug)) return slug
  let suffix = 2
  while (taken.has(`${slug}-${suffix}`)) suffix++
  return `${slug}-${suffix}`
}

export function createAsset(data: AppData, actor: Actor, id: string, input: AssetInput): AppData {
  requirePermission(actor, 'assets.manage')
  refuseErrors(assetErrors(data, actor.companyId, input))
  const asset: Asset = {
    ...trimmed(input),
    id,
    companyId: actor.companyId,
    homeYard: '',
    nextPaymentDate: nextDueDate(input.acquisition, actor.today),
    maintenance: [],
    archivedAt: null,
  }
  let next: AppData = { ...data, assets: [...data.assets, asset] }
  for (const entry of openingEntries(input.acquisition, actor.today)) {
    next = addEntry(next, {
      ...entry,
      companyId: actor.companyId,
      assetId: id,
      source: 'acquisition',
      invoiceId: null,
      createdBy: actor.userId,
    })
  }
  return postDuePayments(next, actor.now)
}

export function updateAsset(
  data: AppData,
  actor: Actor,
  assetId: string,
  input: AssetInput,
): AppData {
  requirePermission(actor, 'assets.manage')
  const asset = findOwn(data.assets, assetId, actor)
  refuseErrors(assetErrors(data, actor.companyId, input, assetId))
  if (postedAmounts(asset.acquisition) !== postedAmounts(input.acquisition)) {
    throw new RuleError(
      'These costs are already in the ledger. Add a correcting entry to change them.',
    )
  }
  const lastPosted = data.ledger
    .filter((entry) => entry.assetId === assetId && entry.source === 'scheduled')
    .reduce((latest, entry) => (entry.date > latest ? entry.date : latest), '')
  const from = lastPosted >= actor.today ? addDays(lastPosted, 1) : actor.today
  const assets = replaceById(data.assets, assetId, {
    ...trimmed(input),
    nextPaymentDate: nextDueDate(input.acquisition, from),
  })
  return postDuePayments({ ...data, assets }, actor.now)
}

/** The parts of an acquisition that were posted to the ledger when the asset was added. */
function postedAmounts(acquisition: Acquisition): string {
  switch (acquisition.type) {
    case 'purchase':
      return `purchase ${acquisition.priceCents} ${acquisition.date}`
    case 'financed':
      return `financed ${acquisition.downPaymentCents} ${acquisition.alreadyPaidCents}`
    case 'lease':
      return `lease ${acquisition.alreadyPaidCents}`
  }
}

function trimmed(input: AssetInput): AssetInput {
  return {
    ...input,
    number: input.number.trim(),
    name: input.name.trim(),
    makeModel: input.makeModel.trim(),
    serial: input.serial.trim(),
    notes: input.notes.trim(),
  }
}

/** Why an asset cannot be archived or deleted now, or null when it can. */
export function archiveProblem(data: AppData, asset: Asset): string | null {
  const blocking = data.reservations.find(
    (reservation) => reservation.assetId === asset.id && holdsAsset(reservation),
  )
  if (!blocking) return null
  const state = blocking.state === 'on_site' ? 'On Site' : 'Reserved'
  return `Cannot delete or archive while reservation ${blocking.number} is ${state}`
}

/** An asset with any request, reservation, invoice or ledger entry is archived, never deleted. */
export function hasHistory(data: AppData, assetId: string): boolean {
  return [data.requests, data.reservations, data.invoices, data.ledger].some((records) =>
    records.some((record) => record.assetId === assetId),
  )
}

/** Archives an asset, or deletes it when nothing has ever been recorded against it. */
export function retireAsset(data: AppData, actor: Actor, assetId: string): AppData {
  requirePermission(actor, 'assets.manage')
  const asset = findOwn(data.assets, assetId, actor)
  if (asset.archivedAt) throw new RuleError(`${asset.number} is already archived.`)
  const problem = archiveProblem(data, asset)
  if (problem) throw new RuleError(`${problem}.`)
  if (!hasHistory(data, assetId)) {
    return { ...data, assets: data.assets.filter(({ id }) => id !== assetId) }
  }
  return { ...data, assets: replaceById(data.assets, assetId, { archivedAt: actor.now }) }
}

export function flagMaintenance(
  data: AppData,
  actor: Actor,
  assetId: string,
  note: string,
): AppData {
  requirePermission(actor, 'maintenance.set')
  const asset = findOwn(data.assets, assetId, actor)
  if (asset.archivedAt) throw new RuleError(`${asset.number} is archived.`)
  if (openMaintenance(asset)) throw new RuleError(`${asset.number} already needs maintenance.`)
  const maintenance = [
    ...asset.maintenance,
    { startAt: actor.now, endAt: null, note: note.trim() },
  ]
  return { ...data, assets: replaceById(data.assets, assetId, { maintenance }) }
}

export function clearMaintenance(data: AppData, actor: Actor, assetId: string): AppData {
  requirePermission(actor, 'maintenance.set')
  const asset = findOwn(data.assets, assetId, actor)
  const maintenance = asset.maintenance.map((period) =>
    period.endAt === null ? { ...period, endAt: actor.now } : period,
  )
  return { ...data, assets: replaceById(data.assets, assetId, { maintenance }) }
}

/** Ends a lease by buying the asset: the price is an expense and the asset becomes a purchase. */
export function buyOutLease(
  data: AppData,
  actor: Actor,
  assetId: string,
  priceCents: Cents,
): AppData {
  requirePermission(actor, 'assets.manage')
  const asset = findOwn(data.assets, assetId, actor)
  if (asset.acquisition.type !== 'lease') throw new RuleError(`${asset.number} is not leased.`)
  if (priceCents < 0) throw new RuleError('The price cannot be negative.')
  const assets = replaceById(data.assets, assetId, {
    acquisition: { type: 'purchase', priceCents, date: actor.today },
    nextPaymentDate: null,
  })
  return addEntry(
    { ...data, assets },
    {
      kind: 'expense',
      category: 'buyout',
      companyId: actor.companyId,
      assetId,
      date: actor.today,
      amountCents: priceCents,
      comment: 'Lease buyout',
      source: 'acquisition',
      invoiceId: null,
      createdBy: actor.userId,
    },
  )
}

export type ManualEntryInput = LedgerLine & { amountCents: Cents; comment: string }

export function addManualEntry(
  data: AppData,
  actor: Actor,
  assetId: string,
  input: ManualEntryInput,
): AppData {
  requirePermission(actor, 'assets.manage')
  findOwn(data.assets, assetId, actor)
  if (input.amountCents === 0) throw new RuleError('Enter an amount other than zero.')
  if (!input.comment.trim()) throw new RuleError('Enter a comment.')
  return addEntry(data, {
    ...input,
    comment: input.comment.trim(),
    companyId: actor.companyId,
    assetId,
    date: actor.today,
    source: 'manual',
    invoiceId: null,
    createdBy: actor.userId,
  })
}

type WithoutId<T> = T extends unknown ? Omit<T, 'id'> : never

/** The only way anything reaches the ledger. Nothing edits or deletes an entry. */
export function addEntry(data: AppData, entry: WithoutId<LedgerEntry>): AppData {
  return {
    ...data,
    nextId: data.nextId + 1,
    ledger: [...data.ledger, { ...entry, id: `entry-${data.nextId}` }],
  }
}

/** Posts every monthly payment that has come due since the last check, in every company. */
export function postDuePayments(data: AppData, now: Instant): AppData {
  let next = data
  for (const company of data.companies) {
    const today = localDate(now, company.timeZone)
    for (const asset of next.assets) {
      const { acquisition } = asset
      if (asset.companyId !== company.id || acquisition.type === 'purchase') continue
      if (asset.nextPaymentDate === null || asset.nextPaymentDate > today) continue
      const due = duePayments(asset, today)
      for (const date of due.dates) {
        next = addEntry(next, {
          kind: 'expense',
          category: 'monthly_payment',
          companyId: company.id,
          assetId: asset.id,
          date,
          amountCents: acquisition.monthlyPaymentCents,
          comment: acquisition.type === 'lease' ? 'Lease payment' : 'Financing payment',
          source: 'scheduled',
          invoiceId: null,
          createdBy: null,
        })
      }
      next = {
        ...next,
        assets: replaceById(next.assets, asset.id, { nextPaymentDate: due.next }),
      }
    }
  }
  return next
}

export function addAssetType(data: AppData, actor: Actor, name: string): AppData {
  requirePermission(actor, 'assets.manage')
  refuseTypeName(data, actor, name)
  return {
    ...data,
    nextId: data.nextId + 1,
    assetTypes: [
      ...data.assetTypes,
      {
        id: `type-${data.nextId}`,
        companyId: actor.companyId,
        name: name.trim(),
        active: true,
      },
    ],
  }
}

export function renameAssetType(
  data: AppData,
  actor: Actor,
  typeId: string,
  name: string,
): AppData {
  requirePermission(actor, 'assets.manage')
  findOwn(data.assetTypes, typeId, actor)
  refuseTypeName(data, actor, name, typeId)
  return { ...data, assetTypes: replaceById(data.assetTypes, typeId, { name: name.trim() }) }
}

export function setAssetTypeActive(
  data: AppData,
  actor: Actor,
  typeId: string,
  active: boolean,
): AppData {
  requirePermission(actor, 'assets.manage')
  findOwn(data.assetTypes, typeId, actor)
  return { ...data, assetTypes: replaceById(data.assetTypes, typeId, { active }) }
}

/** Why a type name cannot be used, or null when it can. */
export function assetTypeNameProblem(
  data: AppData,
  companyId: string,
  name: string,
  typeId?: string,
): string | null {
  if (!name.trim()) return 'Enter a name.'
  const taken = data.assetTypes.some(
    (type) => type.companyId === companyId && type.id !== typeId && sameText(type.name, name),
  )
  return taken ? `${name.trim()} is already in the list.` : null
}

function refuseTypeName(data: AppData, actor: Actor, name: string, typeId?: string): void {
  const problem = assetTypeNameProblem(data, actor.companyId, name, typeId)
  if (problem) throw new RuleError(problem)
}
