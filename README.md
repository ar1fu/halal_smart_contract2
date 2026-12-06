# Halal Supply Chain Tracking dApp

A blockchain-based prototype designed to improve transparency and traceability in the halal supply chain. The system uses Ethereum smart contracts to record product information, halal certification details, ownership transfers and tracking records.

The project focuses on **Frozen King Crab originating from Malaysia**.

## 1. Project Overview

The Halal Supply Chain Tracking dApp aims to provide a transparent and tamper-evident record of a product's journey through the supply chain.

By using blockchain technology, authorised participants can register product batches, issue halal certification records, transfer product ownership and update tracking information.

Consumers can use the recorded information to understand the product's supply chain history.

**Note:** This is an academic prototype. The Halal Authority role represents JAKIM in the system design and does not constitute actual JAKIM certification or verification. Blockchain records also cannot independently verify the physical halal status of a product.

## 2. Project Objectives

- Improve transparency in halal supply chain management.
- Record product batch information on the blockchain.
- Allow authorised authorities to record halal certification details.
- Track product ownership transfers between supply chain participants.
- Maintain a traceable history of product movements and updates.
- Prevent unauthorised operations through role-based access control.

## 3. Technologies Used

| Technology | Purpose |
|---|---|
| Solidity | Smart contract development |
| Ethereum | Blockchain platform |
| Hardhat | Smart contract development and testing environment |
| Ethers.js | Blockchain interaction library |
| Mocha | Automated testing framework |
| TypeScript | Test development language |

## 4. System Participants

The smart contract supports the following roles:

- **Admin:** Manages participant roles and permissions.
- **Producer:** Registers new product batches.
- **Halal Authority:** Issues halal certification records.
- **Distributor:** Receives products from producers and transfers them to retailers.
- **Retailer:** Receives products from distributors.
- **Consumer:** Intended read-only user who can view product information and tracking history.

## 5. Implemented Features (Phase 1)

The following functionalities have been implemented in the Solidity smart contract:

- [x] Participant role management.
- [x] Role-based access control.
- [x] Product batch registration.
- [x] Duplicate batch ID prevention.
- [x] Halal certification recording.
- [x] Certification expiry validation.
- [x] Prevention of multiple certifications for the same batch.
- [x] Ownership transfer initiation.
- [x] Ownership transfer acceptance.
- [x] Tracking information updates.
- [x] Product batch information retrieval.
- [x] Halal certification retrieval.
- [x] Product tracking history retrieval.
- [x] Event emission for important supply chain activities.
- [x] Validation against unauthorised operations.

## 6. Smart Contract Testing

The smart contract was tested using the Hardhat development environment and Mocha testing framework.

**Latest confirmed testing result:**
- Total test cases: 28
- Passed: 28
- Failed: 0

The tests cover participant role management, product batch registration, halal certification, ownership transfers, tracking updates, data retrieval and validation.

## 7. Project Structure

```text
halal-supply-chain/
│
├── contracts/
│   └── HalalSupplyChain.sol
│
├── test/
│   └── HalalSupplyChain.ts
│
├── README.md
├── hardhat.config.ts
├── package.json
└── tsconfig.json
```

*Note: The structure above represents the main project files. Other configuration and dependency files may also be present.*

## 8. Installation and Setup

### Prerequisites

Make sure you have installed:

- Node.js
- npm
- Git

### Step 1: Clone the repository

```bash
git clone https://github.com/ar1fu/halal_smart_contract2.git
```

### Step 2: Navigate to the project directory

```bash
cd halal_smart_contract2
```

### Step 3: Install dependencies

```bash
npm install
```

### Step 4: Compile the smart contract

```bash
npx hardhat compile
```

### Step 5: Run automated tests

```bash
npx hardhat test
```

The test command runs the automated test suite to verify the implemented smart contract functionalities.

## 9. Project Scope

**Phase 1: Smart Contract and System Design**

- Smart contract implementation using Solidity.
- Role-based access control.
- Supply chain tracking functions.
- Automated smart contract testing.
- System design and documentation.

**Future Development (Phase 2)**

- Frontend development.
- Web3 integration.
- MetaMask wallet integration.
- Smart contract deployment to the Sepolia test network.

These Phase 2 features are planned and should not be considered completed Phase 1 functionality.

## 10. Disclaimer

This project is developed for educational purposes as part of a university group assignment. It demonstrates how blockchain technology can support halal supply chain traceability through transparent and tamper-evident records.

The prototype does not replace official halal certification procedures, physical inspections or verification by authorised halal authorities.