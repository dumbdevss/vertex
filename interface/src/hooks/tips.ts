import { useState, useCallback } from 'react';
import { useWallets } from '@privy-io/react-auth';
import { createPublicClient, createWalletClient, custom, http, parseEther, formatEther } from 'viem';
import { basecampTestnet } from 'viem/chains';
import TipAbi from '../contract/tip.json';

const CONTRACT_ADDRESS = import.meta.env.VITE_TIP_CONTRACT as `0x${string}`;

// Types for the contract
export interface MultimediaItem {
  url: string;
  width: bigint;
  height: bigint;
  positionX: bigint;
  positionY: bigint;
  rotation: bigint;
}

export interface ProjectInfo {
  id: string;
  creator: string;
  title: string;
  tipAmount: bigint;
  isPublished: boolean;
  isDraft: boolean;
  createdAt: bigint;
  updatedAt: bigint;
  publishedAt: bigint;
}

export interface CreateProjectParams {
  projectId: string;
  title: string;
}

export interface SaveToDraftParams {
  projectId: string;
  multimedia: MultimediaItem[];
}

export interface PublishProjectParams {
  projectId: string;
  multimedia: MultimediaItem[];
  tipAmount: string; // in ETH
}

export interface UpdateProjectNameParams {
  projectId: string;
  newTitle: string;
}

export interface PublishedProjectsData {
  projectIds: string[];
  creators: string[];
  titles: string[];
  tipAmounts: bigint[];
  publishedAts: bigint[];
}

