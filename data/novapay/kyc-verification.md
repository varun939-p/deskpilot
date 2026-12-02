---
title: KYC verification guide
version: 2.1
updated_at: 2025-06-18
---

# KYC verification guide

KYC (Know Your Customer) verification confirms who you are and sets how much you can hold and load in your NovaPay wallet. This guide covers both levels, accepted documents, review times, attempt limits and KYC error codes.

## The two KYC levels

| | Min-KYC | Full KYC |
|---|---|---|
| What you provide | Phone OTP + PAN | Aadhaar, passport or driving licence + selfie liveness check |
| Wallet balance cap | ₹10,000 | ₹2,00,000 |
| Monthly load limit | ₹10,000 | ₹2,00,000 |
| Crypto | Not available | Available |
| Wallet-to-bank transfers | Not available | Available |

Every account starts at Min-KYC. You must complete Full KYC within 12 months of opening your account, or new top-ups will be blocked until you do.

## Documents accepted for Full KYC

Upload **one** of the following, then complete a live selfie:

- Aadhaar
- Passport
- Driving licence

No other ID types are accepted for Full KYC.

## How to complete Full KYC

1. In the app, go to **Profile > KYC > Upgrade to Full KYC**.
2. Pick your document type.
3. Photograph the document on a flat, plain surface with all four edges in view.
4. Take the selfie liveness check, following the on-screen prompts.
5. Submit and wait for a notification with the result.

### How long review takes

Automatic checks usually finish within 10 minutes. If your submission needs a manual review, allow up to 48 hours.

## Attempt limits and cooldown

You get a maximum of 3 KYC attempts in any 24-hour window. If you fail 3 times, verification is paused for a 24-hour cooldown. Before retrying, check the error code and fix the cause first.

## Error codes

### `ERR_KYC_101` — Document type not supported

**What it means:** The ID you uploaded isn't one we accept.
**What to do:** Submit again using Aadhaar, a passport or a driving licence.

### `ERR_KYC_104` — Document image unreadable

**What it means:** We couldn't read the document because the photo was blurry, had glare, or the edges were cut off.
**What to do:** Retake the photo in even light without flash, hold the phone steady, and keep all four corners inside the frame.

### `ERR_KYC_107` — Name on ID doesn't match PAN

**What it means:** The name on your ID document is different from the name registered with your PAN.
**What to do:** Look for spelling differences or missing initials and middle names. If the names genuinely differ, use another accepted ID that matches your PAN, or get the document corrected first.

### `ERR_KYC_112` — Selfie liveness check failed

**What it means:** We couldn't confirm that a live person was in front of the camera.
**What to do:** Remove sunglasses, caps or masks, face a light source, keep your face within the outline, and follow each prompt. Photos of photos or screens will fail.

### `ERR_KYC_115` — Document expired

**What it means:** The ID you submitted is past its expiry date.
**What to do:** Use a different, currently valid document, or renew the expired one before trying again.

## Changing your legal name

A legal name change means repeating Full KYC with your updated documents. For help, chat with us in the app or email support@novapay.example.
