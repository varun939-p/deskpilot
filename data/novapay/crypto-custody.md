---
title: How NovaPay Holds and Protects Your Crypto
version: 1.4
updated_at: 2025-09-02
---

# How NovaPay Holds and Protects Your Crypto

When you buy or deposit crypto on NovaPay, we hold it in custody for you. This article explains where your coins are stored, how the keys are protected and which safeguards apply to your holdings.

## Who can hold crypto on NovaPay

Crypto custody is available only to customers who are 18 or older and have completed Full KYC. Min-KYC accounts can't buy, hold, deposit or withdraw crypto, so you'll need to upgrade first.

### Supported assets

| Asset | Supported network(s) |
|---|---|
| Bitcoin (BTC) | Bitcoin |
| Ether (ETH) | Ethereum |
| Tether (USDT) | ERC-20 (Ethereum) and TRC-20 (Tron) |
| USD Coin (USDC) | ERC-20 (Ethereum) |
| Solana (SOL) | Solana |

Assets and networks that aren't on this list are not supported. Trades carry a 0.5% fee per trade, and executed buy or sell orders can't be refunded.

## Cold storage and hot wallets

We split customer crypto between two kinds of storage:

- **Cold storage (95%)**: The large majority of customer crypto sits in wallets that are kept offline and spread across different geographic locations. Because these wallets aren't connected to the internet, they can't be reached by an online attack.
- **Hot wallets (5%)**: A small portion is kept online so we can process your withdrawals quickly.

## How the keys are protected

NovaPay secures wallet keys with multi-party computation (MPC). Instead of a complete private key existing in one place, signing authority is split into 5 key shards. Each shard is held by a separate team in a separate location, and any 3 of the 5 must work together to approve a transaction (a 3-of-5 setup).

What this means in practice:

- No single person, including any NovaPay employee, can move customer funds alone.
- Compromising one or two shards is not enough to sign a transaction.
- The loss of one or two shards doesn't lock funds, because the remaining shards can still meet the 3-of-5 threshold.

## Segregation of your assets

Customer crypto is segregated and held 1:1. For every unit of crypto shown in customer balances, NovaPay holds the same amount, kept apart from the company's own funds. Customer assets are never lent out and never rehypothecated, meaning we don't reuse them as collateral or pledge them for any other purpose.

## Proof of reserves

We publish a proof-of-reserves report every quarter. It compares the crypto NovaPay holds with total customer balances, so you can confirm that customer holdings are fully backed.

## Insurance

Our hot wallets are covered by a crime insurance policy. Cold storage is protected by being offline and by MPC key control. Insurance does not protect you against changes in the market price of your crypto.

## Your part in keeping crypto safe

Custody safeguards work best alongside your own account security:

1. Turn on authenticator-app 2FA, which is required for every crypto withdrawal.
2. Whitelist only addresses you control or fully trust.
3. Never share your OTP, password or backup codes with anyone.

Related articles: **Depositing Crypto into NovaPay**, **Withdrawing Crypto from NovaPay**, **Two-Factor Authentication (2FA)**.
