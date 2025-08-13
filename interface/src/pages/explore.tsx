import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
	Card,
	CardContent,
	CardHeader,
	CardTitle,
	CardFooter
} from '@/components/ui/card';
import { Layout } from '@/components/layout/Layout';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { useWallet } from "@/hooks/useWallet";
import {
	Search,
	Eye,
	Coins,
	User,
	Calendar,
	Loader2,
	AlertCircle,
	Sparkles,
	Filter
} from 'lucide-react';
import { useTipContract, PublishedProjectsData } from '@/hooks/tips';
import { usePrivy } from '@privy-io/react-auth';
import { toast } from 'sonner';
import { formatEther } from 'viem';
import { useProjectStore } from '@/store/project-store';
import { showTransactionToast } from '@/components/ui/transaction-toast';

interface ProjectCard {
	id: string;
	title: string;
	creator: string;
	tipAmount: bigint;
	publishedAt: bigint;
}

export function ExplorePage() {
	const navigate = useNavigate();
	const { user } = usePrivy();
	const { getAllPublishedProjects, viewProject, createNewProject, isLoading, getProjectMultimedia } = useTipContract();

	const [projects, setProjects] = useState<ProjectCard[]>([]);
	const [filteredProjects, setFilteredProjects] = useState<ProjectCard[]>([]);
	const [searchQuery, setSearchQuery] = useState('');
	const [isLoadingProjects, setIsLoadingProjects] = useState(true);
	const [error, setError] = useState<string | null>(null);
	const [payingForProject, setPayingForProject] = useState<string | null>(null);
	const [completedPayment, setCompletedPayment] = useState<{projectId: string, hash: string, newProjectId: string, projectTitle: string} | null>(null);
	const { createProject, addObject } = useProjectStore();
	const { address } = useWallet();

	// Load published projects
	useEffect(() => {
		loadPublishedProjects();
	}, []);

	// Filter projects based on search
	useEffect(() => {
		if (!searchQuery.trim()) {
			setFilteredProjects(projects);
		} else {
			const filtered = projects.filter(project =>
				project.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
				project.creator.toLowerCase().includes(searchQuery.toLowerCase())
			);
			setFilteredProjects(filtered);
		}
	}, [searchQuery, projects]);

	// Handle project data loading after payment completion
	useEffect(() => {
		const loadProjectData = async () => {
			if (!completedPayment || !address) return;

			try {
				console.log('Loading project multimedia after payment...');
				
				// Wait a bit for blockchain state to update
				await new Promise(resolve => setTimeout(resolve, 2000));
				
				const multimedia = await getProjectMultimedia(completedPayment.projectId, address);
				console.log('Multimedia loaded:', multimedia);

				// Create project and add objects
				createProject('copy of ' + completedPayment.projectTitle, '', completedPayment.newProjectId);

				multimedia.forEach((item) => {
					addObject({
						type: 'image',
						x: Number(item.positionX),
						y: Number(item.positionY),
						width: Number(item.width),
						height: Number(item.height),
						rotation: Number(item.rotation),
						scaleX: 1,
						scaleY: 1,
						visible: true,
						locked: false,
						src: item.url,
					});
				});

				await createNewProject({
					projectId: completedPayment.newProjectId,
					title: `Copy of ${completedPayment.projectTitle}`
				});

				toast.success('Project copied to your workspace!');
				navigate(`/editor?project=${completedPayment.newProjectId}`);
				
			} catch (err) {
				console.error('Failed to load project data:', err);
				toast.error('Failed to load project data. Please try again.');
			} finally {
				setPayingForProject(null);
				setCompletedPayment(null);
			}
		};

		loadProjectData();
	}, [completedPayment]);

	const loadPublishedProjects = async () => {
		try {
			setIsLoadingProjects(true);
			setError(null);

			const data: PublishedProjectsData = await getAllPublishedProjects();

			const projectCards: ProjectCard[] = data.projectIds.map((id, index) => ({
				id,
				title: data.titles[index] || 'Untitled Project',
				creator: data.creators[index],
				tipAmount: data.tipAmounts[index],
				publishedAt: data.publishedAts[index]
			}));

			// Sort by most recent first
			projectCards.sort((a, b) => Number(b.publishedAt) - Number(a.publishedAt));

			setProjects(projectCards);
		} catch (err) {
			console.error('Failed to load published projects:', err);
			setError('Failed to load published projects');
		} finally {
			setIsLoadingProjects(false);
		}
	};

	const handleViewProject = async (project: ProjectCard) => {
		if (!user?.wallet?.address) {
			toast.error('Please connect your wallet to view projects');
			return;
		}

		// If user is the creator, they can view for free
		if (project.creator.toLowerCase() === user.wallet.address.toLowerCase()) {
			navigate(`/editor?project=${project.id}`);
			return;
		}

		try {
			setPayingForProject(project.id);

			// Pay tip to view project
			const tipAmountEth = formatEther(project.tipAmount);
			const hash = await viewProject(project.id, tipAmountEth);
			console.log('Payment transaction hash:', hash);

			showTransactionToast('Payment successful! Creating your copy...', hash);

			// Create a new project ID and trigger the useEffect to handle data loading
			const newProjectId = `copy-${project.id}-${Date.now()}`;
			
			setCompletedPayment({
				projectId: project.id,
				hash,
				newProjectId,
				projectTitle: project.title
			});

		} catch (err) {
			console.error('Failed to view project:', err);
			toast.error('Failed to view project. Please try again.');
			setPayingForProject(null);
		}
	};

	const formatAddress = (address: string) => {
		return `${address.slice(0, 6)}...${address.slice(-4)}`;
	};

	const formatDate = (timestamp: bigint) => {
		return new Date(Number(timestamp) * 1000).toLocaleDateString();
	};

	if (isLoadingProjects) {
		return (
			<div className="min-h-screen bg-background">
				<div className="container mx-auto px-4 py-8">
					<div className="flex items-center justify-center min-h-[400px]">
						<div className="text-center">
							<Loader2 className="w-8 h-8 animate-spin mx-auto mb-4" />
							<p className="text-muted-foreground">Loading published projects...</p>
						</div>
					</div>
				</div>
			</div>
		);
	}

	return (
		<Layout title="Settings">
			<div className="min-h-screen bg-background">
				<div className="container mx-auto px-4 py-8">
					{/* Header */}
					<div className="mb-8">
						<div className="flex items-center gap-3 mb-4">
							<Sparkles className="w-8 h-8 text-primary" />
							<h1 className="text-3xl font-bold">Explore Projects</h1>
						</div>
						<p className="text-muted-foreground text-lg">
							Discover and view amazing projects from the community
						</p>
					</div>

					{/* Search and Filters */}
					<div className="mb-8">
						<div className="flex gap-4 items-center">
							<div className="relative flex-1">
								<Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
								<Input
									placeholder="Search projects or creators..."
									value={searchQuery}
									onChange={(e) => setSearchQuery(e.target.value)}
									className="pl-10"
								/>
							</div>
							<Button variant="outline" className="flex items-center gap-2">
								<Filter className="w-4 h-4" />
								Filter
							</Button>
						</div>
					</div>

					{/* Error State */}
					{error && (
						<Card className="mb-8">
							<CardContent className="pt-6">
								<div className="flex items-center gap-2 text-destructive">
									<AlertCircle className="w-5 h-5" />
									<p>{error}</p>
								</div>
								<Button
									variant="outline"
									onClick={loadPublishedProjects}
									className="mt-4"
								>
									Try Again
								</Button>
							</CardContent>
						</Card>
					)}

					{/* Projects Grid */}
					{filteredProjects.length === 0 && !error ? (
						<Card>
							<CardContent className="pt-6">
								<div className="text-center py-12">
									<Sparkles className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
									<h3 className="text-lg font-semibold mb-2">No Projects Found</h3>
									<p className="text-muted-foreground">
										{searchQuery ? 'Try adjusting your search terms' : 'Be the first to publish a project!'}
									</p>
								</div>
							</CardContent>
						</Card>
					) : (
						<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
							<AnimatePresence>
								{filteredProjects.map((project, index) => (
									<motion.div
										key={project.id}
										initial={{ opacity: 0, y: 20 }}
										animate={{ opacity: 1, y: 0 }}
										exit={{ opacity: 0, y: -20 }}
										transition={{ delay: index * 0.1 }}
									>
										<Card className="h-full hover:shadow-lg transition-shadow">
											<CardHeader>
												<CardTitle className="flex items-center justify-between">
													<span className="truncate">{project.title}</span>
													<Badge variant="secondary" className="ml-2 flex items-center gap-1">
														<Coins className="w-3 h-3" />
														{formatEther(project.tipAmount)} CAMP
													</Badge>
												</CardTitle>
											</CardHeader>

											<CardContent className="space-y-3">
												<div className="flex items-center gap-2 text-sm text-muted-foreground">
													<User className="w-4 h-4" />
													<span>{formatAddress(project.creator)}</span>
												</div>

												<div className="flex items-center gap-2 text-sm text-muted-foreground">
													<Calendar className="w-4 h-4" />
													<span>Published {formatDate(project.publishedAt)}</span>
												</div>

												<Separator />

												<div className="text-sm text-muted-foreground">
													{project.creator.toLowerCase() === user?.wallet?.address?.toLowerCase() ? (
														<p className="text-green-600">✓ Your project - Free to view</p>
													) : (
														<p>Pay {formatEther(project.tipAmount)} CAMP to view and copy</p>
													)}
												</div>
											</CardContent>

											<CardFooter>
												<Button
													className="w-full"
													onClick={() => handleViewProject(project)}
													disabled={payingForProject === project.id}
												>
													{payingForProject === project.id ? (
														<>
															<Loader2 className="w-4 h-4 mr-2 animate-spin" />
															Processing...
														</>
													) : (
														<>
															<Eye className="w-4 h-4 mr-2" />
															{project.creator.toLowerCase() === user?.wallet?.address?.toLowerCase()
																? 'View Project'
																: 'Pay & View'
															}
														</>
													)}
												</Button>
											</CardFooter>
										</Card>
									</motion.div>
								))}
							</AnimatePresence>
						</div>
					)}

					{/* Stats Footer */}
					{projects.length > 0 && (
						<div className="mt-12 text-center text-sm text-muted-foreground">
							<p>Showing {filteredProjects.length} of {projects.length} published projects</p>
						</div>
					)}
				</div>
			</div>
		</Layout>
	);
}