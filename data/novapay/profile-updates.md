---
title: Updating Your Profile Details
version: 1.5
updated_at: 2025-02-06
---

# Updating Your Profile Details

You can change your registered phone number, email address, password and legal name from the NovaPay app. Because these details protect your account, each change needs extra verification.

## Changing your phone number

To update your mobile number you'll need three things: your 2FA, an OTP sent to the new number, and a selfie check.

1. Go to **Settings > Profile > Phone number** and tap **Change**.
2. Complete 2FA.
3. Enter your new Indian mobile number.
4. Type in the OTP sent to the new number.
5. Complete the selfie check by following the on-screen prompts.

Your new number becomes the one used for SMS OTPs and alerts.

## Changing your email address

1. Go to **Settings > Profile > Email** and tap **Change**.
2. Complete 2FA.
3. Enter your new email address.
4. Open the verification link we send to the new address to confirm it.

Until you click the link, your old email address stays on file.

## Changing your password

Go to **Settings > Security > Change password** and follow the prompts. Choose a strong password you don't use on any other service.

## Changing your legal name

A legal name change (for example, after marriage) means re-doing Full KYC with documents that show your new name.

1. Update your PAN first. The name on your ID must match your PAN, or verification fails with `ERR_KYC_107`.
2. In the app, start the Full KYC process again and upload your Aadhaar, passport or driving licence in your new name.
3. Complete the selfie liveness check.

Automatic checks usually finish within 10 minutes; if a manual review is needed, it can take up to 48 hours. You can make up to 3 attempts in 24 hours. After 3 failed attempts, there's a 24-hour cooldown.

After your name is updated, make sure your bank account also shows your new name. Wallet-to-bank transfers need an exact name match, otherwise you'll see `ERR_WD_250`.

## The 48-hour security hold

Changing your phone number, email address or password starts a 48-hour security hold. While it's active:

- crypto withdrawals are paused, and
- wallet-to-bank transfers are paused.

The hold gives you time to react if someone else changed your details. If you get a notification about a change you didn't make, freeze your account immediately in the app or call 1800-000-0000.

**Tip:** if you're planning a large crypto withdrawal or bank transfer, do it before you update your contact details, or allow for the 48-hour wait.

## Troubleshooting

| Code | What it means | What to do |
|---|---|---|
| `ERR_2FA_801` | 2FA code invalid or expired | Turn on automatic time sync on your phone and enter the latest code |
| `ERR_KYC_107` | Name on your ID doesn't match your PAN | Update your PAN to your new name, then resubmit |
| `ERR_CRYPTO_711` | Crypto withdrawal blocked by the 48-hour security hold | Wait for the hold to end |

Related articles: **Two-Factor Authentication (2FA)**, **Keeping Your Account Secure**, **Wallet-to-Bank Transfers**.
