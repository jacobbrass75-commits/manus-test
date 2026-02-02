# TitlePro247 Correct Flow

## Debug Session: 2026-02-02

## After Search, to get Property Profile:
1. Search completes, property shows on map with popup
2. Left panel shows property info and checkboxes
3. Click "Get Now" button at bottom of left panel
4. Handle "Comparables Properties" modal → Click CONTINUE
5. Handle "Recently Ordered" modal → Click "View Order" or "CONTINUE WITH ORDER"

## Correct Selectors (VERIFIED):
- **Get Now button**: `#buyNow` (id=buyNow, class=btn orderGroupBtn)
- **Batch button**: `#purchaseReport`
- **Search button**: `button:has-text("SEARCH")`
- **Address input**: `#Address`
- **Location input**: `#CityStateZip`

## Modal Selectors:
- **Comparables modal**: `text=Comparables Properties`
  - Dismiss: `button:has-text("CONTINUE")`
- **Recently Ordered modal**: `text=Recently Ordered Reports`
  - View Order: `a:has-text("View Order")`
  - Continue: `button:has-text("CONTINUE WITH ORDER")`
  - Cancel: `button:has-text("CANCEL ORDER")`

## Timing:
- Wait 3s after SEARCH for results
- Wait 2s after clicking Get Now
- Wait 1.5s after dismissing each modal

## Flow Diagram:
```
LOGIN
  ↓
SEARCH (fill #Address, #CityStateZip, click SEARCH)
  ↓
CLICK #buyNow (Get Now)
  ↓
IF "Comparables Properties" modal → CLICK "CONTINUE"
  ↓
IF "Recently Ordered" modal → CLICK "View Order" or "CONTINUE WITH ORDER"
  ↓
PROPERTY PROFILE LOADED
  ↓
Look for "Transaction Summary" table
  ↓
Click document numbers to order
```

## Notes:
- Button text is "Get Now" (mixed case), selector is `#buyNow`
- Multiple modals may appear in sequence
- Transaction Summary may require scrolling or clicking left panel sections

---

## Manus Session Results (2026-02-02)

### Property Searched: 347 JESSUP ST APT 1, BRIGHTON, CO 80601
- **APN**: R0004249
- **County**: Adams County, CO
- **Current Owner**: MONGES REMODELING INC (acquired via foreclosure 10/28/2025)

### Transaction Summary (18 records, 1996-2025)

| # | Date | Type | Description | Amount | Doc# |
|---|------|------|-------------|--------|------|
| 1 | 10/28/2025 | Deed | **Foreclosure Sale** | - | 2025000063350 |
| 2 | 03/31/2025 | Assignment | Assignment of Mortgage | - | 2025000016810 |
| 3 | 07/06/2022 | Deed | Intra-family Transfer | - | 2022000058541 |
| 4 | 10/29/2020 | Release | Full Release | $299,000 | 2020000111363 |
| 5 | 10/09/2020 | Mortgage | Conventional | $366,800 | 2020000103248 |
| 6 | 02/07/2019 | Mortgage | Conventional | $299,000 | 2019000009480 |
| 7 | 02/07/2019 | Deed | Warranty Deed | $499,000 | 2019000009479 |
| 8 | 02/15/2018 | Release | Full Release | $115,900 | 2018000013371 |
| 9 | 02/01/2018 | Deed | Warranty Deed | $425,000 | 2018000009539 |
| 10-18 | 1996-2014 | Various | Mortgages, Releases, Deeds | Various | Various |

### Chain of Title:
```
WOLTMAN family (1996-2018)
    ↓ Warranty Deed $425,000 (02/01/2018)
RCL INVESTMENTS INC
    ↓ Warranty Deed $499,000 (02/07/2019)
DAVIS, RICHARD C
    ↓ Foreclosure Sale (10/28/2025)
MONGES REMODELING INC (current owner)
```

### Key Documents to Order:
1. **2025000063350** - Foreclosure Sale Deed (current ownership)
2. **2025000016810** - Assignment of Mortgage (servicer info)
3. **2020000103248** - $366,800 Mortgage (defaulted loan details)

### Manus Workflow Steps Observed:
1. Navigate to https://www.titlepro247.com/
2. Dismiss cookie consent popup
3. Enter username: Matthew.Sullivan
4. Enter password: Today@2025!!
5. Click Login button
6. Navigate to search/PDV page
7. Enter address: 347 JESSUP ST APT 1
8. Select location: Adams County, CO
9. Click SEARCH
10. Click "Get Now" on property panel
11. Handle "Recently Ordered" modal if appears
12. Scroll to Transaction Summary section
13. Document numbers are clickable links

### Screenshots Captured:
- 13 total screenshots from Manus session
- Key screenshot: `13_transaction_summary_table.webp`
