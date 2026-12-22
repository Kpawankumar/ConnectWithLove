# Activating manual UPI

Collection is off. Local checkout uses a fictional reference and a verified local operator. No automated settlement, customer notification service or live payment gateway is configured.

1. Keep PAYMENT_ENABLED=false for development and private review. Set a monitored SUPPORT_EMAIL and optionally BUSINESS_WHATSAPP. Save the same business contact in /admin/settings. Confirm the unpaid order page offers a genuine way to get help.
2. Have the authorized owner verify the merchant account, UPI ID, exact payee name and settlement procedure independently. Store UPI_ID and UPI_PAYEE_NAME in protected host settings and enter the same values in /admin/settings. Never store bank passwords or PINs.
3. After explicit authorization, enable both the host and admin switches. Use the payment and save confirmations in [the review guide](PAYMENTS.md). Redeploy after changing host variables. Check `npm run check:env` and `npm run check:ready` in the operator environment. Confirm the destination, order reference and exact rupee amount on a trusted device before accepting orders.
4. For each submission use /admin/payments. Check actual receipt, then approve or reject. Approval can deliver immediately or hold for manual publication. The buyer opens the order, copies the recipient link or downloads the QR and greeting card. Never give recipients the guest order link.
5. To pause new transfers, turn off the admin switch, disable the host switch and redeploy. Reconcile already submitted references. Refunds must be settled externally before recording them. See [order states](ORDER_WORKFLOW.md).
