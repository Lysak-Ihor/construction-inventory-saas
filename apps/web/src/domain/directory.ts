import { type Actor, findOwn, replaceById, requirePermission, RuleError, sameText } from './actor'
import type { AppData, Customer, CustomerKind } from './types'

export interface CustomerInput {
  name: string
  kind: CustomerKind
  contact: string
}

/** The internal or external flag is fixed once the customer has a reservation. */
export function isKindLocked(data: AppData, customerId: string): boolean {
  return data.reservations.some((reservation) => reservation.customerId === customerId)
}

export function createCustomer(data: AppData, actor: Actor, input: CustomerInput): AppData {
  requirePermission(actor, 'customers.manage')
  if (!input.name.trim()) throw new RuleError('Enter a name.')
  const customer: Customer = {
    ...trimmed(input),
    id: `customer-${data.nextId}`,
    companyId: actor.companyId,
    active: true,
  }
  return { ...data, nextId: data.nextId + 1, customers: [...data.customers, customer] }
}

export function updateCustomer(
  data: AppData,
  actor: Actor,
  customerId: string,
  input: CustomerInput,
): AppData {
  requirePermission(actor, 'customers.manage')
  const customer = findOwn(data.customers, customerId, actor)
  if (!input.name.trim()) throw new RuleError('Enter a name.')
  if (input.kind !== customer.kind && isKindLocked(data, customerId)) {
    throw new RuleError(`${customer.name} has reservations, so it stays ${customer.kind}.`)
  }
  return { ...data, customers: replaceById(data.customers, customerId, trimmed(input)) }
}

function trimmed(input: CustomerInput): CustomerInput {
  return { ...input, name: input.name.trim(), contact: input.contact.trim() }
}

export function setCustomerActive(
  data: AppData,
  actor: Actor,
  customerId: string,
  active: boolean,
): AppData {
  requirePermission(actor, 'customers.manage')
  findOwn(data.customers, customerId, actor)
  return { ...data, customers: replaceById(data.customers, customerId, { active }) }
}

/** Why a job name cannot be used, or null when it can. Names are unique within a customer. */
export function jobNameProblem(
  data: AppData,
  customerId: string,
  name: string,
  jobId?: string,
): string | null {
  if (!name.trim()) return 'Enter a name.'
  const taken = data.jobs.some(
    (job) => job.customerId === customerId && job.id !== jobId && sameText(job.name, name),
  )
  return taken ? 'This customer already has a job with this name.' : null
}

export function createJob(
  data: AppData,
  actor: Actor,
  customerId: string,
  name: string,
): AppData {
  requirePermission(actor, 'customers.manage')
  findOwn(data.customers, customerId, actor)
  const problem = jobNameProblem(data, customerId, name)
  if (problem) throw new RuleError(problem)
  return {
    ...data,
    nextId: data.nextId + 1,
    jobs: [
      ...data.jobs,
      {
        id: `job-${data.nextId}`,
        companyId: actor.companyId,
        customerId,
        name: name.trim(),
        active: true,
      },
    ],
  }
}

export function renameJob(data: AppData, actor: Actor, jobId: string, name: string): AppData {
  requirePermission(actor, 'customers.manage')
  const job = findOwn(data.jobs, jobId, actor)
  const problem = jobNameProblem(data, job.customerId, name, jobId)
  if (problem) throw new RuleError(problem)
  return { ...data, jobs: replaceById(data.jobs, jobId, { name: name.trim() }) }
}

export function setJobActive(
  data: AppData,
  actor: Actor,
  jobId: string,
  active: boolean,
): AppData {
  requirePermission(actor, 'customers.manage')
  findOwn(data.jobs, jobId, actor)
  return { ...data, jobs: replaceById(data.jobs, jobId, { active }) }
}
