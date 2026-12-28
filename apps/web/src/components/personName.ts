/** "M. Hoffmann" for "Marcus Hoffmann". */
export function shortPersonName(name: string): string {
  const words = name.trim().split(/\s+/)
  return words.length < 2 ? name : `${words[0][0]}. ${words.slice(1).join(' ')}`
}
