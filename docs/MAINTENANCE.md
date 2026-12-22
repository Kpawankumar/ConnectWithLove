# Maintenance

Review pending payment submissions, requests, refunds and expiring gifts daily. Check /admin/analytics and /admin/media. Application bytes cover recorded gift objects and payment evidence. Compare provider dashboards for untracked objects, database indexes, connection usage, bandwidth, storage quotas and Netlify credits. If close to a limit, pause new orders, review retention and reduce future upload limits. Never shorten a paid gift to save capacity.

## Server limits

Configure in the host environment and redeploy. Run `npm run check:env` first. Values are integers. The maximum for a template also depends on its executable design and published version.

| Setting | Default | Allowed values and effect |
| --- | --- | --- |
| CWL_MAX_UPLOADS | 20 | 1–20 photos per draft |
| CWL_IMAGE_KIB | 4096 | 1–4096 KiB per server image or optional screenshot |
| CWL_IMAGE_PIXELS | 20000000 | 1–20000000 decoded pixels |
| CWL_MEDIA_MIB | 800 | 1–950 MiB recorded gift files |
| CWL_EVIDENCE_MIB | 50 | 1–150 MiB unreviewed database screenshots |
| CWL_MAX_VALIDITY_DAYS | 730 | 1–730 days for new products and total extensions. Longer offers are hidden. |
| CWL_DRAFT_DAYS | 30 | 1–90 days from the next save |
| CWL_EXPIRED_GRACE_DAYS | 0 | 0–30 days to retain expired photos. Recipient access still ends on time. |
| CWL_REQUESTS_PER_MINUTE | 400 | 1–5000 general POSTs per client key. Additional auth, upload and submission limits still apply. |

## Manual cleanup

Use a protected operator shell with the intended host configuration. Confirm the origin before continuing. There is no deployed scheduler. A private preview may deny command-line requests at the Netlify access layer. Keep that protection in place.

1. Run `npm run cleanup` to preview eligible counts. It sends a bearer-authenticated POST to /api/cleanup. No customer data changes. Check expiry, retention holds, outstanding extensions and backups.
2. With explicit authority to delete the selected classes of data, use `npm run cleanup -- --apply`. It appends ?apply=true. Eligibility is recalculated at execution time. This can permanently remove abandoned drafts, expired evidence, obsolete media and RSVP data. It does not erase accounting history or all personal text. See [retention details](PRIVACY_AND_STORAGE.md).
3. Re-run the dry run. Each apply processes at most 100 eligible object paths and stops starting removals after 30 seconds. Investigate any persistent failures. The queue retains failed paths. Review provider quotas after completion.

Monitor support email, perform [backups](BACKUP_AND_RECOVERY.md), rehearse recovery, review dependency advisories and re-run tests for each release. For new designs follow [the template guide](ADDING_A_TEMPLATE.md).
