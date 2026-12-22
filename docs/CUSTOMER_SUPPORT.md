# Customer support

## Intake and replies

- /contact saves a name, email and question in contact_messages. /custom-request saves a private request with name, contact email, occasion, brief, preferred delivery date, budget in paise and notes. Preparing an email is a separate optional action that leaves sending to the visitor.
- Check /admin/messages and /admin/requests for open records. Reply by email opens a draft. Nothing is sent automatically. Record a short resolution after following up. An order owner can see the response for an order-linked request. Standalone form responses are internal records and require a separate reply.
- Set SUPPORT_EMAIL and, if authorized, BUSINESS_WHATSAPP in business settings. Empty WhatsApp settings hide the support link. The separate recipient sharing action opens the customer's own WhatsApp chooser.
- Never ask for a PIN, bank login, verification code or gift password. Do not send private URLs to unverified contacts. Review payment evidence only from the protected order.

## Finding an order

Use /track-order with the order reference in the original browser or signed-in account. Guests can paste their saved private order link. An email or reference alone never grants access. The private order URL is different from the link intended for the recipient.

## After delivery

1. **Revision** — The owner requests a change from their order. The recipient can still use the active gift while the request is reviewed. Resolve the request in Requests and use Finish revision on the order. The purchased snapshot stays immutable. A different personalization needs a separate draft and an agreed replacement process.
2. **Extension** — Before expiry, add extra days on the order. An extension preserves the token and updates both order and gift expiry.
3. **Lost link** — Revoke an exposed recipient link. Regenerate when safe, then ask the owner to download a fresh QR and greeting card. The guest order link can retrieve the new recipient URL, so treat a compromised order link separately and have an authorized database operator invalidate its access token.
4. **Refund** — Review the request and verify any actual return of funds externally before recording it. Closing the request alone does not record a refund.
5. **Deletion** — Verify ownership and scope. Keep the deletion request open. On the order, use Fulfill deletion request and type the order reference. This permanently removes the gift and RSVPs, clears locked personalization and its password hash, and queues photo objects for deletion. The order, financial, support and audit records remain. Check the cleanup queue and handle any broader privacy request under the agreed retention policy.

One review per paid, delivered order can be submitted from the owner view. Staff must approve its homepage placement separately. Displayed reviews use a generic customer attribution.
