---
title: Adding money to your NovaPay wallet
version: 1.6
updated_at: 2025-05-09
---

# Adding money to your NovaPay wallet

You can top up your NovaPay wallet from your bank account or cards in a few taps. This article covers the supported methods, fees, limits and how to fix a failed top-up.

## Top-up methods and fees

| Method | Fee |
|---|---|
| UPI | Free |
| Debit card | Free |
| Net banking | Free |
| Bank transfer (IMPS or NEFT) to your NovaPay virtual account | Free |
| Credit card | 1.8% of the amount |

For example, loading ₹5,000 with a credit card costs a ₹90 fee.

### Topping up by bank transfer

Your wallet comes with its own NovaPay virtual account. Add it as a payee in your bank's app and send money by IMPS or NEFT. Find the details under **Wallet > Add money > Bank transfer**.

## How to add money

1. Open the app and tap **Wallet > Add money**.
2. Enter the amount you want to load.
3. Choose UPI, debit card, net banking or credit card.
4. Approve the payment with your UPI PIN, card OTP or bank login.
5. Your new balance appears once the payment is confirmed.

## Top-up limits

- **Smallest top-up:** ₹100
- **Largest single top-up:** ₹50,000 with Full KYC, or ₹10,000 with Min-KYC

Each top-up also has to fit within your balance cap and monthly load limit:

| KYC level | Wallet balance cap | Monthly load limit |
|---|---|---|
| Min-KYC | ₹10,000 | ₹10,000 |
| Full KYC | ₹2,00,000 | ₹2,00,000 |

If you're still on Min-KYC 12 months after opening your account, top-ups are blocked until you upgrade. See **KYC verification guide**.

## Credit card top-ups can't be withdrawn

Under anti-money-laundering rules, money loaded with a credit card can only be spent. It can't be moved to a bank account. Trying to withdraw it returns `ERR_WD_256`. If you plan to send money to your bank later, top up with UPI, a debit card, net banking or a bank transfer.

The 1.8% credit card fee is refunded only when a refund is caused by a NovaPay error or a failed transaction (see **Refund Policy v2.0 (current)**).

## Error codes

### `ERR_TOPUP_201` — Declined by your bank

**What it means:** The bank or card issuer behind your payment method refused the transaction.
**What to do:** Check your balance, confirm online payments are enabled on your card, and re-enter the details carefully. If it keeps failing, use another method or contact your bank.

### `ERR_TOPUP_205` — Wallet balance limit would be exceeded

**What it means:** This top-up would push your balance above your cap (₹10,000 at Min-KYC, ₹2,00,000 at Full KYC).
**What to do:** Load a smaller amount, spend some of your balance first, or upgrade to Full KYC.

### `ERR_TOPUP_209` — Monthly load limit reached

**What it means:** You've already added the maximum allowed for this month.
**What to do:** Wait for your monthly limit to reset, or upgrade to Full KYC if you're on Min-KYC.

## Money debited but not added?

If your bank account or card was charged but your wallet balance didn't change, don't top up again straight away. See **Failed transactions and reversals** and **Understanding pending transactions** for what happens next.
