---
title: Add a supported network connection
excerpt: Choose two Assets, check their IP addresses and preview the connection before saving.
deprecated: false
hidden: false
metadata:
  title: Add a supported network connection | WanAware Documentation
  description: Create and verify a supported network connection between eligible WanAware assets.
  keywords:
    - Add Connection
    - connect assets
    - add relationship
    - network connection
  robots: index
---

<!-- kb-meta
content-type: workflow
audience: customer administrator, network engineer
permission: create asset_network
product-area: Assets
content-owner: Product
review-owner: Support
last-verified: pending
last-verified-release: pending
screenshot-set: assets-add-connection
video-status: planned
release-status: draft
-->

**Outcome:** Connect two eligible Assets and verify the connection in the Relationship Graph.

**For:** Customer administrators and network engineers
**Permission:** `create asset_network`
**Time:** 5–10 minutes
**Changes made:** Saving the connection can create or assign an IP block and addresses. If you add an interface in a separate form, it saves as soon as you submit that form.

## Before you start

Find both Assets in **Functions → Assets → Inventory**. Check their IDs and open the source Asset's **Relationship Graph** to see whether the connection already exists. Have the network range, addresses and interface names ready.

## Choose the two Assets

1. From the source Asset's **Relationship Graph**, select **Add connection**. You can also open the actions for one Inventory row and select **Add relationship…**.
2. If **Source asset** appears, choose the Asset where the connection starts.
3. In **Target asset**, find the other Asset, check its ID and select **Use Target Asset**.

![Add Connection target selector filtered to one eligible example Asset with its source indicated.](https://files.readme.io/cd597139c0f883e6dcd23895214e8dd40516d480918d2715e5f7668fea390902-add-connection-target-asset.png)

Select the device at the other end of the connection here. Choose the IP block in the next step.

## Set the IP block

1. Select **Next**. In **IP block**, choose **Use existing block** or **Create new block**.
2. Choose the source address. For a new block, enter the network address and prefix first.

![Add Connection IP block step using reserved example IPv4 addresses and a new-block selection.](https://files.readme.io/ef5870a56c5d23156bf89ab40502dce96693af60519f8204f96f43c59f161221-add-connection-ip-block.png)

## Field and option guide

For example, a router and a switch could use two addresses in the same block. Use your own assigned addresses in WanAware.

| Field | Example | Meaning |
| --- | --- | --- |
| **IP block** | `192.0.2.0` | Network address |
| **Prefix** | `29` | Prefix length for this block |
| **IP address** | `192.0.2.1` | Router address on the source side |
| **Target endpoint IP address** | `192.0.2.2` | Switch address on the target side |

## Choose the endpoints

If you need a new interface, check the Asset before you save it. **+ Create interface** opens a separate form. Canceling the connection later leaves that interface in place.

Select **Next** to open **Endpoints**. Choose the source and target interfaces and a different IP address for each side.

![Add Connection endpoint step with example source and target interfaces and reserved IP addresses.](https://files.readme.io/3c712ddae1a43ea23e8eac481d3670d5b7c333aea2dd8e30de6103699f375693-add-connection-endpoints.png)

## Preview and create the connection

1. Select **Next** to open **Preview**, then select **Preview Connection**.
2. Review **Operations** for any new records or assignments. Check **Conflicts** before continuing.

![Connection preview showing planned operations and a blocking assignment conflict before creation.](https://files.readme.io/b7260c744b42b6c1d3d4cc821f4668d78c2dbe6ba5b655a6eaa9e667462ee5c4-add-connection-preview-conflict.png)

If an address or interface is already assigned, use **Back** to check the affected endpoint. Confirm the assignment with your network team before changing it. Run **Preview Connection** again after any edits.

When the preview is valid and the changes match your network, select **Create Connection** once.

**Expected result:** WanAware displays **Network connection created**.

## Check your result

Open the source Asset's **Relationship Graph**. Clear filters, select the target and compare its ID with the record you chose. Check the endpoints against the preview.

## If you're stuck

- **Add connection** is missing. Check that the Asset Type supports network connections and ask your administrator to confirm `create asset_network`.
- **Add relationship…** is unavailable. Open the actions for a single Asset. You can only start a connection from one source at a time.
- **Check status** appears. Select it to check the existing request. Starting over could create a duplicate.

## Undo this change

Select **Cancel** to leave before creating the connection. If you saved the wrong connection, contact Support with both Asset IDs and the affected endpoints. Leave the Assets and shared IP block in place.

## Learn and continue

- **In WanAware:** Open **Functions → Assets → Inventory**, open the source Asset and select **Relationship Graph → Add connection**.
- [How WanAware discovers relationships](https://docs.wanaware.com/docs/relationship-discovery-engine)

![Diagram comparing Relationships discovered from supported data with the Add Connection workflow.](https://files.readme.io/fd3b4ca4a6cbc14ce30fbdb256acbdc5e4570a96df168cb255f3c880254076e0-relationship-sources.png)

## Next steps

- [View Asset Relationships](https://docs.wanaware.com/docs/view-asset-relationships)
- [Troubleshoot a missing or unexpected relationship](https://docs.wanaware.com/docs/missing-or-unexpected-relationships)

## Get help

Email [support@wanaware.com](mailto:support@wanaware.com?subject=WanAware%20network%20connection%20help) with both Asset IDs, the step where you stopped, the time and time zone, and the exact message. Remove private network details from screenshots.
