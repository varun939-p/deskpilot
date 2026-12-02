---
title: Depositing Crypto into NovaPay
version: 1.6
updated_at: 2025-06-23
---

# Depositing Crypto into NovaPay

You can send crypto from another wallet or exchange to your NovaPay account. This guide covers how to deposit, how many network confirmations each asset needs, and what happens if funds are sent on the wrong network.

## Before you deposit

- Crypto deposits are available only on Full KYC accounts held by customers aged 18 or over.
- Only supported assets can be deposited: BTC, ETH, USDT (ERC-20 or TRC-20), USDC (ERC-20) and SOL.
- Each asset and network has its own deposit address. Always use the address shown for the exact network you plan to send on.

## How to deposit crypto

1. Open the NovaPay app and go to **Crypto**.
2. Select the asset you want to deposit and tap **Deposit**.
3. Pick the network. For USDT, choose either ERC-20 or TRC-20, and make sure the sending platform uses the same one.
4. Copy the deposit address or scan the QR code.
5. On the sending wallet or exchange, select the same network, paste the address and send.
6. The deposit shows as pending in NovaPay until it has the required number of confirmations, and is then credited to your balance.

## Confirmations needed before your deposit is credited

| Asset | Network | Confirmations required |
|---|---|---|
| BTC | Bitcoin | 3 |
| ETH | Ethereum | 12 |
| USDT | ERC-20 | 12 |
| USDC | ERC-20 | 12 |
| USDT | TRC-20 | 20 |
| SOL | Solana | 32 |

How long this takes depends on the blockchain itself, including network congestion and the fee paid by the sender. NovaPay can't speed up confirmations.

### Why is my deposit still pending?

- **Not enough confirmations yet.** Look up the transaction hash on a block explorer and compare the confirmation count with the table above.
- **The sender hasn't broadcast it.** Some exchanges process withdrawals in batches. If there's no transaction hash yet, check with the sending platform.
- **Wrong address or network.** If the hash shows a different address or network than your NovaPay deposit screen, see the next section.

## Sent crypto on the wrong network?

A wrong-network deposit happens when you send a supported asset over a different network from the one you selected on the deposit screen, for example sending USDT on a network other than the one your NovaPay address was generated for.

### Can it be recovered?

- **Supported assets:** recovery may be possible, but it is not guaranteed.
- **Fee:** a recovery fee equivalent to 25 USDT applies.
- **Time:** recovery takes 10–15 business days.
- **Unsupported tokens:** tokens NovaPay doesn't support cannot be recovered.

### How to request a recovery

1. Contact support through in-app chat or email support@novapay.example.
2. Share the asset, the network you sent on, the amount, the transaction hash, the sending address and your NovaPay deposit address.
3. Our team will assess whether recovery is possible and confirm the fee with you before starting.
4. Keep your request open and avoid creating duplicate tickets so updates stay in one place.

## Tips for safe deposits

- Double-check the network on both the sending side and the NovaPay deposit screen before every transfer.
- Consider sending a small test amount the first time you use a new address.
- Never send tokens that aren't on NovaPay's supported list.

Related articles: **How NovaPay Holds and Protects Your Crypto**, **Withdrawing Crypto from NovaPay**.
