## User

This is the assignment I received from FileSure for an AI Builder internship.(i have made a text file describing the entire task in details it is in the file folder )
Before we start building anything, I want you to go through the requirements properly, look at their website to understand their product and check the JSON (it is already saved in project folder ) they have provided.
Find all the problems in the data and tell me how we can handle them. Also tell me what features we should implement. Don't start coding yet, let's discuss the approach first.

## Assistant

I’ll inspect the assignment and supplied JSON first, then research FileSure’s product so we can agree on the data strategy, features, and user experience before touching any implementation.

## Assistant

The supplied data has several traps beyond formatting: duplicate records, a revised account, a missing financial year, a repayment that appears before registration, and a suspicious amount unit. I’ll keep confirmed corrections separate from things the data cannot prove.

## Assistant

Anurag, I've gone through `Task.txt`, inspected the entire `filings.json`, and researched FileSure's website, product offerings and company profiles.

**The assignment is much more of a data engineering and product design challenge than a simple dashboard-building task.** We need to demonstrate that we can transform unreliable raw data into useful, trustworthy business information.

I haven't written any code or modified the project files yet.

# 1. Understanding the assignment

The scoring tells us where to focus.

<card gap={3}>
  {#each [{name:"AI steering",score:35},{name:"System architecture",score:20},{name:"Functionality",score:20},{name:"Presentation",score:15},{name:"Design",score:10}] as item}
    <box gap={1}>
      <row>
        **{item.name}**
        <spacer/>
        <text weight="medium" tabularNums>{item.score}/100</text>
      </row>
      <box height={9} background="surface-tertiary" radius="full">
        <box height={9} width={`${item.score}%`} background="#2563eb" radius="full"/>
      </box>
    </box>
  {/each}
</card>

They particularly want to evaluate:

- How effectively you steer AI.
- Whether you understand the system you build.
- Whether you identify the problems intentionally hidden in the dataset.
- Whether your application handles unexpected inputs.
- Whether the result feels like a real product rather than a college project.

We should prioritize solving these problems over adding unnecessary features.

# 2. Understanding FileSure's product

FileSure turns Indian corporate records into structured business intelligence. Its existing product covers financial performance, directors, ownership, funding, charges, annual filings and compliance. <Cite refs={["turn735783859search1","turn735783859search2"]}/>

Its website demonstrates several principles that are relevant to our assignment:

- Important company information visible immediately.
- Financial comparisons across multiple years.
- Historical director changes.
- Automatically highlighted risk signals.
- Traceability of financial figures to source documents. <Cite refs={["turn735783859search5","turn735783859search7"]}/>

I think our project should feel like a **Company Story** feature that could naturally belong within that wider product, while having its own distinct interface.

# 3. Dataset analysis

<card gap={3}>
  <title size="lg">Tarangini Packaging Private Limited</title>
  <caption>Fictional company · Supplied dataset</caption>
  <grid columns={2}>
    <grid-item>
      <caption>Incorporated</caption>
      <title size="xl">2016</title>
    </grid-item>
    <grid-item>
      <caption>Raw filing records</caption>
      <title size="xl" tabularNums>19</title>
    </grid-item>
    <grid-item>
      <caption>Unique filing IDs</caption>
      <title size="xl" tabularNums>18</title>
    </grid-item>
    <grid-item>
      <caption>Financial years with accounts</caption>
      <title size="xl" tabularNums>8 of 9</title>
    </grid-item>
    <grid-item>
      <caption>Latest reported revenue</caption>
      <title size="xl">₹11.25 Cr</title>
    </grid-item>
    <grid-item>
      <caption>Latest reported profit</caption>
      <title size="xl">₹1.02 Cr</title>
    </grid-item>
  </grid>
</card>

## Problems identified in the data

### 1. Inconsistent financial units

<badge color="warning">Data consistency</badge>

Revenue and profit are stored in three different units:

| Filing ID | Unit | Revenue |
|---|---|---:|
| S1014 | Rupees | 1,840,000 |
| S1042 | Lakhs | 96.4 |
| S1204 | Crores | 6.38 |

Plotting these values directly would produce a completely incorrect financial chart.

**Solution:** Internally normalize every financial amount to INR.

| Unit | Multiplier |
|---|---:|
| Rupees | 1 |
| Lakhs | 100,000 |
| Crores | 10,000,000 |

The frontend can then format the amounts into lakhs or crores consistently.

---

### 2. Inconsistent date formats

<badge color="warning">Formatting</badge>

Filing S1081 contains two representations of the same date:

- `29/10/2019`
- `2019-10-29`

**Solution:**

- Explicitly support both supplied date formats.
- Validate calendar dates.
- Normalize dates into `YYYY-MM-DD`.
- Reject or flag invalid and unsupported dates instead of guessing.

---

### 3. Duplicate filing

<badge color="warning">Duplicate record</badge>

Filing **S1081** appears twice.

Both records contain identical financial information. Only their date representations differ.

If we aggregate them directly, we could accidentally count revenue and profit twice.

**Solution:** Normalize dates and other comparable fields before checking duplicates.

Keep one analytical record, but preserve both original entries in the raw JSON.

If two filings share an ID but have conflicting information, flag the conflict rather than blindly deleting one.

---

### 4. Revised financial accounts

<badge color="warning">Superseded record</badge>

FY 2021–22 has two separate accounts filings.

| | S1166 | S1171 |
|---|---:|---:|
| Filed | 27 Oct 2022 | 15 Dec 2022 |
| Revenue | ₹402.9 L | ₹412.9 L |
| Profit | ₹31.5 L | ₹29.8 L |
| Status | Original | Revised |

**Solution:** Use S1171 for financial analysis because it is explicitly marked as revised and was filed later.

Retain S1166 in the filing history, labelled as superseded.

The user should be able to see what changed:

- Revenue increased by ₹10 lakh.
- Profit decreased by ₹1.7 lakh.

Neither record should be permanently deleted.

---

### 5. Missing financial year

<badge color="danger">Missing information</badge>

There are no accounts for **FY 2020–21**.

**Solution:**

- Display the year in the financial timeline.
- Mark it as "Accounts not available in supplied data."
- Use null values, not zero.
- Show a visible gap in the financial charts.
- Do not calculate year-over-year growth across the missing year.

Importantly, we cannot conclude that the company failed to file its accounts. We only know that the accounts are absent from the provided dataset.

---

### 6. Loan repayment before registration

<badge color="danger">Chronological conflict</badge>

<card gap={2}>
  <row align="center">
    <icon name="alert-triangle" color="danger" size="xl"/>
    <box gap=0>
      **Loan repayment — S1190**
      <caption>30 June 2019 · ₹1.2 Cr</caption>
    </box>
  </row>
  <box padding={{left:3}}>
    <svg width="12px" height="36px" viewBox="0 0 12 36">
      <path d="M6 0 V32 M2 27 L6 32 L10 27" stroke="#dc2626" fill="none" strokeWidth="1.5" strokeDasharray="3 2"/>
    </svg>
  </box>
  <row align="center">
    <icon name="calendar" size="xl"/>
    <box gap=0>
      **Loan registration — S1102**
      <caption>20 January 2020 · ₹1.2 Cr</caption>
    </box>
  </row>
  <divider/>
  <text color="danger" weight="medium" size="sm">Repayment recorded before corresponding registration.</text>
</card>

Both filings identify Sample Bank and an amount of ₹1.2 crore.

**Solution:**

- Flag the chronological inconsistency.
- Preserve the original dates.
- Treat the relationship between the two filings as a possible match, not a confirmed one.
- Mark the loan status as uncertain.

We should not automatically swap the dates or claim that the outstanding loan balance is zero.

---

### 7. Suspicious financial unit in FY 2023–24

<badge color="danger">Financial anomaly</badge>

This is probably the most interesting problem in the dataset.

<card gap={3}>
  <title>Revenue as reported</title>
  {#each [{year:"2022–23",value:638,label:"₹6.38 Cr",color:"#64748b"},{year:"2023–24",value:8.91,label:"₹8.91 L",color:"#dc2626"},{year:"2024–25",value:1124.6,label:"₹11.25 Cr",color:"#64748b"}] as item}
    <box gap={1}>
      <row>
        <caption>FY {item.year}</caption>
        <spacer/>
        **{item.label}**
      </row>
      <box background="surface-tertiary" height={22} radius="sm">
        <box background={item.color} height={22} width={`${item.value/1124.6*100}%`} radius="sm"/>
      </box>
    </box>
  {/each}
  <divider/>
  <grid columns={2}>
    <grid-item>
      <caption>Reported revenue decline</caption>
      <title color="danger" size="xl">−98.6%</title>
    </grid-item>
    <grid-item>
      <caption>Following year's increase</caption>
      <title size="xl">+12,521.8%</title>
    </grid-item>
  </grid>
</card>

Filing S1239 says the figures are in lakhs, but the surrounding financial years suggest there might be a unit error.

If the intended unit were crores:

| Metric | As reported | Possible intended value |
|---|---:|---:|
| Revenue | ₹8.91 L | ₹8.91 Cr |
| Profit | ₹0.77 L | ₹0.77 Cr |

However, **we cannot prove this correction**.

My recommendation is to:

- Display the original reported figures.
- Highlight the suspicious financial year.
- Explain why the values are unusual.
- Present crores as a possible interpretation, not a confirmed correction.
- Avoid using the questionable growth percentages as headline business insights.

This demonstrates responsible data analytics rather than simply making the chart look smoother.

---

### 8. Filings are not chronologically sorted

For example, the 2019 loan repayment appears after several 2022 filings in the JSON array.

**Solution:** Sort normalized filing dates independently of their position in the source file.

Also distinguish between:

- **Financial year:** The period the accounts describe.
- **Filing date:** When the document was submitted.

An account filed in January 2021 for FY 2019–20 belongs in FY 2019–20's financial results.

---

### 9. Incomplete annual return history

Only three financial years have annual return records:

- FY 2016–17: 2 shareholders.
- FY 2017–18: 2 shareholders.
- FY 2022–23: 5 shareholders.

The other six financial years in the reporting period have no annual return entry.

**Solution:** Mark those years as unavailable and do not infer shareholder counts or declare regulatory non-compliance.

---

### 10. Negative profits, null values and different record structures

These are important edge cases, although they aren't necessarily errors.

- Negative profits represent genuine reported losses.
- `financial_year: null` is valid for event-based filings such as incorporation and director appointments.
- Different forms naturally have different fields.
- Initial share capital is not necessarily current share capital.

We should validate records according to their form type, rather than requiring every filing to have identical fields.

# 4. Expected financial data after processing

All amounts below are expressed in lakhs.

| Financial year | Revenue (₹ L) | Profit (₹ L) | Status |
|---|---:|---:|---|
| 2016–17 | 18.4 | −3.1 | Loss |
| 2017–18 | 96.4 | 4.1 | Available |
| 2018–19 | 214.7 | 18.2 | Deduplicated |
| 2019–20 | 198.3 | −22.6 | Loss |
| 2020–21 | — | — | Missing |
| 2021–22 | 412.9 | 29.8 | Revised |
| 2022–23 | 638.0 | 54.0 | Available |
| 2023–24 | 8.91 | 0.77 | Suspected unit error |
| 2024–25 | 1,124.6 | 102.3 | Available |

This will be our reference table for verifying the implementation.

# 5. What features should we build?

## Priority 1 — Essential features

These directly fulfil the assignment.

| Feature | Purpose |
|---|---|
| Company overview | Establish the company identity and key metrics |
| One-minute summary | Explain the overall business story in plain English |
| Year-by-year timeline | Show financial results and important corporate events |
| Revenue chart | Visualize revenue performance |
| Profit chart | Clearly distinguish profits from losses |
| Data quality report | Explain every detected issue and its handling |
| Original JSON download | Provide access to the untouched source data |
| Responsive design | Work properly on mobile and desktop |
| Error and empty states | Handle invalid, missing or incomplete input |

## Priority 2 — Features that could distinguish our submission

- **Filing inspector:** Click a financial figure or event to see the original filing ID and details.
- **Revisions history:** Compare original and revised financial statements.
- **Event filters:** Financials, directors, funding, loans and annual returns.
- **JSON upload:** Analyze another similarly structured file without changing the application code.
- **Financial year navigation:** Quickly move between years.
- **Profit margin:** A useful additional metric derived from the provided data.
- **Director history:** Reconstruct appointments and departures from the supplied records, clearly labelled as recorded history.

I particularly recommend the **filing inspector**. Source traceability aligns closely with FileSure's real product.

## Features we should avoid for now

- Authentication.
- Database integration.
- AI chatbot.
- A live MCA API integration.
- Future revenue predictions.
- AI-generated risk scores.
- Complex company search.
- Unnecessary dashboards or multiple pages.

These would consume time without improving the main assignment substantially.

# 6. UI/UX approach

I want this to look like a professional financial intelligence product, not a generic collection of cards.

<box border radius="xl" padding={3} gap={3}>
  <row>
    <icon name="building-2" size="xl"/>
    <text weight="medium">Company Story</text>
    <spacer/>
    <box border radius="md" padding={2}>
      <row gap={1}><icon name="download" size="xs"/><caption>JSON</caption></row>
    </box>
  </row>
  <divider/>
  <title size="lg">Tarangini Packaging Private Limited</title>
  <caption>Company history · 2016–2025 · Sample dataset</caption>
  <box background="surface" radius="lg" padding={3} gap={2}>
    **From early losses to profitable growth**
    
    <text size="sm">The company reported ₹11.25 crore in revenue for FY 2024–25, with financial gaps and inconsistencies requiring further verification.</text>
  </box>
  <grid columns={3} gap={2}>
    {#each [{label:"Revenue",value:"₹11.25 Cr"},{label:"Profit",value:"₹1.02 Cr"},{label:"Margin",value:"9.1%"}] as item}
      <grid-item>
        <box border radius="md" padding={2} gap={1}>
          <caption>{item.label}</caption>
          <title size="md">{item.value}</title>
        </box>
      </grid-item>
    {/each}
  </grid>
  <box border radius="lg" padding={3} gap={2}>
    **Financial performance**
    <svg viewBox="0 0 320 110" width="100%">
      {#each [25,60,95] as y}
        <line x1="0" x2="320" y1={y} y2={y} stroke="currentColor" opacity=".1"/>
      {/each}
      {#each [1.5,7.7,17.2,15.9,0,33,51,0.7,90] as h,i}
        {#if i===4}
          <rect x={i*35+5} y="78" width="22" height="17" stroke="currentColor" strokeDasharray="3 3" fill="none" opacity=".4"/>
        {:else}
          <rect x={i*35+5} y={95-h} width="22" height={h} rx="2" fill={i===7?"#d97706":"#2563eb"}/>
        {/if}
      {/each}
      <g fill="currentColor" fontSize="8" opacity=".7">
        <text x="5" y="107">2017</text><text x="75" y="107">2019</text><text x="145" y="107">2021</text><text x="215" y="107">2023</text><text x="285" y="107">2025</text>
      </g>
    </svg>
    <caption>Illustrative revenue chart layout. Missing and flagged years are visually distinguished.</caption>
  </box>
  <box background="#d9770610" border radius="md" padding={2}>
    <row align="center">
      <icon name="alert-triangle" color="warning"/>
      <box flex={1} gap={1}>
        **Data quality findings**
        <caption>Missing accounts, revised filings and inconsistencies.</caption>
      </box>
      <icon name="chevron-right"/>
    </row>
  </box>
  **Company timeline**
  <list connector="solid" marker="number">
    <list-item>**2016–17** — Company established</list-item>
    <list-item>**2017–18** — First reported profitable year</list-item>
    <list-item>**2018–19** — ₹45 lakh raised through share allotment</list-item>
  </list>
</box>
<caption>Conceptual wireframe, not the final implemented interface.</caption>

### Visual direction

- Restrained blue accent with neutral backgrounds.
- Clear typography and tabular financial numbers.
- Green for profits, red for losses, amber for data warnings.
- Minimal shadows and restrained borders.
- Separate but aligned revenue and profit charts.
- Critical warnings next to the affected metrics.
- A readable, vertical timeline on mobile.
- No unnecessary illustrations, gradients or decorative elements.

# 7. Proposed system architecture

I recommend a **frontend-only React application**, with the data processing engine completely separated from the UI.

```mermaid
flowchart TD
    A[Original JSON] --> B[Schema validation]
    A --> H[Original JSON download]
    B --> C[Data normalization]
    C --> D[Duplicate and revision resolution]
    D --> E[Data quality checks]
    E --> F[Financial metrics and aggregations]
    E --> G[Corporate events and timeline]
    F --> I[Company overview and charts]
    G --> J[Year-by-year story]
    E --> K[Data quality report]
```

### Recommended technology stack

| Technology | Purpose |
|---|---|
| React | Component-based UI |
| TypeScript | Type safety and maintainability |
| Vite | Lightweight build tooling |
| Tailwind CSS | Responsive styling |
| Recharts | Interactive financial charts |
| Zod | Input schema validation |
| Vitest | Data processing unit tests |
| Vercel | Free public deployment |

### Why not Python or a backend?

Even though Python is one of your strongest skills, this particular task doesn't require a server.

Client-side processing gives us:

- No API costs.
- No server maintenance.
- Fast loading.
- Easy deployment.
- Fewer points of failure.
- A simpler architecture to explain in the interview.

The data processing functions should still be designed as an independent engine, so we could move them to a backend later if necessary.

### Should we integrate an LLM?

No, not for the first version.

We can generate the company story using deterministic rules and templates based on validated data. This prevents hallucinated financial claims and makes the output reproducible.

The assignment evaluates how we **use AI to build the product**, not whether the final product makes LLM API calls.

# 8. Handling edge cases

FileSure explicitly says it will test empty, wrong and very long inputs.

| Test case | Expected behaviour |
|---|---|
| Empty JSON | Informative empty state |
| Invalid JSON syntax | Explain the parsing error |
| Missing company name | Show a validation error |
| Empty filings array | Show company information without financial results |
| Invalid date | Flag affected filing |
| Unsupported currency unit | Exclude affected amount from calculations |
| Missing revenue or profit | Show unavailable, not zero |
| Negative profit | Display correctly as a loss |
| Conflicting duplicate IDs | Flag conflict for review |
| Unknown form type | Preserve filing and display a generic event if valid |
| Thousands of filings | Group, filter and paginate records |
| Long company names | Wrap correctly without breaking layout |
| Partial invalid dataset | Display usable records with warnings |

We should write automated tests for every intentionally planted data problem. This is an excellent way to demonstrate architectural quality and genuine verification of AI-generated work.

# 9. Development plan

Considering their suggested three-hour timeframe:

| Phase | Time |
|---|---:|
| Data validation, normalization and processing | 35 min |
| Frontend layout and components | 50 min |
| Financial charts and timeline | 30 min |
| Data quality report and filing inspector | 25 min |
| Edge-case testing and responsive checks | 25 min |
| Deployment and documentation | 15 min |
| **Total** | **180 min** |

Allow additional time for recording the video and exporting the AI conversations.

# 10. Submission requirements

We must not forget these:

- [ ] Public live application link.
- [ ] Public GitHub repository containing all code.
- [ ] README explaining architecture and design decisions.
- [ ] Unedited AI conversations exported as Markdown into `ai-chats/`.
- [ ] AI conversation share links.
- [ ] Screen-recorded demonstration with your camera on.
- [ ] Verification that all submission links open without authentication.

The assignment specifically says that without the AI chats and video, the project won't be reviewed.

We should preserve this conversation as part of that record.

---

## My final recommendation

Build a **data-quality-aware company intelligence page** with three main sections:

1. **Company Overview** — Understand the company in seconds.
2. **Company Journey** — Understand its financial performance and corporate history.
3. **Data Quality & Filings** — Understand which information can be trusted, what was corrected, and what remains uncertain.

Our biggest differentiator should be **trustworthy data processing combined with genuinely polished design**.

The architecture and features above are my recommendations, not finalized decisions. In particular, I would like us to keep the FY 2023–24 anomaly visible rather than silently correcting it.

Once we agree on the approach, we can start with the data processing engine and its tests before building the frontend.

## User

Alright i will make a separate codex chat to build the project  , give me a master prompt telling codex our req and for ui  ( have attached a basic UI idea. Use it as a reference and improve it using the frontend-product-design skill.

- A minimal introduction explaining what our tool does.
- A simple flowchart showing how it works: Upload → Validate and process → Generate company story.
- A clean drag-and-drop JSON upload area.
- An option to try the original sample dataset without uploading anything.
- Make good use of the remaining space without adding unnecessary elements.

I want the interface to look premium, elegant and professional while being very simple to use.)  and in validation (Once the user uploads a file, our system should check for all the issues we identified in the original dataset, along with other common data quality problems, including:

- Missing values and required fields.
- Duplicate and conflicting records.
- Inconsistent date formats and invalid dates.
- Inconsistent financial units.
- Invalid data types and malformed JSON.
- Missing financial years.
- Revised financial statements.
- Outliers and unusual financial changes.
- Inconsistent event sequences.
- Unknown filing types.
- Empty or excessively large files.

Don't hardcode these checks for the provided dataset. The system should be able to handle other company filing files with the same general structure.) and final storybord (After processing the file, take the user to a separate page that tells the complete story of the company.

Before designing this page, research professional data storytelling dashboards, financial storyboards, annual report visualizations and corporate intelligence platforms. Understand how they present complex information in a way that is easy to follow.

I don't want just a dashboard filled with charts and cards. I want a proper visual story that someone without technical or financial knowledge can understand within a minute.

Include everything mentioned in the original assignment, such as:

- Company overview and important financial metrics
- Year-by-year company story
- Revenue and profit trends
- Important business and leadership events
- Financial growth, losses and unusual changes
- All detected data quality issues
- Clear explanations of how each issue was handled
- References to the original filings
- Access to the underlying financial information

Think about the best way to connect these sections so that they tell a continuous story rather than displaying disconnected information.) , finally (Use the frontend-product-design skill. I want a clean, elegant and premium interface with proper typography, spacing, visual hierarchy, meaningful charts and subtle animations only where they improve the experience.

Research good UI references before implementing. Avoid generic AI-generated designs, excessive cards, unnecessary gradients and clutter.

The application must work equally well on Android phones and PCs. If necessary, design separate responsive layouts for mobile and desktop using the same underlying components and data processing logic. Don't simply shrink the desktop interface to fit a phone.

**Important**

Review the original FileSure assignment again and make sure we are not missing any requirements. Preserve the existing functionality and tested data processing logic wherever possible.

First, show me your proposed UI layouts, user flow, validation strategy and storyboard structure. Let's discuss and finalize them before implementing the changes.)

*[Image attachment in original Codex conversation]*

## Assistant

Copy this prompt into your new Codex chat and attach the UI sketch there as well. I've written it in a natural tone, as if you were explaining your own requirements to a developer, while including our previous findings and technical decisions.

<WritingBlock id="82641" variant="standard"># FileSure — Company Story

I'm building a take-home project for the AI Builder internship at FileSure. I want to build a polished company intelligence tool that takes raw company filing data, identifies data quality issues, processes the information and presents the complete story of the company in a way that anyone can understand.

## 1. Understand the project

Before doing anything, go through the project folder. I have already placed two files there:

- `Task.txt` — The complete original assignment and evaluation criteria.
- `filings.json` — The original sample dataset provided by FileSure.

Read both files completely. Also research filesure.in and understand their product, target audience and how they present company information.

The assignment says to design the application as if it were going live on FileSure tomorrow for CAs, lawyers and business owners. Keep that standard in mind throughout the project.

Don't start coding immediately. I want us to discuss and finalize the approach first.

## 2. Landing page

I have attached a rough sketch of my UI idea. Use it as a reference for the overall concept, but don't limit yourself to the exact layout. Improve it using your design judgment and the `frontend-product-design` skill.

The landing page should include:

- A minimal introduction explaining what our tool does.
- A simple visual flowchart: Upload → Validate and process → Generate company story.
- A clean drag-and-drop JSON upload area with a file selection option.
- An option to try the original sample dataset without uploading anything.
- Clear feedback about the selected file and whether it can be processed.
- Helpful error messages when something goes wrong.
- Good use of the remaining space without adding unnecessary elements just to fill it.

I want the interface to look premium, elegant and professional while being extremely simple to use. A first-time user should immediately understand what to do without reading instructions.

## 3. Data validation and processing

We have already analyzed the original JSON and identified several problems. The data processing engine needs to handle all of them.

### Problems identified in the supplied dataset

1. **Inconsistent financial units:** Revenue and profit are represented in rupees, lakhs and crores. Normalize financial amounts internally to INR before comparing or calculating anything.

2. **Inconsistent date formats:** Some dates use YYYY-MM-DD while others use DD/MM/YYYY. Parse supported formats explicitly and validate actual calendar dates.

3. **Duplicate filing:** S1081 appears twice with different date representations but otherwise identical information. Normalize the records before deduplicating them.

4. **Revised financial statements:** S1171 is a revised version of the FY 2021–22 accounts reported in S1166. Use the revised statement for financial calculations while retaining the original and explaining what changed.

5. **Missing financial year:** Accounts for FY 2020–21 are missing. Represent missing data as unavailable, not zero. Don't interpolate financial values or calculate annual growth across missing years.

6. **Inconsistent loan chronology:** The loan repayment recorded in S1190 appears before the possible corresponding loan registration in S1102. Flag this inconsistency without changing dates or assuming that the loan has been repaid.

7. **Suspicious financial values:** FY 2023–24 reports revenue of ₹8.91 lakh and profit of ₹0.77 lakh, which appear unusual compared with surrounding years. The unit might have been intended to be crores, but we cannot confirm this. Preserve the reported values, flag the anomaly and explain the possible interpretation without presenting it as fact.

8. **Unsorted filings:** Filings are not arranged chronologically. Sort them correctly when generating the timeline.

9. **Incomplete annual return history:** Several years have no annual return information. Don't invent shareholder information or claim regulatory non-compliance based on missing records.

10. **Different filing structures:** Different filing types contain different fields. Negative profits are valid losses, and a null financial year is valid for some event-based filings.

### General data quality checks

The engine should also detect and appropriately handle:

- Malformed JSON.
- Missing or invalid required fields.
- Missing values.
- Invalid data types.
- Empty files and empty filing arrays.
- Excessively large files or filing lists.
- Duplicate IDs with conflicting information.
- Invalid or unsupported date formats.
- Invalid financial years.
- Missing financial periods.
- Unsupported or inconsistent financial units.
- Multiple financial statements for the same year.
- Outliers and unusual financial changes.
- Inconsistent sequences of company events.
- Unknown filing types.
- Unexpected fields and partially invalid records.

Don't hardcode these checks specifically for Tarangini Packaging or its filing IDs. The system should work with other company filing datasets that follow the same general structure.

### Data integrity principles

This is particularly important because FileSure deals with official company records.

- Preserve the original JSON without modifying it.
- Never silently change uncertain information.
- Clearly distinguish between confirmed corrections, warnings and unresolved issues.
- Don't treat missing values as zero.
- Don't invent information.
- Don't automatically remove conflicting records.
- Preserve the source filing IDs and original values for traceability.
- Use valid records when other records are invalid, wherever it is safe to do so.
- Explain why a record was corrected, excluded, retained or flagged.
- Make sure the same input produces the same result.

Every detected issue should have a clear explanation of what was found, why it matters, how the application handled it and which filings were affected.

## 4. Company storyboard

After successfully processing the file, take the user to a separate company story page.

Before designing this page, research professional data storytelling interfaces, financial storyboards, annual report visualizations and corporate intelligence platforms. Understand how they turn complicated information into a clear narrative.

I don't want another generic analytics dashboard filled with disconnected charts and cards. I want a proper visual story that someone without technical or financial knowledge can understand within a minute.

The storyboard should include:

### Company overview

- Company name.
- Incorporation date, if available.
- Reporting period.
- Latest reported revenue and profit.
- Profit margin, where calculable.
- A short, meaningful summary of the company's journey.
- Important data limitations.

### Financial journey

- Revenue and profit trends across financial years.
- Growth and decline.
- Profitable and loss-making periods.
- Missing financial years.
- Revised statements.
- Unusual financial changes.
- Meaningful explanations of important turning points.

Use charts that accurately represent the financial data. Revenue and profit may require separate charts because of their different scales. Clearly distinguish losses, missing values and suspicious values.

### Year-by-year company story

Create a chronological journey showing important events, including:

- Incorporation.
- Financial performance.
- Share allotments and funding.
- Director appointments and departures.
- Loan registrations and repayments.
- Shareholder information.
- Other relevant filings.

Distinguish the financial year from the actual filing date. Connect financial developments and corporate events where relevant, but don't claim that one event caused another without supporting evidence.

### Data quality report

Include every detected data quality problem.

For each issue, show:

- What was detected.
- Affected financial year or filing.
- Original information.
- How it was handled.
- Whether it was resolved or still needs verification.

Important warnings should also appear next to the affected financial figures or timeline events, rather than being hidden only in the data quality section.

### Source filings and financial information

Allow users to inspect the original filings behind financial figures and important events.

Provide access to:

- Financial data in a readable table.
- Original and revised records.
- Filing IDs and dates.
- Original reported values.
- Normalized financial values.
- Raw filing details.

Include an option to download the original, unmodified JSON file, as required by the assignment.

Think carefully about how to connect all these sections so that they tell one continuous story rather than presenting disconnected information.

## 5. Frontend design requirements

Use the `frontend-product-design` skill throughout the design, implementation and visual review.

Research high-quality UI references before implementing. Don't copy another product's interface directly; understand its design principles and use them to develop an original interface.

I want:

- A clean, elegant and premium visual identity.
- Professional typography.
- Consistent spacing and alignment.
- Strong visual hierarchy.
- Meaningful charts and data visualizations.
- Carefully selected colors with clear semantic meaning.
- Subtle animations only where they improve the experience.
- Clear navigation.
- Accessible controls and readable financial information.
- Proper loading, empty, error and success states.

Avoid:

- Generic AI-generated dashboard designs.
- Excessive cards.
- Unnecessary gradients.
- Excessive rounded elements.
- Decorative badges.
- Oversized headings.
- Unnecessary text.
- Visual clutter.
- Features that don't serve a real purpose.

Every element should have a reason to be there.

### Mobile and desktop experience

The application must work equally well on Android phones and PCs.

Don't simply shrink the desktop interface to fit a phone. If necessary, design different responsive layouts for mobile and desktop while sharing the same underlying components and data processing logic.

Pay particular attention to:

- Chart readability on small screens.
- Touch-friendly controls.
- Long company names.
- Large financial values.
- Timeline navigation.
- Long filing lists.
- Tables and horizontal overflow.
- Mobile file selection.

During implementation, visually inspect the actual application at mobile, tablet and desktop screen sizes rather than relying only on the source code.

## 6. Architecture and technology

My current preference is a lightweight frontend-only application because the project doesn't require a database, authentication or a live external API.

Consider using:

- React
- TypeScript
- Vite
- Tailwind CSS
- Recharts
- Zod
- Vitest

These are suggestions, not strict requirements. If you believe a different technology would be better, explain why before making that decision.

The architecture should clearly separate:

- Input handling and validation.
- Data normalization.
- Duplicate and revision resolution.
- Anomaly detection.
- Financial calculations.
- Timeline and narrative generation.
- UI components.
- Source data and download functionality.

The data processing logic should be independent of the frontend so that it is maintainable, reusable and testable.

I prefer deterministic, explainable processing over using an LLM to interpret financial records at runtime. Avoid unnecessary API costs and dependencies.

If any implementation already exists, inspect it first and preserve working functionality and tested logic wherever possible.

## 7. Testing and quality assurance

FileSure explicitly mentions that they will evaluate how the application behaves with empty, incorrect and very long inputs.

We need automated tests for the processing engine, including all the intentionally planted issues in the original dataset and general edge cases.

For the supplied dataset, the expected results include:

- 19 original filing records.
- 18 unique filing IDs.
- 8 of 9 financial years with available accounts.
- One missing accounts year: FY 2020–21.
- Latest reported revenue: ₹11.246 crore.
- Latest reported profit: ₹1.023 crore.
- Latest profit margin: approximately 9.1%.
- Correct use of the revised FY 2021–22 financials.
- Detection of the suspicious FY 2023–24 financial values.
- Detection of the loan chronology inconsistency.

These are reference results for testing, not values to hardcode into the application.

Also test whether the user can complete the entire flow on both desktop and mobile.

## 8. Deployment and submission

The final application must:

- Be deployable for free.
- Have a public URL that works without signing in.
- Have a public GitHub repository containing the source code.
- Include a clear README explaining the architecture, setup, validation strategy and important design decisions.

The assignment also requires unedited AI conversations and an interview-style demonstration video. Keep this in mind throughout our work. I want to understand the architecture and the decisions we make so that I can explain them myself during the interview.

Don't fabricate AI chat histories or write a video script for me.

## 9. What I want from you first

**Do not start implementing anything yet.**

First:

1. Read the complete original assignment.
2. Inspect the sample JSON independently and verify our findings.
3. Research FileSure and relevant UI and data storytelling references.
4. Show me your proposed desktop and mobile UI layouts.
5. Explain the complete user flow.
6. Propose the validation and data processing strategy.
7. Propose the storyboard structure and narrative flow.
8. Explain the architecture and technology choices.
9. Identify anything we might have missed from the original assignment.
10. Separate essential features from optional enhancements.
11. Point out any weaknesses or unnecessary complexity in my proposed approach.

Don't just agree with everything I have suggested. If you think something can be done better, explain it and give me alternatives.

Let's discuss and finalize the approach before writing any code or modifying any project files.</WritingBlock>

**One recommendation:** Keep this new Codex conversation intact from the beginning. AI steering carries **35% of the total marks**, so your questions, feedback, disagreements, corrections and verification throughout development are an important part of the submission—not just the finished application.
