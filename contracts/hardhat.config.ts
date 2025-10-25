import { HardhatUserConfig } from "hardhat/config";
import "@nomicfoundation/hardhat-toolbox";
import "dotenv/config";

const PRIVATE_KEY = process.env.PRIVATE_KEY || "";
const WHITECHAIN_RPC_URL = process.env.WHITECHAIN_RPC_URL || "";
const WHITECHAIN_API_KEY = process.env.WHITECHAIN_API_KEY || "";

const config: HardhatUserConfig = {
  solidity: "0.8.24",
  networks: {
    hardhat: {},
    "whitechain-testnet": {
      url: WHITECHAIN_RPC_URL,
      chainId: 1875,
      accounts: [PRIVATE_KEY],
    },
  },
  etherscan: {
    apiKey: {
      "whitechain-testnet": WHITECHAIN_API_KEY,
    },
    customChains: [
      {
        network: "whitechain-testnet",
        chainId: 1875,
        urls: {
          apiURL: "https://explorer.testnet.whitechain.io/api",
          browserURL: "https://explorer.testnet.whitechain.io",
        },
      },
    ],
  },
  paths: {
    sources: "./contracts",
    tests: "./test",
    cache: "./cache",
    artifacts: "./artifacts",
  },
};

export default config;