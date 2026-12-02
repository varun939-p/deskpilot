---
title: Paying merchants by QR code
version: 1.2
updated_at: 2025-04-21
---

# Paying merchants by QR code

Scanning a QR code is the quickest way to pay at shops, restaurants and online checkouts with NovaPay. This article explains how QR payments work, which funding source to choose, and how to fix QR errors.

## Which QR codes can I scan?

The NovaPay scanner reads:

- **Any UPI QR code**, from any bank or payment app
- **NovaPay QR codes** displayed by NovaPay merchants

### Static and dynamic QR codes

- A **static QR** is a fixed code, often printed and placed at the counter. You type in the amount yourself.
- A **dynamic QR** is generated for one specific bill, usually on a payment terminal or checkout screen, with the amount already filled in. A dynamic QR code is valid for only 5 minutes after it's created.

## Choosing how to pay

After scanning, pick a funding source:

| Pay from | How it works |
|---|---|
| NovaPay wallet balance | Paid instantly from your wallet |
| Linked bank account | Paid via UPI and authorised with your UPI PIN |

When you pay through your linked bank, the usual UPI limits apply, including the ₹5,000 cooling-period cap in the first 24 hours after UPI setup or a new-device login. See **Sending and receiving money with UPI**.

## How to pay by QR

1. Open the NovaPay app and tap **Scan & Pay**.
2. Point your camera at the merchant's QR code.
3. Check that the merchant name on screen is the one you expect.
4. Enter the amount (for static QR) or confirm the pre-filled amount (for dynamic QR).
5. Choose wallet balance or linked bank account.
6. Confirm the payment, entering your UPI PIN if you're paying from your bank.
7. Show the success screen to the merchant if they ask.

### Safety tips

- Always check the merchant name before paying.
- You never need to scan a QR code or enter a PIN to **receive** money.

## Error code

### `ERR_QR_350` — Invalid or expired dynamic QR code

**What it means:** The QR code couldn't be read as a valid payment code, or it's a dynamic QR that has passed its 5-minute validity.
**What to do:** Ask the merchant to generate a new QR code and scan it promptly, before the 5 minutes run out. If scanning still fails, ask for the merchant's UPI ID and pay by entering it manually.

## If a QR payment fails

- **Wallet balance payments** that fail are reversed to your wallet within 1 hour.
- **Bank account (UPI) payments** that fail after money is debited are reversed to your bank within 5 business days.

Don't pay a second time while a payment shows **Pending**. See **Failed transactions and reversals** and **Understanding pending transactions** for more.

## Refunds from merchants

If a merchant agrees to refund a QR payment, the refund follows the current refund policy: you can request it within 45 days of the transaction, and partial refunds are supported. See **Refund Policy v2.0 (current)** for where the money goes and how long it takes.
