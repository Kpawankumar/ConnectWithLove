# Manual UPI payments

**Real collection is disabled by default.** No live payee was supplied or verified during development. The local simulation never generates a payable intent. Do not send money to test an installation.

## Configuration

- Leave PAYMENT_ENABLED=false in the server environment until authorized to collect payments. UPI_ID and UPI_PAYEE_NAME start empty. SUPPORT_EMAIL defaults to the project contact. BUSINESS_WHATSAPP stays empty unless a business number is configured using country code and digits only.
- Check the merchant account and display name independently with the account owner and payment provider. Ensure the provider supports the intended merchant flow. Server configuration checks validate format and matching values only. They cannot confirm bank ownership.
- Set the verified UPI_ID and UPI_PAYEE_NAME in protected server settings. In /admin/settings, enter the identical values, confirm UPI changes with `CONFIRM UPI` and the settings save with `SAVE SETTINGS`. These edits are audited. Environment values initialize the form before the first save. Stored business settings take precedence afterward.
- Only production mode with both enable switches on, matching server and admin payee values, valid fields and an open checkout allows a real UPI intent. Run `npm run check:env` and restart after server changes. Leave payments paused when details are missing. Customers can use the support email or a configured WhatsApp link with their order reference.
- Check the intended merchant app, payee display, exact amount, reference, provider requirements and receipt reconciliation before any authorized launch. Never expose a service key, PIN or bank login in these settings.

## Review procedure

1. In local development, enter a unique fictional alphanumeric reference of 8–35 characters. In production, customers use the reference from their actual transfer. A still JPG, PNG or WebP screenshot is optional. Use an image within the configured limit, at most 4 MiB.
2. Open Payments → Open order in a separate administrator session. Cross-check the exact net amount, transaction reference and credited recipient in the receiving account. Confirm the credit has settled. A screenshot, payment-app response or submitted reference alone proves nothing.
3. If the credit is missing or mismatched, give a short reason and reject. The order returns to awaiting payment. Used references stay reserved, including rejected ones. Reconcile disputed references manually before asking for another transfer.
4. If confirmed, check the receipt confirmation and approve. Select Hold for manual processing if delivery needs a separate review. Otherwise publication completes atomically. A retry cannot produce a second payment or link.
5. Resolve refunds externally. Only after returning the full amount use Record refund with its unique reference. The app records the outcome and invalidates gift access. It cannot transfer funds.

Evidence is decoded and re-encoded as WebP in the private payment_evidence table. Only authorized admin reads are served. Approval or rejection deletes the screenshot in the same transaction. Unreviewed images become inaccessible after seven days. The authenticated cleanup job removes expired rows. Transaction references, decisions and accounting records remain.

## Integration boundary

[PaymentProvider](../src/server/payment.ts) builds the manual intent with payee, order reference, exact two-decimal amount and INR. The same string is used for QR and the UPI link. The parameter mapping follows the [Google Pay India UPI intent guide](https://developers.google.com/pay/india/api/android/in-app-payments). Test compatibility with the selected merchant provider. Future Razorpay or Cashfree adapters need server-created payment sessions and independently verified callbacks before entering the existing fulfillment flow. Neither provider is activated.
