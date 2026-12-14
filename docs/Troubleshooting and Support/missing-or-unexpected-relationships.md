---
title: A Relationship is missing or unexpected
excerpt: Check processing, source identity, graph filters, and relationship inputs before reporting a graph problem.
deprecated: false
hidden: false
metadata:
  title: A Relationship is missing or unexpected | WanAware Documentation
  description: Troubleshoot empty, missing, duplicated, or incorrect WanAware asset relationships.
  keywords:
    - relationship missing
    - relationship graph empty
    - wrong relationship
    - graph data
    - RDE
    - connect assets
    - add relationship
  robots: index
---

<!-- kb-meta
content-type: troubleshooting
audience: customer engineer, support
permission: read assets and create asset_network for Add Connection
product-area: Assets
content-owner: Product
review-owner: Support
last-verified: pending
last-verified-release: pending
screenshot-set: troubleshoot-relationships
video-status: not-planned
release-status: draft
-->

If a connection is missing from **Relationship Graph**, check which Assets the graph is showing before you create another connection.

## Fast checks

1. Open **Functions → Assets → Inventory**. Find both Assets and check their IDs. Two records can have the same name.
2. Open the source Asset's **Relationship Graph**. Clear filters and grouping, then check the nearest connections first.
3. If an import or collection is still running, wait for it to finish and check the graph again.

![Relationship Graph showing an example Asset, grouping controls, connected nodes, and hop-depth choices.](https://files.readme.io/e7db6b94b13b42103b48e405a82aa443fbbba2af036bdbfc2996c4d8b8170c41-asset-relationship-graph.png)

## Common causes and fixes

| What you see | What to check |
| --- | --- |
| One Asset is missing | Search Discovery as well as Inventory. Check the current View and organization. |
| The graph shows the wrong Asset | Compare the Asset IDs. For imported records, also compare the provider account and source identifiers. |
| A discovered connection disappeared | Check whether the latest collection changed either record or the source properties that linked them. |
| **Add connection** is missing | Check whether the source Asset supports network connections. Ask an administrator to confirm `create asset_network`. |
| **Create Connection** is unavailable | Select **Preview Connection** and check **Conflicts** for an address or interface already in use. |
| The wizard shows **Check status** | Select it to check the existing request before trying to create another connection. |

## Verify the fix

Open the source Asset's graph and select the target. Confirm the ID matches the record you found in Inventory. For a connection you created, compare the endpoints with your preview.

## Known limitations

Grouping changes the display. It doesn't create a relationship. If you need to connect two eligible Assets yourself, see [Add a supported network connection](https://docs.wanaware.com/docs/add-a-network-connection).

## Get help

Email [support@wanaware.com](mailto:support@wanaware.com?subject=WanAware%20Relationship%20graph%20problem) with both Asset IDs, the connection you expected, the filters you used, the time and time zone, and any error message. Remove private network details from screenshots.
