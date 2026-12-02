---
title: Failed transactions and reversals
version: 1.5
updated_at: 2025-08-12
---

# Failed transactions and reversals

Sometimes a payment fails even though money has already left your account. This article explains when and where that money comes back, what the transaction error codes mean, and when to raise a dispute.

## Money debited but the payment failed

A payment can fail after the debit if a bank or network doesn't complete the transfer. When that happens, NovaPay reverses the money automatically. You don't need to request it.

| Where the money came from | Where it goes back | How long it takes |
|---|---|---|
| Linked bank account, card or other external source | The same source | Within 5 business days (T+5) |
| NovaPay wallet balance | Your NovaPay wallet | Within 1 hour |

"T+5" means the reversal arrives no later than five business days after the transaction date. Weekends and bank holidays aren't counted as business days.

### How to check a payment's status

1. Open **Transactions** in the app.
2. Tap the payment to see its status: **Successful**, **Pending** or **Failed**.
3. Note the transaction ID, which looks like `NP2025XXXXXXXX`. You'll need it if you contact us.

## Error codes

### `ERR_TXN_500` — Generic processing failure

**What it means:** Something went wrong while processing your payment, and it did not go through.
**What to do:** This one is safe to retry, but wait 15 minutes first. If any money was debited, it will be reversed on the timeline above.

### `ERR_TXN_504` — Timeout with the bank

**What it means:** Your bank didn't respond in time. NovaPay doesn't yet know the final outcome, so the transaction's status is set to **Pending**.
**What to do:** **Do not retry.** Paying again could charge you twice. Wait for the final status; see **Understanding pending transactions** for how long that can take.

## Should I retry?

| Situation | Retry? |
|---|---|
| `ERR_TXN_500` | Yes, after 15 minutes |
| `ERR_TXN_504` or any payment showing Pending | No |
| Failed, and nothing was debited | Yes |
| Failed, and money was debited | Only if you still need to pay; the original amount will be reversed separately |

## If your money isn't back after 5 business days

If a failed payment from your bank or card still hasn't been reversed after 5 business days, raise a dispute:

1. Go to **Transactions** and select the failed payment.
2. Tap **Report an issue**.
3. Describe what happened and attach a screenshot or bank statement showing the debit, if you have one.
4. Submit. You'll get a Dispute ID (for example, `DSP-123456`) within 24 hours.

See **Raising a dispute** for resolution timelines and how to escalate.

## Fees on failed transactions

If a fee was charged on a transaction that failed, it's refunded under **Refund Policy v2.0 (current)**, which covers fee refunds for failed transactions and NovaPay errors on transactions made on or after 1 April 2025. Older transactions fall under **Refund Policy v1.0 (2023)**, which did not refund fees.
