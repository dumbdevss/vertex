// Transaction utility functions

export const CHAIN_EXPLORERS = {
  123420001114: 'https://basecamp.cloud.blockscout.com/', // Basecamp testnet
  8453: 'https://basescan.org', // Base mainnet
  1: 'https://etherscan.io', // Ethereum mainnet
  11155111: 'https://sepolia.etherscan.io', // Sepolia testnet
} as const;

export const getTransactionUrl = (hash: string, chainId?: number): string => {
  const defaultChainId = 123420001114; // Basecamp testnet
  const explorerUrl = CHAIN_EXPLORERS[chainId as keyof typeof CHAIN_EXPLORERS] || CHAIN_EXPLORERS[defaultChainId];
  return `${explorerUrl}/tx/${hash}`;
};

export const formatTransactionHash = (hash: string): string => {
  return `${hash.slice(0, 6)}...${hash.slice(-4)}`;
};
