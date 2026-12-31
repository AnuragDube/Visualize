# Visualize

Explore a company’s financial history, review unusual records and download the original JSON. Select **View sample story** or drop a local file on the page. The included company is fictional. Uploaded data stays in browser memory and is discarded when you leave the report.

## Run locally

Use Node 24. Run `npm ci`, then `npm run dev`. Run `npm test` for Vitest and `npm run build` for static output in dist. For GitHub Pages choose GitHub Actions as the Pages source and run Publish Visualize on main.

## From record to story

See filings.json for the input contract. Supply a company string and 1–10,000 filings (5 MB file limit). Each needs id, form, filed and financial_year. Event forms allow null periods. Dates accept YYYY-MM-DD or DD/MM/YYYY. Reporting periods use YYYY-YY with consecutive years (1900–2100 start). 

- engine.ts uses Zod for record validation. Unknown forms survive as events. Invalid records remain inspectable when at least one record is usable. Filing dates order events. Accounts belong to their stated reporting year.
- Amounts convert from rupees, lakhs or crores to INR. A loss is valid. Equivalent duplicates count once. Conflicting IDs and ambiguous statements are excluded. A unique latest statement marked Revised replaces earlier statements in calculations.
- Revenue more than tenfold above or below both adjacent years prompts review. This heuristic cannot establish the intended unit. The sample's FY 2023–24 stays at ₹891,000 revenue and ₹77,000 profit. The preceding and following comparisons are suppressed. Missing FY 2020–21 leaves a chart gap.
- Loan checks compare lender, amount and filing sequence. Without loan identifiers the match is uncertain. Missing returns cannot establish compliance or current ownership.
- main.tsx renders aligned independent scales, a year selector, chronological events and source dialogs. Select a bar or filing ID to inspect evidence. Original downloads use the File directly. The engine runs locally without a model, server or database.

The regression suite checks the sample, malformed inputs, record limits, partial recovery and conflicts. Before release, check sample and upload on mobile and desktop, compare source IDs and download the original. Keep unedited chat exports in ai-chats for the assignment.
