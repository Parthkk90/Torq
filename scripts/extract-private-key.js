// This script extracts the private key from a mnemonic (seed phrase) using ethers.js
const { ethers } = require("ethers");
require("dotenv").config();

const mnemonic = process.env.MNEMONIC || "under meadow engine palace snack physical fashion chat attitude tribe sphere learn";

async function main() {
  const wallet = ethers.Wallet.fromPhrase(mnemonic);
  console.log("Address:", wallet.address);
  console.log("Private Key:", wallet.privateKey);
}

main();
