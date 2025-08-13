import { motion } from 'framer-motion';
import {
  Wallet,
  Twitter,
  Shield,
  Globe,
  ExternalLink,
  Check,
  X,
  Settings as SettingsIcon
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { useAuthState, useSocials, useLinkSocials, useAuth } from '@campnetwork/origin/react';
import { usePrivy, useWallets } from '@privy-io/react-auth';
import { Layout } from '@/components/layout/Layout';

interface SocialsData {
  twitter?: boolean;
  discord?: boolean;
  spotify?: boolean;
}

export function Settings() {
  const { authenticated } = useAuthState();
  const { data: socials, isLoading: socialsLoading } = useSocials();
  const { linkTwitter, unlinkTwitter, linkDiscord, unlinkDiscord, linkSpotify, unlinkSpotify } = useLinkSocials();
  const auth = useAuth();

  console.log(authenticated)
  // Privy hooks
  const { authenticated: privyAuthenticated, user, logout } = usePrivy();
  const { wallets } = useWallets();

  // Type assertion for socials data
  const socialsData = socials as SocialsData | undefined;

  const handleDisconnectWallet = async () => {
    try {
      await logout();
    } catch (error) {
      console.error('Failed to disconnect wallet:', error);
    }
  };

  // Get wallet address from Privy
  const getWalletAddress = () => {
    if (wallets.length > 0) {
      return wallets[0].address;
    } else if (user?.wallet) {
      return user.wallet.address;
    }
    return null;
  };

  const formatAddress = (address: string) => {
    if (!address) return '';
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  // Social account handlers
  const handleTwitterLink = async () => {
    try {
      await linkTwitter();
    } catch (error) {
      console.error('Failed to link Twitter:', error);
    }
  };

  const handleTwitterUnlink = async () => {
    try {
      await unlinkTwitter();
    } catch (error) {
      console.error('Failed to unlink Twitter:', error);
    }
  };

  const handleDiscordLink = async () => {
    try {
      await linkDiscord();
    } catch (error) {
      console.error('Failed to link Discord:', error);
    }
  };

  const handleDiscordUnlink = async () => {
    try {
      await unlinkDiscord();
    } catch (error) {
      console.error('Failed to unlink Discord:', error);
    }
  };

  const handleSpotifyLink = async () => {
    try {
      await linkSpotify();
    } catch (error) {
      console.error('Failed to link Spotify:', error);
    }
  };

  const handleSpotifyUnlink = async () => {
    try {
      await unlinkSpotify();
    } catch (error) {
      console.error('Failed to unlink Spotify:', error);
    }
  };

  return (
    <Layout title="Settings">
      <div className="min-h-screen bg-background">
        <div className="container max-w-4xl mx-auto py-8 px-6">
          {/* Header */}
          <motion.div
            className="mb-8"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <div className="flex items-center gap-3 mb-2">
              <SettingsIcon className="w-6 h-6 text-primary" />
              <h1 className="text-3xl font-bold">Settings</h1>
            </div>
            <p className="text-muted-foreground">
              Manage your account, wallet, and social connections
            </p>
          </motion.div>

          <div className="grid gap-6">
            {/* Wallet Connection */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
            >
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Wallet className="w-5 h-5" />
                    Wallet Connection
                  </CardTitle>
                  <CardDescription>
                    Connect your wallet to access all features and publish your projects
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {privyAuthenticated ? (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between p-4 bg-green-50 dark:bg-green-950/20 rounded-lg border border-green-200 dark:border-green-800">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-green-100 dark:bg-green-900 flex items-center justify-center">
                            <Check className="w-5 h-5 text-green-600 dark:text-green-400" />
                          </div>
                          <div>
                            <p className="font-medium text-green-900 dark:text-green-100">
                              Wallet Connected via Privy
                            </p>
                            <p className="text-sm text-green-700 dark:text-green-300">
                              Ready to publish and interact with the blockchain
                            </p>
                          </div>
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={handleDisconnectWallet}
                          className="text-green-700 dark:text-green-300 border-green-300 dark:border-green-700 hover:bg-green-100 dark:hover:bg-green-900"
                        >
                          Disconnect
                        </Button>
                      </div>

                      {/* Wallet Details */}
                      {getWalletAddress() && (
                        <div className="p-4 bg-muted/50 rounded-lg border">
                          <div className="space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="text-sm font-medium">Wallet Address</span>
                              <code className="text-sm bg-background px-2 py-1 rounded">
                                {formatAddress(getWalletAddress()!)}
                              </code>
                            </div>
                            <div className="flex items-center justify-between">
                              <span className="text-sm font-medium">Wallet Type</span>
                              <Badge variant="secondary">
                                {wallets.length > 0 ? wallets[0].walletClientType : 'Embedded'}
                              </Badge>
                            </div>
                            {user?.email && (
                              <div className="flex items-center justify-between">
                                <span className="text-sm font-medium">Connected Email</span>
                                <span className="text-sm text-muted-foreground">{user.email.address}</span>
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="flex items-center justify-between p-4 bg-orange-50 dark:bg-orange-950/20 rounded-lg border border-orange-200 dark:border-orange-800">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-orange-100 dark:bg-orange-900 flex items-center justify-center">
                          <X className="w-5 h-5 text-orange-600 dark:text-orange-400" />
                        </div>
                        <div>
                          <p className="font-medium text-orange-900 dark:text-orange-100">
                            No Wallet Connected
                          </p>
                          <p className="text-sm text-orange-700 dark:text-orange-300">
                            Connect your wallet to access all features
                          </p>
                        </div>
                      </div>
                      <Button variant="outline" size="sm">
                        Connect Wallet
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.div>

            {/* Social Connections */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
            >
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Globe className="w-5 h-5" />
                    Social Connections
                  </CardTitle>
                  <CardDescription>
                    Link your social accounts to enhance your profile and unlock additional features
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Twitter/X Connection */}
                  <div className="flex items-center justify-between p-4 rounded-lg border">
                    <div className="flex items-center gap-3">
                      <img src="/x.png" className="w-8" alt="Twitter" />
                      <div>
                        <p className="font-medium">X (Twitter)</p>
                        <p className="text-sm text-muted-foreground">
                          {socialsLoading ? 'Loading...' :
                            socialsData?.twitter ? 'Connected to your X account' : 'Connect your X account to enhance your profile'}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {socialsData?.twitter ? (
                        <>
                          <Badge variant="secondary" className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
                            <Check className="w-3 h-3 mr-1" />
                            Connected
                          </Badge>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={handleTwitterUnlink}
                            className="text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950"
                          >
                            Unlink
                          </Button>
                        </>
                      ) : (
                        <>
                          <Badge variant="outline">
                            Not Connected
                          </Badge>
                          <Button
                            variant="default"
                            size="sm"
                            onClick={handleTwitterLink}
                            disabled={socialsLoading}
                          >
                            {socialsLoading ? 'Loading...' : 'Link Account'}
                          </Button>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Discord Connection */}
                  <div className="flex items-center justify-between p-4 rounded-lg border">
                    <div className="flex items-center gap-3">
                      <img src="/discord.png" className="w-8" alt="Twitter" />
                      <div>
                        <p className="font-medium">Discord</p>
                        <p className="text-sm text-muted-foreground">
                          {socialsLoading ? 'Loading...' :
                            socialsData?.discord ? 'Connected to your Discord account' : 'Connect your Discord account for community features'}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {socialsData?.discord ? (
                        <>
                          <Badge variant="secondary" className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
                            <Check className="w-3 h-3 mr-1" />
                            Connected
                          </Badge>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={handleDiscordUnlink}
                            className="text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950"
                          >
                            Unlink
                          </Button>
                        </>
                      ) : (
                        <>
                          <Badge variant="outline">
                            Not Connected
                          </Badge>
                          <Button
                            variant="default"
                            size="sm"
                            onClick={handleDiscordLink}
                            disabled={socialsLoading}
                          >
                            {socialsLoading ? 'Loading...' : 'Link Account'}
                          </Button>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Spotify Connection */}
                  <div className="flex items-center justify-between p-4 rounded-lg border">
                    <div className="flex items-center gap-3">
                      <img src="/spotify.png" className="w-8" alt="Twitter" />
                      <div>
                        <p className="font-medium">Spotify</p>
                        <p className="text-sm text-muted-foreground">
                          {socialsLoading ? 'Loading...' :
                            socialsData?.spotify ? 'Connected to your Spotify account' : 'Connect your Spotify account for music integration'}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {socialsData?.spotify ? (
                        <>
                          <Badge variant="secondary" className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
                            <Check className="w-3 h-3 mr-1" />
                            Connected
                          </Badge>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={handleSpotifyUnlink}
                            className="text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950"
                          >
                            Unlink
                          </Button>
                        </>
                      ) : (
                        <>
                          <Badge variant="outline">
                            Not Connected
                          </Badge>
                          <Button
                            variant="default"
                            size="sm"
                            onClick={handleSpotifyLink}
                            disabled={socialsLoading}
                          >
                            {socialsLoading ? 'Loading...' : 'Link Account'}
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            {/* Profile Settings - Commented out per user request */}
            {/* <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
          >
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <User className="w-5 h-5" />
                  Profile Settings
                </CardTitle>
                <CardDescription>
                  Customize your profile and display preferences
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid gap-4">
                  <div className="grid gap-2">
                    <Label htmlFor="display-name">Display Name</Label>
                    <Input 
                      id="display-name" 
                      placeholder="Enter your display name"
                      className="max-w-md"
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="bio">Bio</Label>
                    <Input 
                      id="bio" 
                      placeholder="Tell us about yourself"
                      className="max-w-md"
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div> */}

            {/* Preferences - Commented out per user request */}
            {/* <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.4 }}
          >
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Palette className="w-5 h-5" />
                  Preferences
                </CardTitle>
                <CardDescription>
                  Customize your experience and notifications
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label htmlFor="notifications">Push Notifications</Label>
                    <p className="text-sm text-muted-foreground">
                      Receive notifications about your projects and collaborations
                    </p>
                  </div>
                  <Switch id="notifications" />
                </div>
                
                <Separator />
                
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label htmlFor="auto-save">Auto-save Projects</Label>
                    <p className="text-sm text-muted-foreground">
                      Automatically save your work every few minutes
                    </p>
                  </div>
                  <Switch id="auto-save" defaultChecked />
                </div>
                
                <Separator />
                
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label htmlFor="analytics">Usage Analytics</Label>
                    <p className="text-sm text-muted-foreground">
                      Help improve the platform by sharing anonymous usage data
                    </p>
                  </div>
                  <Switch id="analytics" defaultChecked />
                </div>
              </CardContent>
            </Card>
          </motion.div> */}

            {/* Privacy & Security */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.5 }}
            >
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Shield className="w-5 h-5" />
                    Privacy & Security
                  </CardTitle>
                  <CardDescription>
                    Manage your privacy settings and account security
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label>Profile Visibility</Label>
                      <p className="text-sm text-muted-foreground">
                        Make your profile and projects discoverable by others
                      </p>
                    </div>
                    <Switch defaultChecked />
                  </div>

                  <Separator />

                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label>Show Wallet Address</Label>
                      <p className="text-sm text-muted-foreground">
                        Display your wallet address on your public profile
                      </p>
                    </div>
                    <Switch />
                  </div>

                  <Separator />

                  <Button variant="outline" className="w-full sm:w-auto">
                    <ExternalLink className="w-4 h-4 mr-2" />
                    View Privacy Policy
                  </Button>
                </CardContent>
              </Card>
            </motion.div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
