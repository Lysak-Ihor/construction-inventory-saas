/** The product is for European companies, so the list has the European time zones and UTC. */
const NAMES = [
  ...Intl.supportedValuesOf('timeZone')
    .filter((name) => name.startsWith('Europe/'))
    .map(currentName)
    .sort(),
  'UTC',
]

export const TIME_ZONES = NAMES.map((name) => ({ value: name, label: name }))

/** The time zone of this device, when a company can use it. */
export function browserTimeZone(): string {
  const timeZone = currentName(Intl.DateTimeFormat().resolvedOptions().timeZone)
  return NAMES.includes(timeZone) ? timeZone : 'Europe/Berlin'
}

/** Chrome still reports Kyiv under its old spelling, but understands the current one. */
function currentName(timeZone: string): string {
  return timeZone === 'Europe/Kiev' ? 'Europe/Kyiv' : timeZone
}
