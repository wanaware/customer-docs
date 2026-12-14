---
title: An Asset upload has validation errors
excerpt: Correct file, schema, field, and duplicate errors before importing assets.
deprecated: false
hidden: false
metadata:
  title: An Asset upload has validation errors | WanAware Documentation
  description: Fix WanAware asset bulk-upload file and row validation errors.
  keywords:
    - bulk upload error
    - asset import failed
    - CSV validation
    - rejected rows
    - schema error
    - upload inventory failed
  robots: index
---

<!-- kb-meta
content-type: troubleshooting
audience: customer administrator, engineer
permission: create assets
product-area: Assets
content-owner: Product
review-owner: Support
last-verified: pending
last-verified-release: pending
screenshot-set: troubleshoot-bulk-import
video-status: not-planned
release-status: draft
-->

If **Validate** is unavailable, check the file and its columns first. If validation has finished, open the affected row to see the exact error. If you've already submitted the upload, check the report before you try again.

## Fast checks

1. In **Functions → Assets**, open the **Inventory** or **Discovery** tab you started from.
2. Select **+ Add Asset → Add Bulk Asset**. Use **Browse templates** to compare your file with the current template for its Asset Type.

![Bulk Upload Inventory Assets page with file selection, template browsing, and the pre-upload safety message.](https://files.readme.io/01c4b1b1bc946dedd993a89a0f20fab4cb6277fa2b964cdbb814afa983b906d3-bulk-import-upload.png)

3. Check the Asset Type assigned to each file. For a workbook, confirm **Worksheet** before you open **Map columns**.
4. Look for an empty header row, a missing required column or a value in the wrong format. Keep one Asset per row.

## Common causes and fixes

| What you see | What to check |
| --- | --- |
| **Needs asset type** | Choose **Assign asset type** for the file. Each file needs its own type. |
| **Missing columns** | Open **Map columns**. If a required field has no matching column, add it to your file. |
| **No data rows** | Check that the selected sheet has rows below its headers. |
| **File error** or **Preview skipped** | Check the message for that file. Try a fresh CSV or XLSX copy using the current template. |
| **Needs Review** or **Invalid** | Open the row and compare the flagged value with your source. Check dependent fields after changing a catalog choice. |
| **Failed** | Keep the row number and exact error. Check for an existing Asset with the same identifier before retrying. |
| **Sent for creation** | Wait for a final result. The request is still pending. |

## Verify the fix

Validate the corrected file and compare the **Ready to upload** count with your source. If you edited rows in WanAware, **Submit changes & upload valid rows** can create Assets while other rows still need review.

After processing, select **Download Report**. Check the rows marked **Uploaded** against the records in Inventory or Discovery.

## Known limitations

A partial upload can leave some Assets in place. Only retry rows you know didn't create records. If you can't tell what happened, keep the original file and report and contact Support.

See [Bulk upload Assets](https://docs.wanaware.com/docs/bulk-upload-assets) for the full workflow.

## Get help

Email [support@wanaware.com](mailto:support@wanaware.com?subject=WanAware%20bulk%20import%20validation%20help) with the Asset Type, affected row numbers, exact error, upload time and time zone. Remove private data before sharing a sample.
