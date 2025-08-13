import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Wallet, LogOut, AlertTriangle, CheckCircle } from "lucide-react";
import { useWallet } from "@/hooks/useWallet";
import { formatEther } from "viem";
import { useBalance } from "wagmi";

export const WalletConnection = () => {
  const {
    ready,
    authenticated,
    isConnected,
    address,
    chain,
    user,
    connectWallet,
    disconnectWallet,
    switchToBasecamp,
    isOnbasecamp,
    hasWallet,
  } = useWallet();

  const { data: balance } = useBalance({
    address: address as `0x${string}`,
    query: {
      enabled: !!address && isConnected,
    }
  });

  if (!ready) {
    return (
      <Button variant="outline" disabled>
        <Wallet className="mr-2 h-4 w-4" />
        Loading...
      </Button>
    );
  }

  if (!authenticated || !hasWallet || !isConnected) {
    return (

      <Button
        variant="default"
        size="lg"
        onClick={connectWallet}
        className="h-10"
      >
        <Wallet className="w-4 h-4 mr-2" />
        <span className="hidden sm:inline">
          Connect Wallet
        </span>
      </Button>
    );
  }

  const formatAddress = (addr: string) => {
    return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" className="flex items-center gap-2">
          <Wallet className="h-4 w-4" />
          <span className="hidden sm:inline">{formatAddress(address!)}</span>
          {!isOnbasecamp && (
            <AlertTriangle className="h-4 w-4 text-yellow-500" />
          )}
          {isOnbasecamp && (
            <CheckCircle className="h-4 w-4 text-green-500" />
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuLabel>Wallet Details</DropdownMenuLabel>
        <DropdownMenuSeparator />

        <div className="px-2 py-1.5 text-sm">
          <div className="font-medium">Address</div>
          <div className="text-muted-foreground font-mono text-xs">
            {address}
          </div>
        </div>

        {user?.email && (
          <div className="px-2 py-1.5 text-sm">
            <div className="font-medium">Email</div>
            <div className="text-muted-foreground text-xs">
              {user.email.address}
            </div>
          </div>
        )}

        <div className="px-2 py-1.5 text-sm">
          <div className="font-medium">Network</div>
          <div className="flex items-center gap-2">
            <span className="text-muted-foreground text-xs">
              {chain?.name || 'Unknown'}
            </span>
            {isOnbasecamp ? (
              <Badge variant="secondary" className="text-xs">
                <CheckCircle className="mr-1 h-3 w-3" />
                Basecamp
              </Badge>
            ) : (
              <Badge variant="destructive" className="text-xs">
                <AlertTriangle className="mr-1 h-3 w-3" />
                Wrong Network
              </Badge>
            )}
          </div>
        </div>

        {balance && (
          <div className="px-2 py-1.5 text-sm">
            <div className="font-medium">Balance</div>
            <div className="text-muted-foreground text-xs">
              {parseFloat(formatEther(balance.value)).toFixed(4)} ETH
            </div>
          </div>
        )}

        <DropdownMenuSeparator />

        {!isOnbasecamp && (
          <DropdownMenuItem onClick={switchToBasecamp}>
            <AlertTriangle className="mr-2 h-4 w-4" />
            Switch to Basecamp
          </DropdownMenuItem>
        )}

        <DropdownMenuItem onClick={disconnectWallet} className="text-red-600">
          <LogOut className="mr-2 h-4 w-4" />
          Disconnect
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
