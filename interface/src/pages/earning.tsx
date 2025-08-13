import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import {
  Plus,
  Edit,
  Eye,
  Trash2,
  Upload,
  DollarSign,
  Calendar,
  Image as ImageIcon,
  Loader2,
  AlertCircle,
  CheckCircle,
  Wallet,
  TrendingUp
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';
import { Layout } from '@/components/layout/Layout';
import { useWallet } from '@/hooks/useWallet';
import { useTipContract, ProjectInfo } from '@/hooks/tips';
import { usePrivy, useWallets } from '@privy-io/react-auth';
import { parseEther } from 'viem';
import { bigint } from 'zod';

export function Earnings() {
  const navigate = useNavigate();
  const { authenticated: privyAuthenticated, user } = usePrivy();
  const { wallets } = useWallets();

  const {
    isLoading,
    error,
    getUserProjects,
    getCreatorBalance,
    withdrawTips
  } = useTipContract();

  const { address: walletAddress } = useWallet();

  const [projects, setProjects] = useState<any[]>([]);
  const [loadingProjects, setLoadingProjects] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [creatorBalance, setCreatorBalance] = useState<bigint>(0n);
  const [loadingBalance, setLoadingBalance] = useState(true);
  const [withdrawing, setWithdrawing] = useState(false);


  // Load user's projects and balance
  useEffect(() => {
    if (privyAuthenticated) {
      loadUserProjects();
      loadCreatorBalance();
    }
  }, [privyAuthenticated]);

  const loadUserProjects = async () => {
    const userAddress = walletAddress;
    if (!userAddress) return;

    setLoadingProjects(true);
    try {
      const projectsData = await getUserProjects(userAddress);
      setProjects(projectsData);
    } catch (err) {
      console.error('Failed to load user projects:', err);
    } finally {
      setLoadingProjects(false);
    }
  };

  const loadCreatorBalance = async () => {
    const userAddress = walletAddress;
    if (!userAddress) return;

    setLoadingBalance(true);
    try {
      const balance = await getCreatorBalance(userAddress);
      console.log('Creator balance:', balance);
      // Balance is already in wei format from the contract
      setCreatorBalance(BigInt(parseEther(balance)));
    } catch (err) {
      console.error('Failed to load creator balance:', err);
    } finally {
      setLoadingBalance(false);
    }
  };



  const handleWithdrawTips = async (amount?: string) => {
    setWithdrawing(true);
    try {
      await withdrawTips(amount);
      await loadCreatorBalance(); // Refresh balance
    } catch (err) {
      console.error('Failed to withdraw tips:', err);
    } finally {
      setWithdrawing(false);
    }
  };

  const formatDate = (timestamp: bigint) => {
    return new Date(Number(timestamp) * 1000).toLocaleDateString();
  };

  const formatEther = (wei: bigint) => {
    return (Number(wei) / 1e18).toFixed(4);
  };

  if (!privyAuthenticated) {
    return (
      <Layout title="My Projects">
        <div className="container max-w-6xl mx-auto py-8 px-6">
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              Please connect your wallet to view your projects.
            </AlertDescription>
          </Alert>
        </div>
      </Layout>
    );
  }

  return (
    <Layout title="My Projects">
      <div className="container max-w-6xl mx-auto py-8 px-6">
        {/* Header */}
        <motion.div
          className="mb-8"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-3xl font-bold">My Projects</h1>
              <p className="text-muted-foreground">
                Manage your multimedia projects and track earnings
              </p>
            </div>
            <Button
              onClick={() => navigate('/projects/new')}
              size="lg"
              className="gap-2"
            >
              <Plus className="w-5 h-5" />
              Create New Project
            </Button>
          </div>

          {/* Stats */}
          {!loadingProjects && (
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 bg-primary/10 rounded-lg flex items-center justify-center">
                      <ImageIcon className="w-4 h-4 text-primary" />
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Total Projects</p>
                      <p className="text-2xl font-bold">{projects.length}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center">
                      <CheckCircle className="w-4 h-4 text-green-600" />
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Published</p>
                      <p className="text-2xl font-bold">
                        {projects.filter(p => p.isPublished).length}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                      <DollarSign className="w-4 h-4 text-blue-600" />
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Total Tip Value</p>
                      <p className="text-2xl font-bold">
                        {projects.reduce((sum, p) => sum + Number(formatEther(p.tipAmount)), 0).toFixed(4)} ETH
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 bg-orange-100 rounded-lg flex items-center justify-center">
                      <TrendingUp className="w-4 h-4 text-orange-600" />
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Available Earnings</p>
                      <p className="text-2xl font-bold">
                        {loadingBalance ? '...' : formatEther(creatorBalance)} ETH
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* Earnings & Withdraw Section */}
          {!loadingProjects && !loadingBalance && creatorBalance > 0n && (
            <Card className="mt-6">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Wallet className="w-5 h-5" />
                  Earnings & Withdrawal
                </CardTitle>
                <CardDescription>
                  Manage your accumulated tips from project views
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">Available Balance</p>
                    <p className="text-3xl font-bold text-green-600">
                      {formatEther(creatorBalance)} ETH
                    </p>
                    <p className="text-sm text-muted-foreground mt-1">
                      Earned from {projects.filter(p => p.isPublished).length} published projects
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      onClick={() => handleWithdrawTips()}
                      disabled={withdrawing || creatorBalance === 0n}
                      size="lg"
                      className="gap-2"
                    >
                      {withdrawing ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Wallet className="w-4 h-4" />
                      )}
                      {withdrawing ? 'Withdrawing...' : 'Withdraw All'}
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </motion.div>

        {/* Error Display */}
        {error && (
          <Alert variant="destructive" className="mb-6">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {/* Projects Grid */}
        {loadingProjects ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <Card key={i}>
                <CardHeader>
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-3 w-1/2" />
                </CardHeader>
                <CardContent>
                  <Skeleton className="h-32 w-full mb-4" />
                  <div className="space-y-2">
                    <Skeleton className="h-3 w-full" />
                    <Skeleton className="h-3 w-2/3" />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : projects.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center py-16"
          >
            <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
              <ImageIcon className="w-8 h-8 text-muted-foreground" />
            </div>
            <h3 className="text-xl font-semibold mb-2">No Projects Yet</h3>
            <p className="text-muted-foreground mb-6">
              Create your first multimedia project to get started
            </p>
            <Button
              onClick={() => navigate('/projects/new')}
              size="lg"
              className="gap-2"
            >
              <Plus className="w-5 h-5" />
              Create Your First Project
            </Button>
          </motion.div>
        ) : (
          <motion.div
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.2 }}
          >
            <AnimatePresence>
              {projects.map((project, index) => (
                <motion.div
                  key={project.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  transition={{ duration: 0.3, delay: index * 0.1 }}
                >
                  <Card className="group hover:shadow-lg transition-all duration-200">
                    <CardHeader>
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <CardTitle className="text-lg line-clamp-1">
                            {project.title}
                          </CardTitle>
                          <p className="text-sm text-muted-foreground mt-1">
                            ID: {project.id.slice(0, 8)}...
                          </p>
                        </div>
                        <div className="flex items-center gap-1 ml-2">
                          {project.isPublished ? (
                            <Badge variant="secondary" className="bg-green-100 text-green-800">
                              Published
                            </Badge>
                          ) : project.isDraft ? (
                            <Badge variant="outline">
                              Draft
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="bg-gray-100">
                              Unpublished
                            </Badge>
                          )}
                        </div>
                      </div>
                    </CardHeader>

                    <CardContent>
                      {/* Preview Image Placeholder */}
                      <div className="aspect-video bg-gradient-to-br from-blue-50 to-indigo-100 rounded-lg mb-4 flex items-center justify-center border-2 border-dashed border-blue-200">
                        <div className="text-center">
                          <ImageIcon className="w-12 h-12 text-blue-400 mx-auto mb-2" />
                          <p className="text-sm text-blue-600 font-medium">Project Preview</p>
                        </div>
                      </div>

                      {/* Project Stats */}
                      <div className="space-y-3">
                        {/* Earnings Section */}
                        <div className="bg-green-50 rounded-lg p-3 border border-green-200">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-sm font-medium text-green-800">Earnings</span>
                            <TrendingUp className="w-4 h-4 text-green-600" />
                          </div>
                          <div className="grid grid-cols-2 gap-2 text-sm">
                            <div>
                              <span className="text-green-600">Tip Amount:</span>
                              <p className="font-bold text-green-800">{formatEther(project.tipAmount)} ETH</p>
                            </div>
                            <div>
                              <span className="text-green-600">Total Earned:</span>
                              <p className="font-bold text-green-800">{formatEther(project.totalTipsPaid || 0n)} ETH</p>
                            </div>
                          </div>
                        </div>

                        {/* Project Info */}
                        <div className="space-y-2">
                          <div className="flex items-center justify-between text-sm">
                            <span className="text-muted-foreground flex items-center gap-1">
                              <Calendar className="w-3 h-3" />
                              Created:
                            </span>
                            <span className="font-medium">{formatDate(project.createdAt)}</span>
                          </div>
                          
                          {project.publishedAt && project.publishedAt > 0n && (
                            <div className="flex items-center justify-between text-sm">
                              <span className="text-muted-foreground flex items-center gap-1">
                                <Upload className="w-3 h-3" />
                                Published:
                              </span>
                              <span className="font-medium">{formatDate(project.publishedAt)}</span>
                            </div>
                          )}
                          
                          <div className="flex items-center justify-between text-sm">
                            <span className="text-muted-foreground flex items-center gap-1">
                              <Edit className="w-3 h-3" />
                              Last Updated:
                            </span>
                            <span className="font-medium">{formatDate(project.updatedAt)}</span>
                          </div>
                        </div>

                        {/* Creator Info */}
                        <div className="pt-2 border-t border-gray-100">
                          <div className="flex items-center justify-between text-sm">
                            <span className="text-muted-foreground">Creator:</span>
                            <span className="font-mono text-xs bg-gray-100 px-2 py-1 rounded">
                              {project.creator.slice(0, 6)}...{project.creator.slice(-4)}
                            </span>
                          </div>
                        </div>

                        {/* Action Buttons */}
                        <div className="flex items-center gap-2 pt-2">
                          <Button
                            variant="outline"
                            size="sm"
                            className="flex-1"
                            onClick={() => navigate(`/editor?project=${project.id}`)}
                          >
                            <Eye className="w-4 h-4 mr-2" />
                            View
                          </Button>
                          
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => navigate(`/projects/edit/${project.id}`)}
                          >
                            <Edit className="w-4 h-4 mr-2" />
                            Edit
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </AnimatePresence>
          </motion.div>
        )}
      </div>
    </Layout>
  );
}
