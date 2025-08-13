import { usePrivy, useWallets } from '@privy-io/react-auth';
import { useAccount, useDisconnect } from 'wagmi';
import { useCallback } from 'react';

export const useWallet = () => {
  const { 
    ready, 
    authenticated, 
    user, 
    login, 
    logout: privyLogout,
    connectWallet,
    createWallet
  } = usePrivy();
  
  const { wallets } = useWallets();
  const { address, isConnected, chain } = useAccount();
  const { disconnect } = useDisconnect();

  const connectWalletWithPrivy = useCallback(async () => {
    if (!authenticated) {
      // If not authenticated, show Privy login modal
      await login();
    } else if (wallets.length === 0) {
      // If authenticated but no wallets, connect or create one
      try {
        await connectWallet();
      } catch (error) {
        // If connecting fails, try creating an embedded wallet
        await createWallet();
      }
    }
  }, [authenticated, wallets.length, login, connectWallet, createWallet]);

  const disconnectWallet = useCallback(async () => {
    if (isConnected) {
      disconnect();
    }
    await privyLogout();
  }, [isConnected, disconnect, privyLogout]);

  const switchToBasecamp = useCallback(async () => {
    if (wallets.length > 0) {
      const wallet = wallets[0];
      try {
        await wallet.switchChain(123420001114); // basecamp chain ID
      } catch (error) {
        console.error('Failed to switch to Sepolia:', error);
        throw error;
      }
    }
  }, [wallets]);

  return {
    // Connection state
    ready,
    authenticated,
    isConnected,
    address,
    chain,
    user,
    wallets,
    
    // Actions
    connectWallet: connectWalletWithPrivy,
    disconnectWallet,
    switchToBasecamp,
    
    // Utilities
    isOnbasecamp: chain?.id === 123420001114,
    hasWallet: wallets.length > 0,
  };
};
