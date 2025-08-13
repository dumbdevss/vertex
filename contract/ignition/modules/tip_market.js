// This setup uses Hardhat Ignition to manage smart contract deployments.
// Learn more about it at https://hardhat.org/ignition

const { buildModule } = require("@nomicfoundation/hardhat-ignition/modules");

module.exports = buildModule("TipMarketModule", (m) => {
  // Deploy the IPMarketplace contract (no constructor parameters required)
  const tipMarket = m.contract("IPMarketplace", []);

  return { tipMarket };
});
