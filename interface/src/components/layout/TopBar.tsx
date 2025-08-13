
import { motion } from 'framer-motion';
import {
  Save,
  Download,
  Upload,
  Share2,
  Undo,
  Redo,
  Play,
  Settings,
  Bell,
  Wallet,
  ChevronDown,
  Edit3
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useProjectStore } from '@/store/project-store';
import { useAuthState, CampModal, useAuth } from '@campnetwork/origin/react';
import { usePrivy, useWallets } from '@privy-io/react-auth';
import { useSetActiveWallet } from '@privy-io/wagmi';
import { useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { useTipContract } from '@/hooks/tips';
import { WalletConnection } from './WalletConnection';
import { showTransactionToast } from '@/components/ui/transaction-toast';

interface TopBarProps {
  title?: string;
  isEditor?: boolean;
}

export function TopBar({ title = 'Vertex Art Forge', isEditor = false }: TopBarProps) {
  const {
    currentProject,
    canUndo,
    canRedo,
    undo,
    redo,
    saveProject,
    updateProjectMeta
  } = useProjectStore();

  const { authenticated, loading } = useAuthState();
  const auth = useAuth();
  const navigate = useNavigate();
  
  // Blockchain hooks
  const { updateProjectName } = useTipContract();

  // Privy hooks
  const { login, logout, authenticated: privyAuthenticated, user } = usePrivy();
  const { wallets } = useWallets();
  const { setActiveWallet } = useSetActiveWallet();

  // Wallet state
  const [walletAddress, setWalletAddress] = useState<string>('');
  
  // Project name editing state
  const [isEditingName, setIsEditingName] = useState(false);
  const [projectName, setProjectName] = useState('');

  // Sync project name with current project
  useEffect(() => {
    if (currentProject?.title) {
      setProjectName(currentProject.title);
    } else {
      setProjectName(title);
    }
  }, [currentProject?.title, title]);

  // Set active wallet when wallets change (Privy)
  useEffect(() => {
    // Set the latest wallet as the active wallet
    // This fixes a Privy quirk where wagmi prefers a previously connected extension wallet
    // over newly created Privy embedded wallets
    if (wallets.length > 0) {
      setActiveWallet(wallets[0]);
    }
  }, [wallets, setActiveWallet]);

  // Set up provider when auth is available
  useEffect(() => {
    if (auth && typeof window !== 'undefined' && window.ethereum) {
      try {
        auth.setProvider({
          provider: window.ethereum,
          info: { name: "MetaMask", icon: "https://metamask.io/images/metamask-logo.png" },
        });
      } catch (error) {
        console.error('Failed to set provider:', error);
      }
    }
  }, []);

  // Get wallet address and balance when authenticated
  useEffect(() => {
    const getWalletInfo = async () => {
      if (privyAuthenticated && user) {
        try {
          // Get wallet address from Privy user or active wallet
          let address = '';
          if (wallets.length > 0) {
            address = wallets[0].address;
          } else if (user.wallet) {
            address = user.wallet.address;
          }

          setWalletAddress(address || '0x1234...5678'); // Fallback for development

        } catch (error) {
          console.error('Failed to get wallet info:', error);
          // Set fallback values for development
          setWalletAddress('0x1234...5678');
        }
      } else {
        setWalletAddress('');
      }
    };

    getWalletInfo();
  }, [privyAuthenticated, user, wallets]);

  const handleConnect = async () => {
    try {
      // Use Privy login for wallet connection
      await login();
    } catch (error) {
      console.error('Failed to connect wallet:', error);
    }
  };

  const handleDisconnect = async () => {
    try {
      // Use Privy logout for disconnection
      await logout();
    } catch (error) {
      console.error('Failed to disconnect wallet:', error);
    }
  };

  const formatAddress = (address: string) => {
    if (!address) return '';
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  const handleSave = () => {
    saveProject();
    // Add toast notification here
  };

  const handleNameEdit = () => {
    setIsEditingName(true);
  };

  const handleNameSave = async () => {
    if (currentProject && projectName.trim()) {
      // Update project name in store using updateProjectMeta
      updateProjectMeta({ title: projectName.trim() });
      
      // Also update the project name on the blockchain if the project exists
      if (currentProject.id) {
        const hash = await updateProjectName({
          projectId: currentProject.id,
          newTitle: projectName.trim()
        });
        showTransactionToast('Project name updated successfully!', hash);
      }
      
      setIsEditingName(false);
    }
  };

  const handleNameCancel = () => {
    // Reset to original name
    if (currentProject?.title) {
      setProjectName(currentProject.title);
    } else {
      setProjectName(title);
    }
    setIsEditingName(false);
  };

  const handleNameKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleNameSave();
    } else if (e.key === 'Escape') {
      handleNameCancel();
    }
  };

  return (
    <motion.header
      className="fixed top-0 left-16 right-0 z-30 h-16 bg-background/80 backdrop-blur-sm border-b border-border"
      initial={{ y: -64 }}
      animate={{ y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <div className="flex items-center justify-between h-full px-6">
        {/* Left Section - Title & Project Info */}
        <div className="flex items-center gap-4">
          {isEditor && currentProject ? (
            <div className="flex items-center gap-2">
              {isEditingName ? (
                <Input
                  value={projectName}
                  onChange={(e) => setProjectName(e.target.value)}
                  onBlur={handleNameSave}
                  onKeyDown={handleNameKeyDown}
                  className="text-lg font-semibold bg-transparent border-none shadow-none p-0 h-auto focus-visible:ring-0 focus-visible:ring-offset-0 min-w-[200px]"
                  autoFocus
                />
              ) : (
                <div 
                  className="flex items-center gap-2 cursor-pointer hover:bg-accent/50 rounded px-2 py-1 transition-colors"
                  onClick={handleNameEdit}
                >
                  <h1 className="text-lg font-semibold">
                    {projectName || 'Untitled Project'}
                  </h1>
                  <Edit3 className="w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
              )}
            </div>
          ) : (
            <h1 className="text-lg font-semibold">
              {title}
            </h1>
          )}

          {isEditor && currentProject && (
            <div className="flex items-center gap-2">
              <Badge variant="secondary" className="text-xs">
                Draft
              </Badge>
              <span className="text-xs text-muted-foreground">
                Auto-saved 2 min ago
              </span>
            </div>
          )}
        </div>

        {/* Center Section - Editor Controls */}
        {isEditor && (
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={undo}
              disabled={!canUndo()}
              className="gap-2"
            >
              <Undo className="w-4 h-4" />
              Undo
            </Button>

            <Button
              variant="ghost"
              size="sm"
              onClick={redo}
              disabled={!canRedo()}
              className="gap-2"
            >
              <Redo className="w-4 h-4" />
              Redo
            </Button>

            <div className="w-px h-6 bg-border mx-2" />

            <Button
              variant="ghost"
              size="sm"
              onClick={handleSave}
              className="gap-2"
            >
              <Save className="w-4 h-4" />
              Save
            </Button>

          
          </div>
        )}

        {/* Right Section - Actions */}
        <div className="flex items-center gap-3">
          {isEditor && (
            <Button className="btn-gradient gap-2">
              <Share2 className="w-4 h-4" />
              Publish
            </Button>
          )}

          {/* {!isEditor && (
            <Button variant="ghost" size="icon">
              <Bell className="w-4 h-4" />
            </Button>
          )} */}

          <CampModal />

          <WalletConnection />
            
        </div>
      </div>
    </motion.header>
  );
}
