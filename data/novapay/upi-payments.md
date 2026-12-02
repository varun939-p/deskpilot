---
title: Sending and receiving money with UPI
version: 2.0
updated_at: 2024-11-22
---

# Sending and receiving money with UPI

NovaPay gives you your own UPI ID so you can pay anyone and get paid instantly. Here's how to set up UPI, what limits apply, and how to resolve common UPI errors.

## Your NovaPay UPI ID

Your UPI ID uses the format `yourname@novapay`. You'll see it on the **UPI** tab of the app, and you can share it with anyone who wants to send you money. Receiving money never requires your UPI PIN.

## Setting your UPI PIN

You need a debit card issued by the bank account you've linked to NovaPay.

1. Go to **UPI > Linked bank account > Set UPI PIN**.
2. Enter the debit card details the app asks for.
3. Confirm with the OTP sent by your bank.
4. Choose a UPI PIN, re-enter it, and save.

Keep your PIN private. NovaPay staff will never ask you for it.

## UPI limits

| Limit | Amount |
|---|---|
| Maximum per transaction | ₹1,00,000 |
| Maximum per day | ₹1,00,000 |
| Cooling period (first 24 hours) | ₹5,000 total |

### Cooling period on new setups and devices

To protect you from fraud, a cooling period applies for the first 24 hours after you set up UPI, and again for 24 hours after you log in on a new device. During that window you can send at most ₹5,000 in total. Normal limits return automatically afterwards.

## Collect requests

A collect request is a request for money that someone sends to your UPI ID. You approve it by entering your UPI PIN, which sends money **out** of your account.

- Collect requests expire 30 minutes after they're raised.
- Only approve requests you were expecting, from people you know.
- If someone says you must enter your PIN to "receive" money, it's a scam. Decline the request.

## Wrong PIN attempts

Entering a wrong UPI PIN 3 times locks your UPI PIN for 24 hours. You won't be able to make UPI payments until the lock ends.

## Error codes

### `ERR_UPI_301` — Incorrect UPI PIN

**What it means:** The PIN you entered doesn't match.
**What to do:** Re-enter it carefully. If you've forgotten it, reset it with your linked bank's debit card rather than guessing; 3 wrong attempts lock your PIN.

### `ERR_UPI_303` — UPI PIN locked

**What it means:** Three incorrect PIN entries have locked your UPI PIN for 24 hours.
**What to do:** Wait for the 24-hour lock to end. Once it lifts, reset your PIN with your debit card if you're unsure of it.

### `ERR_UPI_309` — Beneficiary bank unavailable

**What it means:** The recipient's bank didn't respond or timed out.
**What to do:** Check the payment in your transaction history before trying again. If it shows **Failed** and nothing was debited, retry later. If it shows **Pending**, don't pay again (see **Understanding pending transactions**). If money left your account but the payment failed, it's reversed automatically (see **Failed transactions and reversals**).

### `ERR_UPI_312` — Collect request expired

**What it means:** The request wasn't approved within 30 minutes.
**What to do:** Ask the requester to send a fresh collect request.

## Rewards on UPI

UPI payments to merchants earn 1 NovaPoint for every ₹100 spent.
