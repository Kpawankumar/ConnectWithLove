# Order workflow

The six-step editor persists a draft. /checkout/[draftId] reviews its current revision, product, recipient, photo count, schedule, validity and price. Customers can return to the interactive preview. The server requires name, email and both acknowledgements. It calculates price and discount in integer paise under row locks. The submitted expected total is a stale-quote check. A stale revision or changed price requires another review.

A unique order item per draft and a lock on that draft make concurrent checkout retries return the same order. The order reference uses the India calendar year and a database sequence. References help staff find orders. Access requires a valid owner session or a separate high-entropy guest link.

## Allowed transitions

| From | To |
| --- | --- |
| DRAFT | AWAITING_PAYMENT |
| AWAITING_PAYMENT | PAYMENT_SUBMITTED, CANCELLED or EXPIRED |
| PAYMENT_SUBMITTED | PAYMENT_VERIFIED or AWAITING_PAYMENT after rejection |
| PAYMENT_VERIFIED | PROCESSING or REFUNDED |
| PROCESSING | READY or REFUNDED |
| READY | DELIVERED or REFUNDED |
| DELIVERED | REVISION_REQUESTED, REFUNDED or EXPIRED |
| REVISION_REQUESTED | DELIVERED, REFUNDED or EXPIRED |
| EXPIRED | REFUNDED only for a previously paid order |
| CANCELLED, REFUNDED | Terminal |

The order starts at DRAFT inside confirmation. Editable drafts before that point live in gift_drafts. The database trigger validates transitions and appends order_history with the acting profile. Migrated orders have a baseline event for their known state. Earlier event times are unavailable.

## Publication

- Checkout freezes commercial terms, consent time and personalization. The Phase 3 private gift row remains inaccessible to recipients. Its initial token is replaced at publication.
- Submission reserves a normalized transaction reference. The order and payment are checked under a lock before an authorized reviewer can approve. Payment retries and repeated publish calls preserve the original result.
- By default the approval transaction records verification, processing, readiness and delivery. For a held order, use Process, Ready and Publish in sequence. Publication creates the recipient link and starts validity at the later of delivery and the scheduled opening. In-app status and the delivery page notify customers. The QR is rendered from the current active URL on demand.
- /payment/[orderId], /order-confirmation/[orderId] and /orders/[orderId] show the appropriate state using the same authorized order view. It polls every 30 seconds. /order/[token] grants scoped guest access to that order. Guest links can submit a payment reference and retrieve an available recipient link. They cannot manage the gift.
- Unpaid checkout has a seven-day window. Rejection starts a new window. Submitted evidence and held orders require staff review. Expiry immediately blocks recipient access. Run cleanup to persist EXPIRED and release unused reservations. Refunds and cancellations remove eligibility for delivery.
- Coupon limits count reserved orders. Cancellation and unpaid expiry release a use. Paid expiry and refunds keep the use counted. One coupon applies per order. A discount must leave at least one paise to pay.
