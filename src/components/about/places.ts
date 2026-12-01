/**
 * Approximate town-centre coordinates for places named in `profile.location`.
 * Public geography used as dossier ornament; returns null for unknown places so nothing is guessed.
 */
const PLACE_COORDINATES: Record<string, string> = {
  Jajpur: "20.85° N · 86.33° E",
};

export function coordinatesFor(location: string): string | null {
  const place = Object.keys(PLACE_COORDINATES).find((name) => location.includes(name));
  return place ? PLACE_COORDINATES[place] : null;
}
