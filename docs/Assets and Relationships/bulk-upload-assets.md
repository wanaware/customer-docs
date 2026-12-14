---
title: Bulk upload Assets
excerpt: Import CSV or XLSX files, check each row and retry only the Assets that need it.
deprecated: false
hidden: false
metadata:
  title: Bulk upload Assets | WanAware Documentation
  description: Map columns, review corrections and check which Assets were created in Inventory or Discovery.
  keywords:
    - bulk upload assets
    - asset upload failed
    - import assets
    - upload inventory
    - confirm and upload
  robots: index
---

<!-- kb-meta
content-type: workflow
audience: customer administrator, engineer
permission: create assets
product-area: Assets
content-owner: Product
review-owner: Support
last-verified: 2026-09-03
last-verified-release: pending
screenshot-set: assets-bulk-upload
video-status: planned
release-status: draft
-->

**Outcome:** Import several Assets from CSV or XLSX files and check which rows created records.

**For:** Customer administrators and engineers
**Permission:** `create assets`
**Time:** 10–30 minutes, plus processing time
**Changes made:** Confirming the upload or submitting corrections can create shared Assets. You can review rows first.

## Before you start

Search for the Assets in Inventory and Discovery to avoid duplicates. Use one Asset Type per file and one Asset per row. You can add several files in the same upload.

## Prepare and check the file

1. Open **Functions → Assets**. Choose **Inventory** to add Assets directly or **Discovery** if your team needs to review them first.
2. Select **+ Add Asset → Add Bulk Asset**.

![Bulk Upload Inventory Assets page with file selection, template browsing, and the pre-upload safety message.](https://files.readme.io/01c4b1b1bc946dedd993a89a0f20fab4cb6277fa2b964cdbb814afa983b906d3-bulk-import-upload.png)

Check the destination in the page title. If you meant to upload to Discovery and the title says **Bulk Upload Inventory Assets**, go back and start from **Discovery**.

Select **browse files** to choose a completed CSV or XLSX file. If you need a template, select **Browse templates**.

If your assistant needs a connection and you see **Need help connecting?**, expand it to find the **Server URL**. Use the **OAuth Client ID** only if shown.

### Match your columns

1. Check the Asset Type next to each file. If you see **Needs asset type**, select **Assign asset type**.
2. For a workbook with several sheets, select **Worksheet** first. Changing sheets clears the column mapping for that file.
3. Open **Map columns** to match your headers to the fields for this Asset Type. For example, if your sheet uses `Device name` for the Asset's name, map that column to **Asset Name**. Use **Save mapping** to reuse the choices for files with the same layout.

**Expected result:** Each file shows **Ready to validate**. WanAware still needs to check the values in each row.

### Get help formatting a file (optional)

If you see **Format with ChatGPT** or **Format with Claude**, you can ask that assistant to check values against your catalog. Skip this step to review the file yourself.

1. Choose the worksheet and columns to share. Only share data your organization approves for that service. For a single file, select **Prepare this file**.
2. Send the prompt to your assistant. If asked to connect, check the Asset Type and when access expires before you select **Connect preparation**. For Claude Team or Enterprise, an owner may need to add the connector in **admin settings** first.
3. Return to Bulk Upload. Compare the suggestions with your file, approve the changes you want and stage the reviewed rows. You still control when the upload starts.

## Validate the rows

Select **Validate 1 file**. The number on the button matches the number of files you added. Check the row count against your spreadsheets, then select a row to see which field needs attention.

| Status | What to do |
| --- | --- |
| **Ready to upload** | Check the values before creating the Asset. |
| **Needs Review** | Compare the suggested change with your source and correct it if needed. |
| **Invalid** | Fix the field shown in the row. If you change a catalog choice, check any fields that depend on it. |
| **Failed** | Save the row number and exact error. Check the report before trying again. |

## Status and action guide

Check how many rows are ready, then select the button you see. **Both actions below can create Assets.**

| Button | When to use it |
| --- | --- |
| **Confirm & Upload** | All rows are ready and you have no pending edits. |
| **Submit changes & upload valid rows** | You've checked your edits and want WanAware to validate them and upload the rows that pass. Other rows can stay open for review. |

When processing finishes, select **Download Report** and keep it with the original file.

## Verify the upload

1. Check the **Uploaded** count in the summary. **Sent for creation** means WanAware is still processing those rows.
2. Open the destination tab and search for an uploaded Asset by a unique identifier. Check its name, Asset Type and saved values.
3. Compare the report with the original row count. Account for pending and failed rows before retrying.

## If you're stuck

- **Validate** is unavailable. Check each file for a missing Asset Type, empty sheet or unmapped required column.
- **Confirm & Upload** is unavailable. Check **Needs Review**, **Invalid** and **Failed** for unresolved rows.
- An uploaded Asset is missing. Clear filters, check the current View and search both Inventory and Discovery.

## Recover or retry

Before submitting, use **Discard & Close** to leave the row review. After submitting, retry only rows you know didn't create Assets. If you're unsure, keep the report and contact Support before uploading again.

## Learn and continue

- **In WanAware:** Open **Functions → Assets → Inventory** or **Discovery**, then select **+ Add Asset → Add Bulk Asset**.
- [Add or import Assets](https://docs.wanaware.com/docs/add-or-import-assets)

## Next steps

- [Fix upload errors](https://docs.wanaware.com/docs/bulk-import-validation-failures)
- [Move reviewed Assets to Inventory](https://docs.wanaware.com/docs/review-discovery-and-move-assets-to-inventory)
- [Delete Assets safely](https://docs.wanaware.com/docs/delete-assets-safely)

## Get help

Email [support@wanaware.com](mailto:support@wanaware.com?subject=Asset%20bulk-upload%20help) with the Asset Type, upload time and time zone, affected row numbers and exact error. If Support asks for a sample, remove private data first.
