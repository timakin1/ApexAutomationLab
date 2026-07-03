import { load, save } from "./entries-store.ts"
export default async function run(i: { id?: string }) {
  const id = String(i?.id ?? "")
  const before = await load(i)
  const next = before.filter((e) => e.id !== id)
  await save(next, i)
  return { ok: true, removed: before.length - next.length }
}
