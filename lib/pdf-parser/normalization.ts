const KNOWN_SPECIALTIES = [
  "Anatomia Patologica",
  "Anestesiologia",
  "Cardiologia",
  "Cirugia General",
  "Diagnostico Por Imagenes",
  "Medicina General",
  "Neurocirugia",
  "Neurologia",
  "Pediatria",
  "Reumatologia",
];

export function normalizeForMatch(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("es-AR")
    .replace(/\s+/g, " ")
    .trim();
}

function toTitleCase(value: string) {
  return normalizeForMatch(value)
    .split(" ")
    .filter(Boolean)
    .map((word) => word.charAt(0).toLocaleUpperCase("es-AR") + word.slice(1))
    .join(" ");
}

export function normalizeKnownSpecialty(value: string) {
  const normalized = toTitleCase(value);
  const known = KNOWN_SPECIALTIES.find(
    (specialty) => normalizeForMatch(specialty) === normalizeForMatch(normalized),
  );

  return known ?? normalized;
}
