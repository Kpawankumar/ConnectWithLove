# Privacy and storage

## Who can open a gift

A browser receives an opaque 14-day HttpOnly, SameSite=Lax session cookie. Production also sets Secure. The database stores the session digest. Password reset through the app clears previous app sessions. For out-of-band account suspension, revoke matching application sessions as well. The app reads roles from PostgreSQL at request time.

Guest drafts belong to the browser session. Sign-in transfers editable drafts, their media and favorites. A guest order has a separate random URL until expiry. It permits payment submission, status checks and retrieval of the available recipient URL for one order. Keep it private even after rotating the recipient link. A QR code contains the recipient URL itself.

Gift and guest order tokens each use 32 random bytes. The database retains the URLs' token values for retrieval, so protect backups and database access. Recipient reads require a paid, delivered, enabled, active gift within its time window. Optional passwords use a salted scrypt hash. A successful check grants one hour in an HttpOnly cookie tied to the current token. Revoke or regenerate to invalidate old links and associated media grants. Previously downloaded content cannot be recalled.

The server checks every recipient, image and published RSVP request. Owner and admin preview access is separate. A visible recipient tab rechecks access every minute and on returning to the tab. Private pages use generic metadata, no indexing and no referrer. Do not log full URLs, access tokens, signed parameters, uploaded data, passwords or messages. Keep private routes out of shared caches and analytics.

## Uploads

- The browser accepts up to 12 MiB per original JPG, PNG or WebP. It offers rotation and a centered square crop, then compresses to a maximum 1600 px side before sending bytes.
- The server checks the actor and editable draft, request size up to 4 MiB, decoded type against the MIME header, a single still image, 20 million pixels and 8000 px per dimension. Sharp re-encodes to WebP up to 1920 px without carrying source metadata. SVG, executable and unsupported inputs are rejected. The server enforces each template's photo limit under a row lock.
- The storage path uses only draft and image UUIDs. Local media lives outside the workspace. Hosted objects are in private gift-images. Private gift-audio and gift-attachments are reserved. Music choices use the project's three original tracks.
- The server issues 15-minute HMAC-signed application image URLs. It checks signature and session ownership or current gift access before reading the object. No public bucket or direct browser storage credentials are used.

## Retention and cleanup

Draft saves renew the configurable 30-day inactivity window. A guest session can expire sooner. Checkout freezes content. Validity runs from publication or a later scheduled opening, using the template duration. Scheduling uses India time and permits up to a year ahead.

Use [manual maintenance](MAINTENANCE.md) from a trusted operator shell. POST /api/cleanup requires the separate bearer secret and defaults to a read-only preview. Only ?apply=true executes deletions. No hosted scheduler is installed. The apply operation marks overdue awaiting-payment or delivered orders expired, removes overdue payment evidence and removes expired sessions and request counters, expires unlocked drafts, revokes expired gifts and removes their RSVP records. It queues expired images after the configured grace period and unreferenced draft images older than 24 hours. Unfinished uploads and failed deletions are retried after an hour. Each call processes up to 100 queued paths. Monitor failures and repeat until the queue is drained.

Expiry blocks recipient access even if cleanup is delayed. Order history, locked drafts and text snapshots are retained for support. Change and deletion requests are recorded for manual review. The confirmed gift-deletion action removes the snapshot and RSVPs, clears locked personalization and queues its objects for removal. Financial and case records remain. Payment screenshots are accessible to administrators for a maximum of seven days and deleted at review or via cleanup. See [support](CUSTOMER_SUPPORT.md). Before public release, set the retention and backup policy for those records, confirm deletion procedures and assign someone to process requests.
