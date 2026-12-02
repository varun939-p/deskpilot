---
title: Two-Factor Authentication (2FA)
version: 1.3
updated_at: 2025-03-11
---

# Two-Factor Authentication (2FA)

Two-factor authentication adds a second check on top of your password, so a stolen password alone isn't enough to get into your account. This article covers 2FA methods, setup, backup codes, resets and error codes.

## Available 2FA methods

- **Authenticator app (TOTP), recommended.** An authenticator app on your phone generates a fresh code every few moments. It works without mobile signal and can't be intercepted the way an SMS can.
- **SMS OTP (fallback).** A one-time code is sent by text message to your registered mobile number. Use it as a backup if your authenticator app isn't available.

## When you'll be asked for 2FA

2FA is mandatory for:

- every crypto withdrawal, and
- logging in on a new device (together with an SMS OTP).

You'll also need it to change your registered phone number or email address.

## Setting up 2FA

1. Open the app and go to **Settings > Security > Two-factor authentication**.
2. Choose **Authenticator app**.
3. Scan the QR code with your authenticator app, or type in the setup key shown on screen.
4. Enter the code your authenticator app displays to confirm the link.
5. Save your backup codes (see below) and tap **Done**.

## Backup codes

When you set up 2FA, NovaPay generates 10 one-time backup codes. Each code works once only.

- Write them down or print them, and keep them somewhere offline and safe.
- Don't store them in screenshots, email drafts or cloud notes.
- Use a backup code if you lose access to your authenticator app, for example when signing in on a new phone after yours is lost.
- NovaPay will never ask you for your backup codes by phone, email, SMS or social media.

## Resetting 2FA

If you've lost your authenticator app and have no backup codes left, you can reset 2FA.

1. On the 2FA screen, tap **Can't access your code?**
2. Follow the prompts to complete selfie re-verification.
3. Once your identity is confirmed, set up your authenticator app again and save your new backup codes.

### The 48-hour security hold after a reset

A 2FA reset triggers a 48-hour security hold. During this time, crypto withdrawals and wallet-to-bank transfers are paused. This protects you if someone else tried to take over your account. If you didn't request the reset, freeze your account straight away.

## Troubleshooting and error codes

### `ERR_2FA_801`: Invalid or expired code

**What it means:** The code you entered is wrong or no longer valid.
**What to do:** Authenticator codes depend on your phone's clock. Turn on automatic date and time in your phone settings, then enter the newest code shown. For SMS, use the most recent OTP you received.

### `ERR_2FA_804`: Too many attempts

**What it means:** Too many incorrect codes were entered, so 2FA is locked for 30 minutes.
**What to do:** Wait 30 minutes before trying again. Meanwhile, check your phone's time sync, or have a backup code ready.

## Tips

- Prefer the authenticator app over SMS for stronger protection.
- Keep your backup codes handy when you change phones.
- Never read out a 2FA code to anyone who calls you, even if they claim to be from NovaPay.

Related articles: **Keeping Your Account Secure**, **What to Do If Your Phone Is Lost or Stolen**, **Withdrawing Crypto from NovaPay**.
