---
title: Understanding pending transactions
version: 1.1
updated_at: 2024-09-30
---

# Understanding pending transactions

A transaction marked **Pending** hasn't succeeded or failed yet. This article explains why payments get stuck in pending, how long it lasts, and why you should never pay again while you wait.

## What "Pending" means

When you make a payment, NovaPay sends it to a bank or payment network and waits for confirmation. If that confirmation hasn't arrived yet, the transaction shows as **Pending**. The money may or may not have been debited from your account at this stage. Either way, the payment is still in progress.

Common reasons include:

- The recipient's bank is slow to respond or temporarily unavailable.
- The payment network is experiencing high traffic.
- A connection timeout with your bank, shown as `ERR_TXN_504`.

## How long does it take?

| Milestone | Timeline |
|---|---|
| Most pending transactions resolve | Within 2 hours |
| Final status (success or failure) is always confirmed | Within 48 hours |

You'll get a notification as soon as the status changes. You can also check it any time under **Transactions**.

## Don't retry a pending payment

It's tempting to pay again when a payment seems stuck, but please don't. If the original payment later succeeds, you'll have paid twice (a double debit). Wait for the final status before deciding what to do.

If the recipient is waiting, share the transaction ID (it looks like `NP2025XXXXXXXX`) so they can check on their side too.

## What happens next

### If the payment succeeds

The status changes to **Successful** and the recipient gets the money. Nothing else is needed from you.

### If the payment fails

The status changes to **Failed**, and any amount that was debited is reversed automatically using the standard failed-transaction timeline:

- Payments from your bank account or card: back to the source within 5 business days (T+5).
- Payments from your NovaPay wallet balance: back in your wallet within 1 hour.

Once a payment is marked **Failed**, you can safely make it again if you still need to.

## When to contact us

- **Money not returned:** If a payment from your bank or card failed and the money still isn't back 5 business days later, raise a dispute from the transaction screen via **Report an issue**. See **Raising a dispute**.
- **Closing your account:** Pending transactions must be resolved first. An account closure request is blocked with `ERR_ACC_905` while any transaction is pending.

## Quick checklist

1. Don't pay again.
2. Note the transaction ID.
3. Wait for the final status (most within 2 hours, all within 48 hours).
4. If it fails, expect the reversal within the failed-transaction timeline.
5. Raise a dispute only if the reversal hasn't arrived after 5 business days.

For more on reversals, see **Failed transactions and reversals**.
