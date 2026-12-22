export const usernames = ["pablo", "daniel", "nicolas", "andy", "miguel", "leonardo"] as const;

export function internalEmail(username: string): string | null {
  const normalized = username.trim().toLowerCase();
  return usernames.some(value => value === normalized) ? `${normalized}@apic.invalid` : null;
}
