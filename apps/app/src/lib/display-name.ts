/** Initials for the avatar: first letters of the first two words of the name, else the username. */
export function initialsFor(name: string, username: string | null | undefined): string {
  const fromName = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
  if (fromName) return fromName;
  return username?.trim()[0]?.toUpperCase() ?? "?";
}
