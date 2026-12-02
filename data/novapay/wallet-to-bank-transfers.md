---
title: Wallet-to-Bank Transfers
version: 2.2
updated_at: 2025-07-18
---

# Wallet-to-Bank Transfers

You can move money from your NovaPay wallet to a bank account in your own name. Here's who can use bank transfers, what they cost and how to fix common errors.

## Who can send money to a bank account

Wallet-to-bank transfers are a Full KYC feature. If your account is still at Min-KYC (verified with only a phone OTP and PAN), the transfer option stays locked until you upgrade by submitting an Aadhaar, passport or driving licence and completing a selfie liveness check.

Even with Full KYC, transfers are temporarily unavailable when:

- your account is frozen, or
- a 48-hour security hold is active because you recently reset your 2FA, changed your password, or changed your phone number or email address.

## How transfers work

Every wallet-to-bank transfer is sent instantly over IMPS, 24x7, including weekends and bank holidays.

### Sending money to your bank

1. Open the NovaPay app and go to **Wallet > Transfer to bank**.
2. Choose a saved bank account, or add a new one with the account number and IFSC.
3. Enter the amount. The app tells you whether a fee applies before you continue.
4. Review the account details carefully and confirm.
5. Note the transaction ID (it looks like NP2025XXXXXXXX) in case you need help later.

## Limits and fees

| Item | Detail |
|---|---|
| Transfer rail | IMPS, instant, 24x7 |
| Daily limit | ₹2,00,000 |
| Free transfers | First 5 transfers in each calendar month |
| Fee after the free transfers | ₹5 per transfer |

The free allowance resets at the start of each calendar month.

### Money loaded with a credit card

Balance you added using a credit card (a top-up method that carries a 1.8% fee) can't be sent to a bank account. This is an anti-money-laundering rule. Credit-card-loaded money can only be spent, for example on merchant payments.

## Name match requirement

The receiving bank account must be in your own name. NovaPay compares the account holder name returned by your bank with the name on your verified KYC profile. You can't use wallet-to-bank transfers to send money to a family member's or friend's account; use UPI to pay other people instead.

If your bank records your name differently (for example, an old surname or a different spelling), ask your bank to correct it, or add a different account that is in your name. If your legal name has changed, see **Updating Your Profile Details**.

## Error codes

### `ERR_WD_250`: Bank account holder name mismatch

**What it means:** The name on the bank account doesn't match the name on your NovaPay KYC.
**What to do:** Add a bank account held in your own name, or get your name corrected with your bank, then try again.

### `ERR_WD_253`: Daily withdrawal limit exceeded

**What it means:** This transfer would take your total for the day above ₹2,00,000.
**What to do:** Send a smaller amount that fits within the remaining limit, or transfer the rest the next day.

### `ERR_WD_256`: Credit-card-loaded funds can't be withdrawn

**What it means:** Some or all of the amount comes from credit card top-ups.
**What to do:** Lower the amount to the balance you added by UPI, debit card, net banking or bank transfer, and spend the credit card portion instead.

Related articles: **Two-Factor Authentication (2FA)**, **Keeping Your Account Secure**, **Contacting NovaPay Support**.