export function useTipContract() {
  const { wallets } = useWallets();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Create public client for read operations
  const publicClient = createPublicClient({
    chain: basecampTestnet,
    transport: http()
  });


  // Get wallet client for write operations
  const getWalletClient = useCallback(async () => {
    if (!wallets[0]) throw new Error('No wallet connected');
    
    const provider = await wallets[0].getEthereumProvider();
    const walletClient = createWalletClient({
      chain: basecampTestnet,
      transport: custom(provider)
    });
    
    return walletClient;
  }, [wallets]);

  // Read functions
  const getTotalProjects = useCallback(async (): Promise<bigint> => {
    try {
      const result = await publicClient.readContract({
        address: CONTRACT_ADDRESS,
        abi: TipAbi,
        functionName: 'getTotalProjects'
      });
      return result as bigint;
    } catch (err) {
      console.error('Error getting total projects:', err);
      throw err;
    }
  }, [publicClient]);

  const getProjectInfo = useCallback(async (projectId: string): Promise<ProjectInfo> => {
    try {
      const result = await publicClient.readContract({
        address: CONTRACT_ADDRESS,
        abi: TipAbi,
        functionName: 'getProjectInfo',
        args: [projectId]
      });
      
      const [id, creator, title, tipAmount, isPublished, isDraft, createdAt, updatedAt, publishedAt] = result as any[];
      
      return {
        id,
        creator,
        title,
        tipAmount,
        isPublished,
        isDraft,
        createdAt,
        updatedAt,
        publishedAt
      };
    } catch (err) {
      console.error('Error getting project info:', err);
      throw err;
    }
  }, [publicClient]);

  const getProjectMultimedia = useCallback(async (projectId: string, sender: `0x${string}`): Promise<MultimediaItem[]> => {
    try {
      const result = await publicClient.readContract({
        address: CONTRACT_ADDRESS,
        abi: TipAbi,
        functionName: 'getProjectMultimedia',
        args: [projectId, sender]
      });
      return result as MultimediaItem[];
    } catch (err) {
      console.error('Error getting project multimedia:', err);
      throw err;
    }
  }, [publicClient]);

  const getAllPublishedProjects = useCallback(async (): Promise<PublishedProjectsData> => {
    try {
      const result = await publicClient.readContract({
        address: CONTRACT_ADDRESS,
        abi: TipAbi,
        functionName: 'getAllPublishedProjects'
      });
      
      const [projectIds, creators, titles, tipAmounts, publishedAts] = result as any[];
      
      return {
        projectIds,
        creators,
        titles,
        tipAmounts,
        publishedAts
      };
    } catch (err) {
      console.error('Error getting all published projects:', err);
      throw err;
    }
  }, [publicClient]);

  const getUserProjects = useCallback(async (userAddress: string): Promise<any[]> => {
    try {
      const result = await publicClient.readContract({
        address: CONTRACT_ADDRESS,
        abi: TipAbi,
        functionName: 'getUserProjects',
        args: [userAddress as `0x${string}`]
      });
      return result as any[];
    } catch (err) {
      console.error('Error getting user projects:', err);
      throw err;
    }
  }, [publicClient]);

  const getCreatorBalance = useCallback(async (creatorAddress: string): Promise<string> => {
    try {
      const result = await publicClient.readContract({
        address: CONTRACT_ADDRESS,
        abi: TipAbi,
        functionName: 'getCreatorBalance',
        args: [creatorAddress as `0x${string}`]
      });
      return formatEther(result as bigint);
    } catch (err) {
      console.error('Error getting creator balance:', err);
      throw err;
    }
  }, [publicClient]);

  const hasAccessToProject = useCallback(async (projectId: string, userAddress: string): Promise<boolean> => {
    try {
      const result = await publicClient.readContract({
        address: CONTRACT_ADDRESS,
        abi: TipAbi,
        functionName: 'hasAccessToProject',
        args: [projectId, userAddress as `0x${string}`]
      });
      return result as boolean;
    } catch (err) {
      console.error('Error checking project access:', err);
      throw err;
    }
  }, [publicClient]);

  // Write functions
  const createNewProject = useCallback(async (params: CreateProjectParams): Promise<string> => {
    setIsLoading(true);
    setError(null);

    console.log(params);
    
    try {
      const walletClient = await getWalletClient();
      const [account] = await walletClient.getAddresses();
      
      const hash = await walletClient.writeContract({
        address: CONTRACT_ADDRESS,
        abi: TipAbi,
        functionName: 'createProject',
        args: [
          params.projectId,
          params.title
        ],
        account,
        chain: basecampTestnet
      });
      
      return hash;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to create project';
      setError(errorMessage);
      console.error('Error creating project:', err);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, [getWalletClient]);

  const saveToDraft = useCallback(async (params: SaveToDraftParams): Promise<string> => {
    setIsLoading(true);
    setError(null);
    
    try {
      const walletClient = await getWalletClient();
      const [account] = await walletClient.getAddresses();
      
      const hash = await walletClient.writeContract({
        address: CONTRACT_ADDRESS,
        abi: TipAbi,
        functionName: 'saveToDraft',
        args: [
          params.projectId,
          params.multimedia
        ],
        account,
        chain: basecampTestnet
      });
      
      return hash;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to save to draft';
      setError(errorMessage);
      console.error('Error saving to draft:', err);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, [getWalletClient]);

  const publishProject = useCallback(async (params: PublishProjectParams): Promise<string> => {
    setIsLoading(true);
    setError(null);
    
    try {
      const walletClient = await getWalletClient();
      const [account] = await walletClient.getAddresses();
      
      const hash = await walletClient.writeContract({
        address: CONTRACT_ADDRESS,
        abi: TipAbi,
        functionName: 'publishProject',
        args: [
          params.projectId,
          params.multimedia,
          parseEther(params.tipAmount)
        ],
        account,
        chain: basecampTestnet
      });
      
      return hash;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to publish project';
      setError(errorMessage);
      console.error('Error publishing project:', err);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, [getWalletClient]);

  const unpublishProject = useCallback(async (projectId: string): Promise<string> => {
    setIsLoading(true);
    setError(null);
    
    try {
      const walletClient = await getWalletClient();
      const [account] = await walletClient.getAddresses();
      
      const hash = await walletClient.writeContract({
        address: CONTRACT_ADDRESS,
        abi: TipAbi,
        functionName: 'unpublishProject',
        args: [projectId],
        account,
        chain: basecampTestnet
      });
      
      return hash;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to unpublish project';
      setError(errorMessage);
      console.error('Error unpublishing project:', err);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, [getWalletClient]);

  const viewProject = useCallback(async (projectId: string, tipAmount?: string): Promise<string> => {
    setIsLoading(true);
    setError(null);
    
    try {
      const walletClient = await getWalletClient();
      const [account] = await walletClient.getAddresses();
      
      const hash = await walletClient.writeContract({
        address: CONTRACT_ADDRESS,
        abi: TipAbi,
        functionName: 'viewProject',
        args: [projectId],
        value: tipAmount ? parseEther(tipAmount) : 0n,
        account,
        chain: basecampTestnet
      });
      
      return hash;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to view project';
      setError(errorMessage);
      console.error('Error viewing project:', err);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, [getWalletClient]);

  const updateTipAmount = useCallback(async (projectId: string, newTipAmount: string): Promise<string> => {
    setIsLoading(true);
    setError(null);
    
    try {
      const walletClient = await getWalletClient();
      const [account] = await walletClient.getAddresses();
      
      const hash = await walletClient.writeContract({
        address: CONTRACT_ADDRESS,
        abi: TipAbi,
        functionName: 'updateTipAmount',
        args: [projectId, parseEther(newTipAmount)],
        account,
        chain: basecampTestnet
      });
      
      return hash;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to update tip amount';
      setError(errorMessage);
      console.error('Error updating tip amount:', err);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, [getWalletClient]);

  const updateProjectName = useCallback(async (params: UpdateProjectNameParams): Promise<string> => {
    setIsLoading(true);
    setError(null);
    
    try {
      const walletClient = await getWalletClient();
      const [account] = await walletClient.getAddresses();
      
      const hash = await walletClient.writeContract({
        address: CONTRACT_ADDRESS,
        abi: TipAbi,
        functionName: 'updateProjectName',
        args: [
          params.projectId,
          params.newTitle
        ],
        account,
        chain: basecampTestnet
      });
      
      return hash;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to update project name';
      setError(errorMessage);
      console.error('Error updating project name:', err);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, [getWalletClient]);

  const withdrawTips = useCallback(async (amount?: string): Promise<string> => {
    setIsLoading(true);
    setError(null);
    
    try {
      const walletClient = await getWalletClient();
      const [account] = await walletClient.getAddresses();
      
      const hash = await walletClient.writeContract({
        address: CONTRACT_ADDRESS,
        abi: TipAbi,
        functionName: 'withdrawTips',
        args: amount ? [parseEther(amount)] : [],
        account,
        chain: basecampTestnet
      });
      
      return hash;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to withdraw tips';
      setError(errorMessage);
      console.error('Error withdrawing tips:', err);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, [getWalletClient]);

  // Return all functions and state
  return {
    // State
    isLoading,
    error,
    
    // Read functions
    getTotalProjects,
    getProjectInfo,
    getProjectMultimedia,
    getAllPublishedProjects,
    getUserProjects,
    getCreatorBalance,
    hasAccessToProject,
    
    // Write functions
    createNewProject,
    saveToDraft,
    publishProject,
    unpublishProject,
    viewProject,
    updateTipAmount,
    updateProjectName,
    withdrawTips
  };
}