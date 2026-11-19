<div align="center">

# 🗳️ Web3 Decentralized Voting DApp

**An end-to-end Ethereum decentralized voting application built with Foundry, Solidity, Ethers.js v6, MetaMask, and IPFS (Pinata).**

[![Solidity](https://img.shields.io/badge/Solidity-%5E0.8.20-363636?style=for-the-badge&logo=solidity&logoColor=white)](https://soliditylang.org/)
[![Foundry](https://img.shields.io/badge/Foundry-Anvil%20%26%20Forge-F4A261?style=for-the-badge)](https://book.getfoundry.sh/)
[![Ethers.js](https://img.shields.io/badge/Ethers.js-v6.7.0-2535A0?style=for-the-badge&logo=ethereum&logoColor=white)](https://docs.ethers.org/v6/)
[![IPFS](https://img.shields.io/badge/IPFS-Pinata-65C2CB?style=for-the-badge&logo=ipfs&logoColor=white)](https://pinata.cloud/)
[![MetaMask](https://img.shields.io/badge/Wallet-MetaMask-E2761B?style=for-the-badge&logo=metamask&logoColor=white)](https://metamask.io/)
[![License: MIT](https://img.shields.io/badge/License-MIT-2EA44F?style=for-the-badge)](https://opensource.org/licenses/MIT)

</div>

---

## Overview

This project implements a full-stack Web3 voting DApp where election state lives immutably on an Ethereum smart contract, heavy media assets (candidate portraits) are offloaded to decentralized **IPFS** storage via **Pinata**, and the frontend stays synchronized with on-chain state in real time using **Solidity Events** and **Ethers.js** listeners.

Built as a complete implementation (including the multi-round election reset extension and Foundry test suite) for **CSE446: Blockchain & Cryptocurrencies**.

### Key Features

- **Role-Based Access Control:** Automatically detects the contract deployer (`admin`) via MetaMask to expose **Admin Controls** while preventing the admin account from casting votes.
- **Gas-Efficient IPFS Storage:** Uploads candidate images directly to IPFS through the Pinata API and writes only the lightweight Content Identifier (**CID**) on-chain, avoiding EVM storage bloat.
- **Event-Driven Real-Time UI Sync:** Listens for `CandidateAdded`, `VotedEvent`, and `ElectionReset` blockchain logs via Ethers.js (`contract.on(...)`) so the UI updates automatically after block confirmation—no manual page refresh required.
- **Multi-Round Election Reset:** Supports an automatic **`Election Ended!`** banner once `MAX_VOTES` (3) is reached, plus an admin-only `resetElection()` function that clears candidates and increments `electionId` so previous voters can participate in new rounds without iterating over voter mappings.
- **Gas-Optimized Solidity:** Uses `calldata` for read-only string inputs and custom errors (`AdminCannotVote`, `AlreadyVoted`, `InvalidCandidate`, `ElectionEnded`) instead of expensive revert strings.
- **Automated Foundry Test Suite:** Verified with unit tests in `test/Voting.t.sol` covering access control, event emissions, double-voting protection, vote caps, and multi-round resets.

---

## Application Preview

<table>
  <tr>
    <td align="center" width="50%">
      <img src="./docs/images/admin_page.png" alt="Admin Controls View" width="100%" />
      <br />
      <sub><b>1. Admin Dashboard</b> — Automatically recognizes the deployer account, disables admin voting, and unlocks Add Candidate &amp; Reset Election controls.</sub>
    </td>
    <td align="center" width="50%">
      <img src="./docs/images/candidate1.png" alt="MetaMask Transaction Request" width="100%" />
      <br />
      <sub><b>2. IPFS Upload &amp; Transaction Signing</b> — Pins the candidate image to Pinata IPFS, then prompts MetaMask to sign <code>addCandidate(name, cid)</code>.</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="./docs/images/vote1.png" alt="Live Voting Results" width="100%" />
      <br />
      <sub><b>3. Real-Time Voting &amp; Double-Vote Guard</b> — Displays IPFS candidate avatars, auto-updates tallies via <code>VotedEvent</code>, and blocks repeat voting per round.</sub>
    </td>
    <td align="center" width="50%">
      <img src="./docs/images/vote_end.png" alt="Election Ended Banner" width="100%" />
      <br />
      <sub><b>4. Election Completion Banner</b> — Automatically switches to the final results screen once total votes reach <code>MAX_VOTES = 3</code>.</sub>
    </td>
  </tr>
</table>

---

## System Architecture

```mermaid
flowchart LR
    User["User / Browser"] <--> UI["Frontend<br/>(HTML / Bootstrap / Vanilla JS)"]
    UI <--> Ethers["Ethers.js v6<br/>(BrowserProvider & Signer)"]
    Ethers <--> MM["MetaMask Wallet<br/>(Account Management & Signing)"]
    MM <--> Anvil["Foundry Anvil<br/>(Local Ethereum Node :8545)"]
    Anvil --- SC["Voting.sol<br/>(Deployed Smart Contract)"]
    Forge["Foundry Forge<br/>(Compile, Test & Deploy)"] -->|"Bytecode & Tx"| Anvil
    UI -->|"HTTP POST (JWT Auth)"| Pinata["Pinata IPFS Node"]
    Pinata -->|"IPFS CID (Hash)"| UI
```

---

## Smart Contract Design (`src/Voting.sol`)

| Component | Name | Description |
| :--- | :--- | :--- |
| **State** | `candidates` | `mapping(uint256 => Candidate)` storing candidate ID, name, vote count, and IPFS CID |
| **State** | `hasVoted` | `mapping(address => uint256)` storing the last `electionId` a voter participated in |
| **State** | `electionId` | Round counter starting at `1`; incremented by `resetElection()` to invalidate prior votes in `O(1)` |
| **Constant** | `MAX_VOTES` | Election vote limit (`3`) that triggers the `Election Ended!` state |
| **Function** | `addCandidate(string calldata, string calldata)` | Admin-only; registers a candidate with their IPFS CID and emits `CandidateAdded` |
| **Function** | `vote(uint256)` | Validates voter eligibility, increments vote counts, records `electionId`, and emits `VotedEvent` |
| **Function** | `resetElection()` | Admin-only; clears candidates, resets `totalVotes`, increments `electionId`, and emits `ElectionReset` |
| **Events** | `CandidateAdded`, `VotedEvent`, `ElectionReset` | EVM logs subscribed to by Ethers.js for zero-refresh frontend synchronization |
| **Custom Errors** | `AdminCannotVote`, `AlreadyVoted`, `InvalidCandidate`, `ElectionEnded` | Gas-efficient revert guards for invalid voting attempts |

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Smart Contract** | Solidity (`^0.8.20`) |
| **Blockchain Toolchain** | Foundry (`anvil`, `forge`, `forge-std`) |
| **Decentralized Storage** | IPFS via Pinata Pinning API & Gateway |
| **Wallet & RPC** | MetaMask (`window.ethereum`, Chain ID `31337`) |
| **Frontend** | HTML5, Bootstrap 5, jQuery, Ethers.js (`v6.7.0`) |

---

## Getting Started

### Prerequisites

- [Foundry](https://book.getfoundry.sh/getting-started/installation) (`forge` & `anvil`)
- [MetaMask](https://metamask.io/) browser extension
- A free [Pinata](https://pinata.cloud/) account with an Admin **JWT**
- Python 3 (or VS Code **Live Server** extension) to serve the frontend

### 1. Clone & Build

```bash
git clone <your-repo-url>
cd election_dapp
forge install foundry-rs/forge-std
forge build
```

### 2. Start the Local Anvil Blockchain

Keep this terminal running for the duration of your session:

```bash
anvil
```

Anvil spins up a local Ethereum node at `http://127.0.0.1:8545` (Chain ID `31337`) with 10 accounts pre-funded with `10,000 ETH` each.

<details>
<summary>View expected Anvil terminal output</summary>
<br />
<img src="./docs/images/anvil.png" alt="Anvil Local Accounts" width="650" />
</details>

### 3. Connect MetaMask to Anvil Localhost

1. Open MetaMask → **Networks** → **Add a custom network**:
   - **Network Name:** `Anvil Localhost`
   - **New RPC URL:** `http://127.0.0.1:8545`
   - **Chain ID:** `31337`
   - **Currency Symbol:** `ETH`
2. Switch MetaMask to **Anvil Localhost**.
3. Import **Anvil Account (0)** via private key and rename it **Anvil Admin** (this account deploys and administers the contract):
   ```text
   0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80
   ```
4. Import **Anvil Accounts (1), (2), and (3)** from the Anvil terminal output to test casting votes as regular voters.

<details>
<summary>View MetaMask network &amp; imported admin account screenshots</summary>
<br />
<table>
  <tr>
    <td><img src="./docs/images/custom_network.png" alt="MetaMask Custom Network" width="420" /></td>
    <td><img src="./docs/images/anvil_admin.png" alt="Anvil Admin Account" width="320" /></td>
  </tr>
</table>
</details>

### 4. Configure Your Pinata JWT

1. Log in to [Pinata.cloud](https://pinata.cloud/) → **Developer → API Keys → + New Key** (grant Admin permissions) and copy the generated **JWT**.
2. Copy the example config file and paste your JWT:

```bash
cp frontend/config.example.js frontend/config.js
```

Edit `frontend/config.js`:

```javascript
window.APP_CONFIG = {
    PINATA_JWT: "YOUR_REAL_PINATA_JWT"
};
```

> **Security:** `frontend/config.js` is listed in `.gitignore` so your Pinata JWT is never committed to Git.

<details>
<summary>View Pinata API key creation screen</summary>
<br />
<img src="./docs/images/api.png" alt="Pinata Create API Key" width="600" />
</details>

### 5. Deploy the Smart Contract

In a second terminal inside `election_dapp/`:

```bash
forge create src/Voting.sol:Voting \
  --rpc-url http://127.0.0.1:8545 \
  --private-key 0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80 \
  --broadcast
```

Copy the **`Deployed to:`** address printed by Forge and verify it matches `CONTRACT_ADDRESS` at the top of `frontend/app.js` (on a fresh Anvil node, this defaults to `0x5FbDB2315678afecb367f032d93F642f64180aa3`).

### 6. Run the Frontend

Serve the `frontend/` folder on port `5500` (using VS Code **Live Server** or Python):

```bash
python -m http.server 5500 --bind 127.0.0.1 --directory frontend
```

Open **`http://127.0.0.1:5500`** in your browser and connect MetaMask:

1. As **Anvil Admin**, add candidates (e.g., `Alice` and `Bob` using sample images in `sample_images/` or your own photos) — watch them appear automatically via `CandidateAdded`.
2. Switch to **Account 1**, **Account 2**, and **Account 3** to cast votes — watch counts auto-sync via `VotedEvent` and trigger **`🎉 Election Ended! 🎉`** on the 3rd vote.
3. Switch back to **Anvil Admin** and click **Reset Election** — candidates clear, `electionId` increments, and voters can participate in a new round!

---

## Running Tests

Run the Foundry unit test suite to verify contract logic, custom errors, event emissions, and election resets:

```bash
forge test -vv
```

Expected output:

```text
Ran 7 tests for test/Voting.t.sol:VotingTest
[PASS] test_AddCandidateEmitsEvent()
[PASS] test_AdminCannotVote()
[PASS] test_ElectionEndsAtMaxVotesAndResetAllowsNewRound()
[PASS] test_InitialState()
[PASS] test_InvalidCandidateReverts()
[PASS] test_OnlyAdminCanAddCandidate()
[PASS] test_VoteEmitsEventAndPreventsDoubleVoting()
Suite result: ok. 7 passed; 0 failed; 0 skipped
```

---

## Project Structure

```text
election_dapp/
├── docs/
│   └── images/                  # Reference screenshots for documentation
├── frontend/
│   ├── index.html               # Bootstrap 5 UI (Voting, Winner Banner, Admin & Reset Controls)
│   ├── app.js                   # Ethers.js v6 contract interactions & real-time event listeners
│   ├── ipfsHelper.js            # Pinata IPFS upload utility
│   ├── config.example.js        # Template for local Pinata JWT configuration
│   └── config.js                # Local Pinata JWT (gitignored)
├── sample_images/               # Sample candidate avatar images for quick local testing
├── script/
│   └── Voting.s.sol             # Foundry deployment script
├── src/
│   └── Voting.sol               # Ethereum voting smart contract with events & resetElection()
├── test/
│   └── Voting.t.sol             # Foundry unit tests (7 test cases)
├── foundry.toml                 # Foundry compiler & project configuration
├── .gitignore                   # Ignores build artifacts & local config.js secret
└── README.md
```

---

## Security Notes

- **Never commit `frontend/config.js`**: It holds your personal Pinata JWT and is excluded via `.gitignore`.
- **Local Development Keys Only**: The private keys shown in setup commands belong to Foundry Anvil's publicly known test mnemonic and must **never** be used on Ethereum Mainnet or with real funds.

---

## License

This project is licensed under the [MIT License](https://opensource.org/licenses/MIT).
