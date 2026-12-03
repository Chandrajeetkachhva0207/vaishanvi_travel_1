export function toMySqlDateTime(isoOrNow?: string): string {
  const date = isoOrNow ? new Date(isoOrNow) : new Date();
  if (Number.isNaN(date.getTime())) {
    throw new Error("Invalid timestamp format");
  }
  return date.toISOString().slice(0, 19).replace("T", " ");
}

export function fromMySqlDateTime(value: string | null | undefined): string {
  if (!value) return "";
  if (value.includes("T")) return value;
  return value.replace(" ", "T") + "Z";
}

export function toDateOnly(value: string | null | undefined): string {
  if (!value) return "";
  return String(value).slice(0, 10);
}
