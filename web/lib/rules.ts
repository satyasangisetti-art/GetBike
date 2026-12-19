import { z } from "zod";
const field = z.string().trim().min(1).max(80);
export const listing = z.object({
  name: field,
  city: field,
  type: z.enum(["Hybrid", "Mountain", "Road"]),
  color: z.string().regex(/^#[a-f0-9]{6}$/i),
  price: z.number().int().min(1).max(100000),
  notes: field.max(500),
});
export const today = () =>
  new Date(Date.now() + 19800000).toISOString().slice(0, 10);
export function price(start: string, end: string, rate: number) {
  z.iso.date().parse(start);
  z.iso.date().parse(end);
  const days = 1 + (Date.parse(end) - Date.parse(start)) / 86400000;
  if (start < today() || days < 1 || days > 30)
    throw new RangeError("Choose 1–30 days starting today or later.");
  return rate * days;
}
