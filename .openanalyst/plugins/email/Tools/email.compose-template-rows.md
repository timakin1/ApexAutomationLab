---
name: email.compose_template_rows
whenToUse: When rendering the Templates table/list — normalize the live templates list into rows.
binding: script
target: app#composeTemplateRows
inputs: [templatesData:json]
returns: json
---
Normalize GET /email/templates into template rows (ports templateRows()).

1. Pass the `email.list_templates` http result as `templatesData`.
2. Runs `scripts/app.ts` export `composeTemplateRows`.
3. Returns `{ rows: [{ templateId, name, subject, updatedAt }] }`.
