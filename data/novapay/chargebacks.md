---
title: Chargebacks on NovaPay card payments
version: 1.3
updated_at: 2025-09-05
---

# Chargebacks on NovaPay card payments

A chargeback lets you reverse a NovaPay card payment through the Visa network when a merchant won't fix a problem. This article explains when you can raise one, what happens afterwards, and how chargebacks differ from refunds and disputes.

## Refund, chargeback or dispute?

These three terms are often mixed up, but they mean different things:

| Term | What it is | Who makes it happen |
|---|---|---|
| Refund | The merchant voluntarily gives your money back | The merchant |
| Chargeback | A forced reversal of a card payment through the card network | NovaPay files it with Visa for you |
| Dispute | A complaint to NovaPay about any transaction (wallet, UPI, QR or card) | NovaPay support |

Chargebacks apply **only to payments made with your NovaPay card**. For UPI, wallet or QR payments, raise a dispute instead (see **Raising a dispute**).

## When a chargeback may help

- You paid for goods or a service that never arrived.
- You were charged twice, or charged the wrong amount.
- You cancelled within the merchant's terms but they refused to refund you.
- You see a card payment you didn't make. Freeze your card in the app right away and call 1800-000-0000 (24x7) before raising the chargeback.

**Tip:** Contact the merchant first. A voluntary refund is usually quicker than a chargeback.

## Time limit

You must raise a chargeback within **120 days** of the card transaction date. After that, Visa no longer accepts it.

## How to raise a chargeback

1. Open **Transactions** and select the card payment.
2. Tap **Report an issue** and describe the problem with the merchant.
3. Attach evidence: receipts, order confirmations, emails or chats with the merchant, and screenshots.
4. Submit. Within 24 hours you'll receive an acknowledgement with a Dispute ID, such as `DSP-123456`.

NovaPay reviews your request and files the chargeback with Visa.

## What happens next

| Stage | Timeline |
|---|---|
| Provisional credit (disputed amounts up to ₹10,000) | Within 10 business days |
| Final resolution | Up to 90 days |

Disputed amounts above ₹10,000 don't receive provisional credit; you get the money if the chargeback is decided in your favour.

### If the merchant wins

The merchant can challenge the chargeback with their own evidence. If the outcome goes the merchant's way, any provisional credit you received is reversed.

### If you win

The provisional credit becomes final, or the disputed amount is credited to you if you didn't get provisional credit.

## Error codes

### `ERR_CB_601` — Chargeback window expired

**What it means:** More than 120 days have passed since the card transaction, so a chargeback can't be filed.
**What to do:** Ask the merchant directly for a refund. If you think the transaction date shown is wrong, contact support.

### `ERR_CB_604` — Duplicate chargeback request

**What it means:** A chargeback has already been requested for this transaction.
**What to do:** Don't submit again. Track the existing request from the transaction screen using its Dispute ID, and add new evidence there.

## Good to know

An open chargeback prevents account closure (`ERR_ACC_902`) until it's resolved.
