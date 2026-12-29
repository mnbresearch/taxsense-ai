/*
  TAX RATES FOR EVERY COUNTRY WE COULD READ: 146 of them.

  Headline rates, not a tax return. Every row was read from PwC's Worldwide Tax
  Summaries in December 2026, and the VAT date is the day PwC says that
  country's page was last reviewed. A rate can carry a reduced rate, a treaty or
  a sector rule behind it, so each row links the country's own page there and
  the figures are for deciding what to look at, not for filing.

  Columns: code, name, VAT or GST % (null: none; -1: no single rate), note,
  reviewed, company tax %, wording when a number is not enough, note, tax
  withheld from residents and from non-residents (dividends / interest /
  royalties), top personal rate %, note, company return due, payment due.

  Cortex carries a byte-for-byte copy of this folder (scripts/sync-engines.mjs
  there). Correct it here.
*/
type Row = [string, string, number | null, string, string, number | null, string, string, string, string, number | null, string, string, string];
const ROWS: Row[] = [
  ["AL", "Albania", 20.0, "", "2026-07-22", 15.0, "", "", "8 / 15 / 15", "8 / 15 / 15", 23.0, "", "31 March", "31 March"],
  ["AO", "Angola", 14.0, "Reduced rates apply; see corporate summary.", "2026-06-24", 25.0, "", "", "10 / 15 / 10", "10 / 15 / 10", 25, "25 (self-employed and industrial/commercial rates differ)", "Last business day of April (simplified) or May (general)", "Same dates, following year"],
  ["AR", "Argentina", 21.0, "", "2026-06-16", 35.0, "", "", "see the source", "see the source", 35.0, "", "Second week of fifth month after year end", "Monthly instalments; balance by return due date"],
  ["AM", "Armenia", 20.0, "", "2026-06-30", 18.0, "", "", "none", "5 / 10 / 10", 20.0, "", "20 April", "20 April"],
  ["AU", "Australia", 10.0, "GST.", "2026-06-30", 30.0, "", "25% for small-medium business entities.", "0 / 0 / 0 (49% on interest and some dividends without TFN)", "30 / 10 / 30 (0 on dividends already taxed)", 45.0, "", "15th day of seventh month after income year", "First day of sixth month after income year"],
  ["AT", "Austria", 20.0, "", "2026-07-23", 23.0, "", "", "0 or 27.5 / 0 or 23 or 27.5 / 0", "0 or 27.5 / 0 / 0 or 20", 55.0, "55 (until 2029, then 50)", "30 June of following year (or 1 Oct to 31 Mar via tax adviser)", "One month after annual assessment"],
  ["AZ", "Azerbaijan", 18.0, "", "2026-09-28", 20.0, "", "", "5 / 10 / 14", "5 / 10 / 14", 25.0, "", "31 March", "31 March"],
  ["BS", "Bahamas", 10.0, "", "2026-07-21", null, "none", "", "none", "none", null, "", "No CIT filing requirement", ""],
  ["BH", "Bahrain", 10.0, "", "2026-07-26", 0, "0 for most companies; 46 for oil and gas", "15% DMTT may apply.", "none", "none", null, "", "Initial estimate by 15th day of third month; final return date not set by law", "15th day of third month after year end, or filing date if later"],
  ["BD", "Bangladesh", 15.0, "", "2026-07-31", 27.5, "22.5 to 27.5 by type of company", "Several bands; see page.", "20 or 30 / 20 / 20", "20 or 30 / 20 / 20", 30.0, "", "15th day of ninth month after income year (or 15 Sept)", "Within timelines in tax administration section"],
  ["BB", "Barbados", 17.5, "", "2026-10-09", 9.0, "", "", "none / 15 / none", "5 or none / none / none", 27.5, "", "15 March (FYE Jan to Sep); 15 June (FYE Oct to Dec)", "With the return"],
  ["BE", "Belgium", 21.0, "", "2026-09-10", 25.0, "", "", "30 / 30 / 30", "30 / 30 / 30", 50, "50 (plus communal taxes of 0% to 9% of federal rate)", "30 Sept for certain year ends; else end of seventh month after FYE", "Within two months of assessment notice"],
  ["BM", "Bermuda", null, "", "2026-10-16", 15.0, "15, and only for very large groups", "15% only if subject to Bermuda CIT.", "none", "none", null, "", "Last day of tenth month after FYE (if subject to CIT)", "True-up payment due by return due date"],
  ["BO", "Bolivia", 13.0, "", "2026-07-21", 25.0, "", "Extra rates for mining, finance, insurance.", "none", "12.5 / 12.5 / 12.5", 13.0, "", "120 days after FYE", "120 days after FYE"],
  ["BA", "Bosnia and Herzegovina", 17.0, "", "2026-09-23", 10.0, "", "", "5 or 10 / 10 / 10", "5 or 10 / 10 / 10", 10, "FBiH 10; Republika Srpska 8; Brčko 10.", "FBiH: 30 days after statements deadline; RS and Brčko: within 90 days of year end", "FBiH: 20 working days after return; RS and Brčko: within 90 days"],
  ["BW", "Botswana", 14.0, "", "2026-01-09", 22.0, "", "", "10 / 10 / none", "10 / 15 / 15", 25.0, "", "Within four months after FYE", "Within four months after FYE"],
  ["BR", "Brazil", -1, "Several taxes: IPI, PIS and COFINS, ICMS, ISS. A reform is being phased in.", "2026-09-23", 34.0, "", "IRPJ 25% plus CSLL 9%.", "10 / 15 to 22.5 / none", "10 / 15 / 15", 27.5, "", "Last working day of July", "Generally last working day of March of following year"],
  ["BN", "Brunei", null, "", "2026-08-03", 18.5, "", "55% on petroleum operations income.", "none", "none / 2.5 / 10", null, "", "30 June of relevant assessment year", "30 June of relevant assessment year"],
  ["BG", "Bulgaria", 20.0, "", "2026-08-02", 10.0, "", "", "EU resident: 0 / 10 / 10 (0 to associated company under EU rules)", "5 / 10 / 10", 10.0, "", "1 March to 30 June of following year", "30 June of following year"],
  ["CV", "Cabo Verde", 15.0, "", "2026-05-29", 20.4, "", "20% plus 2% surcharge.", "none / 20 / 20", "none / 20 / 20", 27.5, "", "31 May", "31 May"],
  ["KH", "Cambodia", 10.0, "", "2026-04-02", 20.0, "", "", "none / 15 (except registered financial institutions) / 15", "14 / 14 / 14", 20.0, "", "Within three months of year end", "Within three months of year end"],
  ["CM", "Cameroon", 19.25, "", "2026-08-14", 33.0, "", "", "16.5 / 0 / 16.5", "16.5 / 16.5 / 15", 38.5, "", "15 March, 15 April or 15 May (by taxpayer unit)", "With the return"],
  ["CA", "Canada", 5, "5% federal GST; 13 to 15% where a province has harmonised, and some provinces add their own tax.", "2026-06-12", 15.0, "15 federal", "Provincial 8-15%, not federally deductible.", "none", "25 / 25 / 25 (interest to an unrelated lender is often 0)", 54.8, "Federal 33; provincial/territorial top rates 11.5 to 21.8.", "Six months after taxation year end", "Generally two months after taxation year end"],
  ["KY", "Cayman Islands", null, "", "2026-11-25", null, "none", "", "none", "none", null, "", "No CIT filing requirement", ""],
  ["TD", "Chad", 18.0, "", "2024-08-12", 35.0, "", "", "20 / none / none", "20 / 25 / 25 (less within CEMAC)", 30.0, "", "30 April", "15 May"],
  ["CL", "Chile", 19.0, "", "2026-10-30", 25.0, "25 or 27", "", "none", "35 / 4 or 35 / 30", 40.0, "", "30 April", "30 April"],
  ["CN", "China", 13.0, "Depends on goods/services type.", "2026-07-22", 25.0, "", "", "none", "10 / 10 / 10", 45.0, "", "Within five months after tax year end (provisional filings within 15 days)", "Within five months after tax year end"],
  ["CO", "Colombia", 19.0, "", "2026-07-21", 35.0, "", "", "0 to 20", "20 / 20 / 20", 39.0, "", "April to May, depending on NIT", "Varies by last NIT digits"],
  ["CD", "Congo (Democratic Republic)", 16.0, "", "2026-04-21", 30.0, "", "", "10 or 20 / 0 / 20", "10 or 20 / 0 or 20 / 20", 40.0, "", "30 April", "30 April"],
  ["CG", "Congo (Republic)", 18.9, "18% VAT plus 5% surtax.", "2026-08-07", 28.0, "", "", "15 / 0 / 0", "15 / 5 or 20 / 10 or 20", 40.0, "", "20 May", "20 May"],
  ["CR", "Costa Rica", 13.0, "", "2026-06-30", 30.0, "", "", "15 / none / none", "15 / 15 / 25", 25, "", "15 March (varies by FYE)", "15 March"],
  ["HR", "Croatia", 25.0, "", "2026-08-27", 18.0, "", "10% for companies with revenue of EUR 1m or less.", "0 / 0 / 0", "10 / 15 / 15", 36, "10 to 36 (depends on income type and residence)", "Within four months of year end", "By return submission deadline"],
  ["CY", "Cyprus", 19.0, "", "2026-08-04", 15.0, "", "From 1 Jan 2026; 12.5 before.", "0 / 17 (passive interest, to 31 Dec 2025; else 0) / 0", "0 / 0 / 10", 35.0, "", "31 Jan of second year after assessment year (2026 onward)", "With the return"],
  ["CZ", "Czechia", 21.0, "", "2026-07-27", 21.0, "", "Periods from 2024; 19 before.", "15 / 0 / 0", "15 / 15 / 15 (35 where there is no treaty)", 23.0, "", "Three months after period end (four if e-filed; six for audited or advisor-filed)", "With the return"],
  ["CI", "Côte d'Ivoire", 18.0, "", "2026-09-09", 25.0, "", "", "15 / 18 / none", "15 / 18 / 20", 32.0, "", "30 June (audited) or 30 May (others)", "September after FYE (depends on sector and office)"],
  ["DK", "Denmark", 25.0, "", "2026-07-31", 22.0, "", "", "27 / 22 / 22", "27 / 22 / 22", 60.5, "Up to 57 (60.5 including labour market tax)", "Six months after accounting year end", "20 November of year following income year"],
  ["DO", "Dominican Republic", 18.0, "", "2026-08-25", 30.0, "", "", "10 / none / none", "10 / 10 / 15", 25.0, "25 (27 from FY 2027)", "120 days after year end", "120 days after year end"],
  ["EC", "Ecuador", 15.0, "", "2026-07-23", 22.0, "22, 25 or 28", "Depends on shareholder structure.", "0 or 12 / 0 to 2 / 10", "10 / 0 or 25 / 0, 25, or 37", 37.0, "", "10 to 28 April", "10 to 28 April"],
  ["EG", "Egypt", 14.0, "", "2026-08-17", 22.5, "", "", "5 or 10 / none / none", "5 or 10 / 20 / 20", 27.5, "", "Within four months of FYE", "Within four months of FYE"],
  ["SV", "El Salvador", 13.0, "", "2026-09-27", 30.0, "", "", "5 / 10 / 5 or 10", "5 / 10 or 20 / 20 (to a tax haven: 25 / 10 or 25 / 25)", 30.0, "", "30 April", "30 April"],
  ["GQ", "Equatorial Guinea", 15.0, "", "2025-11-21", 25.0, "", "", "10", "15 / 15 / 10", 25.0, "", "30 April (unaudited); 30 June (audited)", "15 days after return submission"],
  ["EE", "Estonia", 24.0, "", "2026-05-29", 22.0, "", "Undistributed profits tax exempt.", "0 / 0 / 0", "0 / 0 / 10", 22.0, "", "10th day of month after taxable distribution or payment", "With the return"],
  ["SZ", "Eswatini", 15.0, "", "2026-11-17", 27.5, "", "25% for year-ends after 1 July 2024.", "none", "15 / 10 / 15", 33.0, "", "Within 120 days of 30 June", "Usually stated on tax assessment"],
  ["ET", "Ethiopia", 15.0, "", "2026-07-15", 30.0, "", "", "10 / 5 or 10 / 5", "15 / 10 / 10", 35.0, "", "Last day of fourth month after year end", "With the return"],
  ["FI", "Finland", 25.5, "", "2026-09-09", 20.0, "", "", "depends on the case", "see the source", 52, "Residents: progressive, up to about 52; non-residents: 35.", "Within four months of end of period-end month", "3rd day of second month after assessment completed"],
  ["FR", "France", 20.0, "Listed as turnover tax.", "2026-04-24", 25.0, "", "", "none", "25 / 0 / 25", 45.0, "45 (plus surtax and social surcharges)", "End of May following year (31 Dec year end)", "15 May following year (31 Dec year end)"],
  ["GA", "Gabon", 18.0, "", "2026-08-06", 30.0, "", "35% for oil, gas, mining.", "20 / 20 / subject to CIT", "25 / 25 / 25", 35.0, "35 (plus 5% complementary tax on salaries)", "30 April", "30 April"],
  ["GE", "Georgia", 18.0, "", "2026-09-02", 15.0, "", "20 for banks and similar lenders.", "none", "5 / 5 / 5", 20.0, "", "15th day of month after taxable transaction", "With the return"],
  ["DE", "Germany", 19.0, "", "2026-06-30", 15.825, "15.825 with the solidarity surcharge", "Local trade tax adds 8.75 to 20.3%, so about 30 in all.", "25 / 25 / 0", "25 / 0 / 15", 45.0, "Plus a solidarity surcharge at higher incomes.", "31 July (end of February via tax adviser)", "As stated on assessment notice"],
  ["GH", "Ghana", 15.0, "Plus NHIL 2.5 and GETFL 2.5 levies.", "2026-10-27", 25.0, "", "", "8 / 8 / 15", "8 / 8 / 15", 35.0, "Residents 35; non-residents 25.", "Within four months of FYE", "At time of filing annual return"],
  ["GI", "Gibraltar", null, "", "2026-08-22", 15.0, "", "20% for utilities and dominant-position firms.", "none", "none", 25, "Lower of allowances-based (14 to 39) and gross-income-based (6 to 28); max effective 25.", "Nine months after FYE", "With return (nine months after FYE)"],
  ["GR", "Greece", 24.0, "", "2026-09-08", 22.0, "", "", "5 / 15 / 20", "5 / 15 / 20", 44, "Marginal 44.", "15 March to 15 July following tax year end", "February (if paid in instalments)"],
  ["GL", "Greenland", null, "", "2026-11-25", 25.0, "", "6% surcharge on underpaid tax.", "36 to 44 / 25 / 30", "36 to 44 / 25 / 30", null, "10% plus municipal tax.", "1 May (15 June via web portal) for calendar year companies", "20 November of following year"],
  ["GT", "Guatemala", 12.0, "", "2026-06-09", 25.0, "25 on net income; 7 on gross (optional)", "Simplified system on gross income.", "none", "5 / 10 / 15", 7.0, "", "31 March", "31 March (earnings system); none under simplified system"],
  ["GG", "Guernsey", null, "GST proposed for 2028, under debate.", "2026-09-21", 0.0, "", "10 or 20 for specified activities.", "0 / 0 / none", "0 / 0 / none", 20.0, "", "30 November of following year (2026 onward)", "Within 30 days of final assessment"],
  ["GY", "Guyana", 14.0, "", "2026-06-02", 25.0, "", "", "0 / 0 / 0", "20 / 20 / 20", 35.0, "", "30 April", "30 April"],
  ["HN", "Honduras", 15.0, "Listed as sales tax.", "2026-08-10", 25.0, "", "Plus 5% surcharge above HNL 1m.", "10 / 10 / 25", "10 / 10 / 25", 25.0, "", "30 April", "30 April"],
  ["HK", "Hong Kong", null, "", "2026-07-22", 16.5, "", "8.25 on the first HKD 2 million.", "0 / 0 / 0", "0 / 0 / 2.475 to 4.95", 16.0, "", "Usually within a month of early-April issue", "Usually November of year return issued (31 Dec YE)"],
  ["HU", "Hungary", 27.0, "", "2026-07-01", 9.0, "", "", "none", "none", 15.0, "", "Last day of fifth month after FY end (31 May)", "With the return"],
  ["IS", "Iceland", 24.0, "", "2026-06-22", 20.0, "", "", "22 / 22 / 0", "20 / 12 / 20", 31.35, "31.35 (plus municipal tax)", "31 May", "1 November and 1 December"],
  ["IN", "India", 18.0, "Also 5%, 40% demerit/luxury, special metal rates.", "2026-05-11", 22.0, "22 to 30 for a domestic company; 35 for a foreign one", "Plus surcharge and cess. 15 or 22 are optional regimes.", "10 / 10 / 10", "20 / 4 to 20 / 20", 39, "New regime 39; old regime 42.744 (incl. surcharge and cess)", "31 Oct of succeeding year (30 Nov if international transactions)", "Before return submission"],
  ["ID", "Indonesia", 12.0, "", "2026-06-11", 22.0, "", "", "10 or exempt (individual), exempt (corporate) / 10, 15, or 20 / 15", "20 / 20 / 20", 35.0, "", "End of fourth month after book year end", "Before CIT return submission"],
  ["IQ", "Iraq", -1, "Sales tax varies by good/service.", "2026-06-24", 15.0, "", "35 for certain oil and gas companies.", "none / 1.8 to 10 / 1.8 to 10", "none / 15 / 15", 15.0, "", "31 May", "Within 3 days of assessment date"],
  ["IE", "Ireland", 23.0, "", "2026-10-07", 12.5, "12.5 on trading income", "25 on other income.", "25 / 20 / 20", "25 / 20 / 20", 40.0, "", "Within nine months after accounting period end", "With the return"],
  ["IM", "Isle of Man", 20.0, "", "2026-09-24", 0.0, "", "10 or 20 for specified activities.", "0 (single figure)", "0", 21.0, "", "One year and one day after accounting period end", "With the return"],
  ["IL", "Israel", 18.0, "", "2026-06-29", 23.0, "", "", "0 or 23 / 23 / 30", "25 or 30 / 23 / 23 (non-treaty)", 50.0, "", "Within five months after tax year end", "Not specified (paying by end of first month avoids interest)"],
  ["IT", "Italy", 22.0, "", "2026-07-13", 24.0, "", "", "0 / 0 or 26 / 0", "0 or 26 / 0 or 26 / 0 or 30", 43.0, "", "End of 10th month after tax year end", "Last day of sixth month after tax year end"],
  ["JM", "Jamaica", 15.0, "General consumption tax (GCT)", "2026-09-29", 33.33, "33.33 regulated; 25 unregulated", "Building societies 30.", "0 or 15 / 0 or 25 / 0", "15 / 33⅓ / 33⅓", 30.0, "", "15 March following year of assessment", "15 March following year of assessment"],
  ["JP", "Japan", 10.0, "Consumption tax.", "2026-08-07", 23.2, "", "", "20 / 20 / 0", "15 / 20 / 20", 45.0, "45 (plus 2.1% surtax)", "Within two months after accounting period end", "With the return"],
  ["JE", "Jersey", 5.0, "GST.", "2026-07-22", 0.0, "", "10 or 20 for specified activities.", "none", "none", 20.0, "", "30 November following year of assessment (MCIT: 12 months after YE)", "30 Sept (large remitters) or 30 Nov (others); MCIT: 12 months after YE"],
  ["JO", "Jordan", 16.0, "Listed as sales tax.", "2026-07-05", 20.0, "", "35 banks; 24 some sectors.", "see the source", "see the source", 30.0, "", "Before end of fourth month after tax period end", "Same (advance payments if gross income above JOD 1m)"],
  ["KZ", "Kazakhstan", 16.0, "", "2026-07-23", 20.0, "", "", "none", "15 / 15 / 15", 15.0, "", "31 March", "10 April"],
  ["KE", "Kenya", 16.0, "", "2026-07-17", 30.0, "", "", "5 / 10 to 25 / 5", "15 / 15 to 25 / 20 (repatriated income tax: 15)", 35.0, "", "Within six months of FYE", "Within four months of FYE"],
  ["XK", "Kosovo", 18.0, "", "2026-08-07", 10.0, "", "", "none / 10 / 10", "none / 10 / 10", 10.0, "", "31 March", "31 March"],
  ["KW", "Kuwait", null, "", "2026-07-22", 15.0, "", "", "none", "none", null, "", "By 15th day of fourth month after tax period end", "With declaration or in four instalments; additional tax within 30 days of assessment"],
  ["LA", "Laos", 10.0, "", "2026-08-07", 20.0, "", "", "10 / 10 / 5", "10 / 10 / 5", 25.0, "", "20 July and 31 December of the year", "By March of following year (after audit submission)"],
  ["LV", "Latvia", 21.0, "", "2026-06-30", 20.0, "", "Payable only when profits distributed.", "none", "0 / 0 / 0 (to a tax haven: 20 / 20 / 20)", 36.0, "", "20th day of following monthly or quarterly period", "23rd day of following tax period"],
  ["LB", "Lebanon", 11.0, "", "2026-07-01", 17.0, "", "", "10 / 10 / none", "10 / 10 / 8.5", 25, "25 (business profits tax); 25 (employment tax, withheld)", "31 March (entities); 31 May (capital companies)", "With the return"],
  ["LR", "Liberia", 13.0, "GST; 15% VAT replaces it 1 Jan 2027.", "2026-09-24", 25.0, "", "", "15 / 15 / 15", "15 / 15 / 15", 25, "Resident 25; non-resident 20.", "Last day of third month after tax year end", "With the return"],
  ["LY", "Libya", null, "", "2026-11-30", 20.0, "", "", "none", "none", 10.0, "", "Within 4 months of year end, or 1 month after audit report if earlier", "Final quarterly payment after assessment"],
  ["LI", "Liechtenstein", 8.1, "", "2026-06-09", 12.5, "", "", "none", "none", 22.4, "", "1 July (extension possible)", "Within 30 days of receiving assessment"],
  ["LT", "Lithuania", 21.0, "", "2026-11-25", 17.0, "", "", "none", "17 / 10 / 10 (0 / 0 / 0 if conditions met)", 32.0, "32 (individual activity income has its own rates)", "15th day of sixth month after tax period", "With the return"],
  ["LU", "Luxembourg", 17.0, "", "2026-07-31", 23.87, "", "Incl. surtax and municipal tax; FY2025.", "15 / 0 / 0", "15 / 0 / 0", 42.0, "42 (plus 9% solidarity tax)", "31 December of following year", "End of month after assessment receipt"],
  ["MO", "Macao", null, "", "2026-06-02", 12.0, "", "", "none", "none", 12.0, "", "Group B: 31 March; Group A: 31 July", "About one month after final assessment"],
  ["MG", "Madagascar", 20.0, "", "2025-11-18", 20.0, "", "", "0 / 20 / 0", "10 / 20 / 10", 20.0, "", "15 May (Dec YE); 15 Nov (June YE); otherwise four months", "With the return"],
  ["MY", "Malaysia", 10.0, "Sales tax; service tax 8.", "2026-06-16", 24.0, "", "", "0 / 0 / 0", "0 / 0 or 15 / 10", 30.0, "", "Seven months from account closing", "With the return"],
  ["MT", "Malta", 18.0, "", "2026-09-30", 35.0, "", "", "0 or 15 / 0 / 0", "0 / 0 / 0", 35.0, "", "Later of nine months after period end or 31 March (extensions may apply)", "With the return"],
  ["MR", "Mauritania", 16.0, "", "2026-08-07", 25.0, "", "", "10 / 10 / none", "10 / 10 / 15", 40.0, "", "31 March of following year", "30 September of following year"],
  ["MU", "Mauritius", 15.0, "", "2026-06-15", 15.0, "", "3% for goods exporters; extra levies.", "0 / 0 / 10", "0 / 15 / 15", 20.0, "20 (plus Fair Share Contribution)", "Within six months of FYE", "With the return"],
  ["MX", "Mexico", 16.0, "", "2026-08-06", 30.0, "", "", "10 / 0.90 / none", "10 / 4.9 to 35 / 5 to 35", 35.0, "Residents up to 35; non-residents vary (salaries up to 30)", "31 March", "31 March"],
  ["MD", "Moldova", 20.0, "", "2026-06-24", 12.0, "", "", "6 / 12 / 12", "6 / 12 / 12", 12.0, "", "25th day of third month after tax period", "With the return"],
  ["MN", "Mongolia", 10.0, "", "2026-06-08", 25.0, "", "", "10 / 10 / 10", "20 / 20 / 20", 20.0, "", "Quarterly/semi-annual by 20th of next month; annual by 10 February", "With the return"],
  ["ME", "Montenegro", 21.0, "", "2026-08-07", 15.0, "", "", "15 / none / none", "15 / 15 / 15 (to a tax haven: 30 / 30 / 30)", 15.0, "", "Three months after tax year closes", "With the return"],
  ["MA", "Morocco", 20.0, "", "2026-04-30", 35.0, "", "", "none (to CIT companies) / 20 / none", "11.25 / 10 / 10", 37.0, "", "Within three months after fiscal year closes", "With the return"],
  ["MZ", "Mozambique", 16.0, "", "2026-08-11", 32.0, "", "10% reduced rate for agriculture and similar.", "20 / 20 / 20", "20 / 20 / 20", 32.0, "Residents 32; non-residents 20.", "Last working day of May", "With the return"],
  ["MM", "Myanmar", 5.0, "Commercial tax, not VAT.", "2026-09-09", 22.0, "", "", "0 / 0 / 10", "0 / 15 / 15", 25.0, "", "Within three months of FYE", "Within 21 days of IRD notice"],
  ["NA", "Namibia", 15.0, "", "2026-07-16", 31.0, "", "30% for financial years from 2025.", "none", "10 or 20 / 10 / 10", 37.0, "", "Within seven months of FYE", "With the return"],
  ["NL", "Netherlands", 21.0, "", "2026-05-29", 25.8, "", "", "15 / 0 / 0", "15 / 0 / 0", 49.5, "", "About five months after FYE", "Within six weeks of assessment"],
  ["NC", "New Caledonia", 11.0, "General consumption tax (TGC)", "2026-09-09", 30.0, "", "", "21 / 19.5 / 19.5", "21 / 0 / 0", 40.0, "", "Four months after FYE (30 April for calendar year)", "With the return"],
  ["NZ", "New Zealand", 15.0, "GST.", "2026-07-06", 28.0, "", "", "33 / 28 / 0", "30 / 15 / 15", 39.0, "", "7 July (1 Oct to 31 Mar balance dates); other dates vary", "7 February (31 Mar to 30 Sep balance dates); other dates vary"],
  ["NI", "Nicaragua", 15.0, "", "2026-08-04", 30.0, "", "", "15 / 15 / 15", "15 / 15 / 15", 30.0, "Residents 30; non-residents 20.", "Within two months after FYE", "With the return"],
  ["NG", "Nigeria", 7.5, "", "2026-05-29", 30.0, "", "0% for small companies.", "10 / 10 / 10", "10 / 10 / 10 (7.5 under some treaties)", 25.0, "", "Within six months of FYE", "On or before filing due date"],
  ["MK", "North Macedonia", 18.0, "", "2026-07-23", 10.0, "", "", "none", "10 / 10 / 10", 10.0, "", "End of February (15 March if electronic)", "Within 30 days of return deadline"],
  ["NO", "Norway", 25.0, "", "2026-06-25", 22.0, "", "25% for certain financial-sector companies.", "none", "25 / 15 / 15", 39.8, "", "End of May of following year (end April for petroleum)", "Within three weeks after assessment made public"],
  ["OM", "Oman", 5.0, "Subject to exemptions and zero ratings.", "2026-07-07", 15.0, "", "", "none", "10 / 10 / 10", null, "None now. 5% above OMR 42,000 is set to start on 1 January 2028.", "Within four months of period end", "With final return"],
  ["PK", "Pakistan", 18.0, "Services 15-16% by province.", "2026-08-24", 29.0, "", "", "15 / 20 / 0", "15 / 10 / 15", 35.0, "Salaried 35; non-salaried 45 (surcharge may apply)", "31 December (30 June YE); 30 September (31 Dec YE)", "With the return"],
  ["PS", "Palestine", 16.0, "", "2026-08-12", 15.0, "", "20% for telecoms and monopoly or franchised firms.", "none / 10 / 10", "none / 10 / 10", 15.0, "", "30 April of following year", "With the return"],
  ["PA", "Panama", 7.0, "Movable goods and services transfer tax.", "2026-08-04", 25.0, "", "", "5, 10, or 20 / none / none", "5, 10, or 20 / 12.5 / 12.5", 25.0, "", "Three months after FYE", "Three months after accounting period close"],
  ["PG", "Papua New Guinea", 10.0, "GST.", "2026-09-23", 30.0, "", "Same rate for residents and non-residents.", "0 / 15 / 0", "15 / 15 / 10 (30 to associates)", 42.0, "", "Six months after YE (companies); three/nine months for others", "Within 30 days of assessment notice"],
  ["PY", "Paraguay", 10.0, "5% on some immovables, medicines, agri goods.", "2026-10-19", 10.0, "", "", "8 on dividends", "15 / 4.5 or 15 / 15", 10, "8, 9, 10.", "Fourth month after FYE", "Varies within fourth month (by taxpayer ID)"],
  ["PE", "Peru", 18.0, "", "2026-07-13", 29.5, "", "", "none", "5 / 4.99 / 30", 30.0, "", "First week of April", "With the return"],
  ["PH", "Philippines", 12.0, "", "2026-08-01", 25.0, "", "", "0 / 10, 15, or 20 / 20", "15 or 25 / 20 / 25", 35.0, "", "15th day of fourth month after taxable year close", "With the return"],
  ["PL", "Poland", 23.0, "", "2026-08-11", 19.0, "", "", "19 / none / none", "19 / 20 / 20", 32.0, "32 (plus 4% solidarity tax above PLN 1m)", "Within three months after tax year end", "With the return"],
  ["PT", "Portugal", 23.0, "", "2026-07-24", 19.0, "", "", "25 / 25 / 25", "25 / 0 or 25 / 0 or 25", 48.0, "Residents 48 (plus solidarity surtaxes); non-residents 25 on certain Portuguese-source income.", "Last day of fifth month after tax year end", "With the return"],
  ["PR", "Puerto Rico", 11.5, "4% for B2B and designated services.", "2026-08-07", 37.5, "", "18.5 plus 19% surtax over USD 275,000.", "none", "15 (individual) or 10 (corporate) / 29 / 29", 33.0, "33 (plus 5% gradual adjustment tax)", "Regular: 15th day of fourth month; exempt: sixth month; pass-through: third month", "With the return"],
  ["QA", "Qatar", null, "", "2026-09-17", 10.0, "", "35% minimum for petrochemical and petroleum.", "none", "0 / 5 / 5", null, "", "Four months after accounting period end", "With the return"],
  ["RO", "Romania", 21.0, "", "2026-09-25", 16.0, "", "", "16 / none / none", "16 / 16 / 16", 10.0, "", "25 June (calendar year); otherwise 25th day of sixth month", "25th day of sixth month after FYE"],
  ["RW", "Rwanda", 18.0, "", "2026-09-23", 28.0, "", "", "15 / 15 / 15", "15 / 15 / 15", 30.0, "", "Three months after tax period", "With the return"],
  ["LC", "Saint Lucia", 12.5, "", "2026-10-12", 30.0, "", "", "none", "0 / 15 / 25", 30.0, "", "Three months after FYE", "With the return"],
  ["SA", "Saudi Arabia", 15.0, "5% before 1 July 2020.", "2026-07-29", 20.0, "", "", "none", "5 / 5 / 15", null, "", "120 days after year end", "With the return"],
  ["SN", "Senegal", 18.0, "", "2026-08-07", 30.0, "", "", "10 / 6 to 16 / 20", "10 / 6 to 16 / 20", 43.0, "", "30 April", "15 June"],
  ["RS", "Serbia", 20.0, "", "2026-08-07", 15.0, "", "", "none", "20 / 20 / 20 (to a tax haven: 20 / 25 / 25)", 20, "10 to 20 (by income type)", "180 days after tax year end", "With the return"],
  ["SG", "Singapore", 9.0, "GST.", "2026-07-02", 17.0, "", "", "none", "0 / 15 / 10", 24.0, "", "30 November", "Within one month after assessment notice"],
  ["SK", "Slovakia", 23.0, "", "2026-09-09", 24.0, "", "", "0 or 10 / 0 or 19 / 0", "7 to 35 / 19 or 35 / 19 or 35", 35.0, "", "Three months after FYE, extension possible", "With the return"],
  ["SI", "Slovenia", 22.0, "", "2026-07-15", 22.0, "", "", "none", "15 / 15 / 15", 50.0, "", "End of third month after tax year end", "End of fourth month after tax year end"],
  ["ZA", "South Africa", 15.0, "", "2026-05-29", 27.0, "", "", "20 / 0 / 0", "20 / 15 / 15", 45.0, "", "Within one year after tax year end", "Within six months after tax year end"],
  ["KR", "South Korea", 10.0, "", "2026-06-04", 25.0, "", "", "0 / 14 / 0 (individuals: 14% dividends and interest)", "20 / 20 / 20 (14% on some bond interest; 0 on government bonds)", 45.0, "", "Within three months after FYE (interim: two months after six months)", "With filing of return"],
  ["ES", "Spain", 21.0, "", "2026-06-30", 25.0, "", "", "19 / 19 / 19 or 24", "19 / 19 / 19 or 24", 47.0, "Residents 47 (withholding max; up to 54 in some regions); non-residents 24.", "25 days after six months following tax year end", "With the return"],
  ["SE", "Sweden", 25.0, "", "2026-09-22", 20.6, "", "", "none", "30 / 0 / 20.6", 20.0, "State tax on income above a threshold; municipal tax of about a third comes on top.", "1 July for September to December year ends; other year ends have other dates", "90 days after the assessment decision"],
  ["CH", "Switzerland", 8.1, "", "2026-07-01", 8.5, "8.5 federal; 11.66-20.54 overall", "Depends on canton and commune.", "0 to 35 / 0 to 35 / 0", "0 to 35 / 0 to 35 / 0", 43.2, "Federal 11.5; overall max 21.9 to 43.2 depending on canton.", "Varies by canton, usually 6 to 9 months after year end", "Provisional federal tax by 31 March; the final date varies by canton"],
  ["TW", "Taiwan", 5.0, "Listed as 5% for general industries.", "2026-08-20", 20.0, "", "", "none / 10 / 10", "21 / 15 or 20 / 20", 40.0, "Residents 40; non-residents 18/20/21 by income type.", "Five months after year end", "With the return"],
  ["TZ", "Tanzania", 18.0, "Mainland B2C 16% on hold; Zanzibar 15/18%.", "2026-09-09", 30.0, "", "", "5 or 10 / 10 / 5, 10, or 15", "5 or 10 / 10 / 10 or 15", 30.0, "Residents 30; non-resident employment 15; non-resident total income 30.", "Six months after year end", "With the return"],
  ["TH", "Thailand", 7.0, "", "2026-08-24", 20.0, "", "", "10 / 1 / 3", "10 / 15 / 15", 35.0, "", "150 days after year end", "With the return"],
  ["TT", "Trinidad and Tobago", 12.5, "", "2026-06-02", 30.0, "", "35% for commercial banks and petrochemicals.", "0 / 0 / 0", "3 or 8 / 15 / 15", 30, "25 up to TTD 1m; 30 above.", "30 April of the following year", "30 April of the following year"],
  ["TN", "Tunisia", 19.0, "", "2026-11-28", 20.0, "", "", "individual 10, company 0 / 0 or 20 / 3 or 10 (fees)", "10 / 10 or 20 / 15 or 25", 40.0, "", "25 March of the following year (25 June if the accounts are audited by law)", "With the return"],
  ["TR", "Türkiye", 20.0, "", "2026-09-09", 25.0, "", "30% for financial-sector companies.", "none", "15 / 10 / 20", 40.0, "", "30th day of the fourth month after year end", "With the return"],
  ["UG", "Uganda", 18.0, "", "2026-10-22", 30.0, "", "", "15 / 15 / none", "15 / 15 / 15", 40.0, "", "Six months after year end", "With the return"],
  ["UA", "Ukraine", 20.0, "", "2026-06-30", 18.0, "", "25% for financial institutions (2025); 50% banks (2026)", "none", "15 / 15 / 15", 18.0, "", "60 days after year end for the year; 40 days after each quarter", "10 days after the return deadline"],
  ["AE", "United Arab Emirates", 5.0, "", "2026-11-25", 9.0, "", "", "0 / 0 / 0", "0 / 0 / 0", null, "", "Nine months after the tax period ends", "Nine months after the tax period ends"],
  ["GB", "United Kingdom", 20.0, "", "2026-07-23", 25.0, "", "", "0 / 20 / 20", "0 / 20 / 20", 45.0, "45 (dividend rates differ; Scotland has its own bands)", "12 months after the accounting period ends", "9 months and 1 day after it ends; large companies pay in instalments"],
  ["US", "United States", null, "No national VAT. Most states have a sales tax; see US sales tax.", "2026-09-04", 21.0, "21 federal", "States add 0 to 11.5%.", "none", "30 / 30 / 30", 37.0, "", "15th day of the fourth month after year end (15 April); six-month extension available", "15th day of the fourth month after year end"],
  ["UY", "Uruguay", 22.0, "Reduced 10% rate for certain goods/services.", "2026-09-02", 25.0, "", "", "0, 7, or 12 / 0, 7, or 12 / 0 or 12", "0 or 7 / 0 to 12 / 0 or 12 (25 to tax havens)", 36.0, "Residents 36; non-residents 12.", "End of the fourth month after year end", "With the return"],
  ["UZ", "Uzbekistan", 12.0, "", "2026-08-27", 15.0, "", "", "5 / none / none", "10 / 10 / 20", 12.0, "", "", ""],
  ["VE", "Venezuela", 16.0, "", "2026-09-30", 34.0, "", "", "34 / 0 or 5 / 0", "34 / see summary / see summary", 34.0, "", "Three months after year end", "With the return"],
  ["VN", "Vietnam", 10.0, "", "2026-09-23", 20.0, "", "", "see the source", "see the source", 35.0, "Residents up to 35 (employment income); non-residents flat 20.", "Last day of the third month after year end", "With the return"],
  ["ZM", "Zambia", 16.0, "", "2026-11-25", 30.0, "", "", "15 / 15 / 15", "20 / 20 / 20", 37.0, "", "21 June after the charge year ends", "With the return"]
];
export const RATES_AS_OF = "2026-12-29";
export interface CountryTax {
  cc: string; name: string;
  vat: { rate: number | null; none: boolean; note: string; reviewed: string };
  company: { rate: number | null; say: string; note: string; returnDue: string; payBy: string };
  withheld: { resident: string; nonResident: string };
  personal: { top: number | null; note: string };
  source: string;
}
const SLUG: Record<string, string> = { AE: "united-arab-emirates", GB: "united-kingdom", US: "united-states", CN: "peoples-republic-of-china", KR: "republic-of-korea", HK: "hong-kong-sar", MO: "macau-sar", CD: "democratic-republic-of-the-congo", CG: "republic-of-congo", CI: "ivory-coast", CZ: "czech-republic", SK: "slovak-republic", BS: "bahamas", LA: "lao-pdr", LR: "liberia", TZ: "tanzania", TR: "turkey", GG: "guernsey", JE: "jersey", IM: "isle-of-man", PS: "palestinian-territories", NA: "namibia", UZ: "uzbekistan" };
const slug = (cc: string, name: string) => SLUG[cc] ?? name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f']/g, "").replace(/[^a-z]+/g, "-");
export const COUNTRY_TAX: readonly CountryTax[] = ROWS.map(([cc, name, vat, vn, vr, cit, cs, cn, wr, wn, pit, pn, due, pay]) => ({
  cc, name,
  vat: { rate: vat === -1 ? null : vat, none: vat === null, note: vn, reviewed: vr },
  company: { rate: cit, say: cs || (cit === null ? "none" : `${cit}`), note: cn, returnDue: due, payBy: pay },
  withheld: { resident: wr, nonResident: wn }, personal: { top: pit, note: pn },
  source: `https://taxsummaries.pwc.com/${slug(cc, name)}`,
}));
const BY = new Map(COUNTRY_TAX.map((c) => [c.cc, c]));
export const taxOf = (cc: string): CountryTax | null => BY.get(cc) ?? null;
const ALSO: Record<string, string> = { uk: "GB", england: "GB", britain: "GB", usa: "US", america: "US", uae: "AE", dubai: "AE", korea: "KR", turkey: "TR", holland: "NL", "czech republic": "CZ", "ivory coast": "CI", "united states of america": "US", ksa: "SA", "viet nam": "VN" };
export function findTaxCountry(q: unknown): CountryTax | null {
  const s = String(q ?? "").trim();
  if (!s || s.length > 60) return null;
  if (s.length === 2) { const u = s.toUpperCase(); const hit = BY.get(u === "UK" ? "GB" : u === "EL" ? "GR" : u); if (hit) return hit; }
  const l = s.toLowerCase().replace(/^the\s+/, "").replace(/\./g, "");
  return BY.get(ALSO[l] ?? "") ?? COUNTRY_TAX.find((c) => c.name.toLowerCase() === l) ?? null;
}
/** "20%", "none", "no single rate" */
export const vatText = (c: CountryTax): string => (c.vat.none ? "none" : c.vat.rate === null ? "no single rate" : `${c.vat.rate}%`);
