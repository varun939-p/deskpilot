---
title: Withdrawing Crypto from NovaPay
version: 2.0
updated_at: 2025-10-09
---

# Withdrawing Crypto from NovaPay

You can send crypto from your NovaPay account to an external wallet. To protect your funds, every withdrawal goes to a whitelisted address and needs two-factor authentication.

## Before you withdraw

Make sure that:

- your account has Full KYC,
- 2FA is set up (it is required for every crypto withdrawal),
- the destination address is whitelisted and its 24-hour cooldown has ended,
- your account isn't frozen and no 48-hour security hold is active.

## Whitelisting a withdrawal address

NovaPay only sends crypto to addresses saved in your address whitelist.

1. Go to **Crypto > Withdraw > Address book**.
2. Tap **Add address** and choose the asset and network.
3. Paste the address and give it a label you'll recognise.
4. Confirm the request.

A newly whitelisted address has a 24-hour cooldown before you can use it for the first time. If you plan to move funds to a new wallet, add the address a day ahead.

## Making a withdrawal

1. Open **Crypto**, select the asset and tap **Withdraw**.
2. Choose a whitelisted address. Check that the network matches the destination wallet.
3. Enter an amount at or above the minimum shown below.
4. Review the fixed withdrawal fee.
5. Enter your 2FA code and submit.

Blockchain transactions can't be reversed once sent, so check the address and network every time.

## Processing times

- **Standard:** most withdrawals are processed within 30 minutes.
- **Manual review:** if your withdrawals add up to more than ₹5,00,000 equivalent within 24 hours, the request goes to manual review, which can take up to 4 hours.

After NovaPay sends the transaction, the receiving platform may wait for its own confirmations before crediting you.

## 48-hour security hold

Crypto withdrawals (and wallet-to-bank transfers) are paused for 48 hours after any of these:

- a 2FA reset
- a password change
- a phone number change
- an email address change

The hold protects you if someone else has taken over your login details. It ends automatically when the 48 hours are up.

## Minimums and fees

| Asset (network) | Minimum withdrawal | Fixed withdrawal fee |
|---|---|---|
| BTC | 0.0005 BTC | 0.0002 BTC |
| ETH | 0.005 ETH | 0.0015 ETH |
| USDT (TRC-20) | 10 USDT | 1 USDT |
| USDT (ERC-20) | 10 USDT | 6 USDT |
| USDC (ERC-20) | 10 USDC | 6 USDC |
| SOL | 0.1 SOL | 0.01 SOL |

The fee is fixed per withdrawal and doesn't change with the amount. For USDT, TRC-20 has the lower fee.

## Error codes

### `ERR_CRYPTO_702`

**What it means:** The address isn't on your whitelist, or it was added less than 24 hours ago.
**What to do:** Add the address to your address book, then wait for the 24-hour cooldown to finish.

### `ERR_CRYPTO_705`

**What it means:** The address format doesn't match the network you selected.
**What to do:** Confirm which network the destination wallet uses and pick the matching network.

### `ERR_CRYPTO_708`

**What it means:** The amount is below the minimum for that asset.
**What to do:** Check the table above and enter a higher amount.

### `ERR_CRYPTO_711`

**What it means:** Withdrawals are paused by the 48-hour security hold.
**What to do:** Wait until the hold ends. If you didn't make the change that triggered it, freeze your account and call 1800-000-0000.

Related articles: **Two-Factor Authentication (2FA)**, **How NovaPay Holds and Protects Your Crypto**.
