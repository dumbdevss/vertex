require("@nomicfoundation/hardhat-toolbox");
const dotenv = require("dotenv");
dotenv.config();

/** @type import('hardhat/config').HardhatUserConfig */
module.exports = {
  solidity: "0.8.28",
  networks: {
    basecamp: {
      url: "https://rpc-campnetwork.xyz",
      chainId: 123420001114,
      accounts: process.env.PRIVATE_KEY ? [process.env.PRIVATE_KEY] : [],
      blockExplorerUrls: ["https://basecamp.cloud.blockscout.com/"]
    },

  },
  etherscan: {
    apiKey: {
      'basecamp': 'empty'
    },
    customChains: [
      {
        network: "basecamp",
        chainId: 123420001114,
        urls: {
          apiURL: "https://basecamp.cloud.blockscout.com/api",
          browserURL: "https://basecamp.cloud.blockscout.com"
        }
      }
    ]
  }
};
