import { command } from "./crm-store.ts"
// The CRUD dispatcher the crm block submits to: record.create | record.bulk_create
// | record.update | record.delete | view.save | field.update. `payload` is a JSON
// STRING (the renderer emits JSON.stringify(...)).
export default async (i: { command?: string; object?: string; id?: string; payload?: string }) => command(i ?? {})
