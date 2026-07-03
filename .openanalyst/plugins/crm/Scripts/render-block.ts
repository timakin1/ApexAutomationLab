import { renderBlock } from "./crm-store.ts"
// Returns a complete PluginCrmBlock for the active project's active object/view:
// { id:'crm-main', type:'crm', title, activeObject, submitToolName:'crm.command',
//   objects[], views[], rows[], stages[] }.
export default async (i: { object?: string; viewId?: string }) => renderBlock(i ?? {})
