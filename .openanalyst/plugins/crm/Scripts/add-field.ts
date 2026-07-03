import { addField } from "./crm-store.ts"
// Parses options (JSON or "Label:value" CSV); maps a Twenty metaType down to a
// base render type; relationTo names a target object; formula → computed field.
export default async (i: Record<string, unknown>) => addField(i ?? {})
