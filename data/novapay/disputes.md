---
title: Raising a dispute
version: 1.7
updated_at: 2025-10-14
---

# Raising a dispute

A dispute is a formal complaint to NovaPay about any transaction on your account. This article covers when to raise one, what to include, how long it takes and how to escalate if you're not satisfied.

## When to raise a dispute

You can raise a dispute about wallet, UPI, QR or card transactions. Common reasons:

- A failed payment hasn't been reversed after 5 business days.
- You were charged the wrong amount or charged twice.
- A payment reached the wrong recipient, or the recipient says they never got it.
- You don't recognise a transaction.

**Suspect fraud?** Tap **Freeze account** in the app or call 1800-000-0000 (24x7) first. Freezing blocks all outgoing payments, card use and crypto withdrawals until you unfreeze after verification. Then raise the dispute.

## What you'll need

- The **transaction ID** (it looks like `NP2025XXXXXXXX`)
- A clear **description** of what went wrong
- **Screenshots or a bank statement** showing the debit, if available

## How to raise a dispute

1. Open **Transactions** in the app.
2. Select the transaction you want to dispute.
3. Tap **Report an issue**.
4. Choose the reason, describe the problem and attach any evidence.
5. Submit.

## Timelines

| Step | Timeline |
|---|---|
| Acknowledgement with your Dispute ID (format `DSP-XXXXXX`) | Within 24 hours |
| Resolution target for wallet and UPI disputes | 7 business days |
| Card disputes | Follow chargeback timelines |

For card payments, the chargeback rules apply: raise it within 120 days of the transaction, provisional credit arrives within 10 business days for amounts up to ₹10,000, and final resolution can take up to 90 days. See **Chargebacks on NovaPay card payments**.

Keep your Dispute ID handy; you'll need it for any follow-up or escalation.

## Escalation path

If you're unhappy with the outcome or the response time, escalate in this order:

| Level | Who | How |
|---|---|---|
| Level 1 | NovaPay support | In-app chat (24x7; human agents 8am–10pm IST) or support@novapay.example |
| Level 2 | Grievance Officer | Email grievance@novapay.example with your Dispute ID; reply within 10 business days |
| Next step | Regulatory ombudsman | If your complaint is still unresolved after 30 days, you may approach the applicable regulatory ombudsman |

## Error code

### `ERR_DSP_650` — Dispute already open

**What it means:** There's already an open dispute for this transaction, so a second one can't be created.
**What to do:** Don't file again. Open the transaction to see the existing dispute and its Dispute ID, and add any new information or evidence there. If you've lost track of it, ask support for an update using the transaction ID.

## Things to keep in mind

- Only one dispute can be open per transaction.
- An open dispute blocks account closure (`ERR_ACC_902`) until it's resolved.
- A dispute is different from a refund (the merchant returns your money voluntarily) and a chargeback (a forced card reversal through Visa). See **Chargebacks on NovaPay card payments** for a side-by-side comparison.
