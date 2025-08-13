import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Download,
  Upload,
  Save,
  Loader2,
  DollarSign,
  ArrowLeft,
  CheckCircle,
  AlertCircle,
  Eye
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Separator } from '@/components/ui/separator';
import { Layout } from '@/components/layout/Layout';
import { MediaCanvas } from '@/components/canvas/MediaCanvas';
import { useTipContract, MultimediaItem, CreateProjectParams } from '@/hooks/tips';
import { usePrivy } from '@privy-io/react-auth';

interface MediaItem {
  id: string;
  url: string;
  width: number;
  height: number;
  positionX: number;
  positionY: number;
  rotation: number;
  type: 'image' | 'video' | 'audio';
  originalFileName?: string;
}

interface ProjectFormData {
  title: string;
  tipAmount: string;
  multimedia: MultimediaItem[];
}

export function ProjectEditor() {
  const { projectId } = useParams<{ projectId?: string }>();
  const navigate = useNavigate();
  const { authenticated: privyAuthenticated } = usePrivy();

  const {
    isLoading,
    error,
    publishProject,
    saveToDraft,
    getProjectInfo,
    getProjectMultimedia
  } = useTipContract();

  const [formData, setFormData] = useState<ProjectFormData>({
    title: '',
    tipAmount: '0.01',
    multimedia: []
  });

  const [isPublished, setIsPublished] = useState(false);
  const [isDraft, setIsDraft] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [selectedImageForSave, setSelectedImageForSave] = useState<string | null>(null);

  // Load existing project if editing
  useEffect(() => {
    if (projectId && privyAuthenticated) {
      loadProject(projectId);
    }
  }, [projectId, privyAuthenticated]);

  const loadProject = async (id: string) => {
    try {
      const [projectInfo, multimedia] = await Promise.all([
        getProjectInfo(id),
        getProjectMultimedia(id)
      ]);

      setFormData({
        title: projectInfo.title,
        tipAmount: (Number(projectInfo.tipAmount) / 1e18).toString(), // Convert from Wei
        multimedia
      });

      setIsPublished(projectInfo.isPublished);
      setIsDraft(projectInfo.isDraft);
    } catch (err) {
      console.error('Failed to load project:', err);
    }
  };

  const validateForm = () => {
    const errors: string[] = [];

    if (!formData.title.trim()) {
      errors.push('Project title is required');
    }

    if (formData.multimedia.length === 0) {
      errors.push('At least one media item is required');
    }

    if (!selectedImageForSave) {
      errors.push('Please select an image to save with the project');
    }

    if (parseFloat(formData.tipAmount) <= 0) {
      errors.push('Tip amount must be greater than 0');
    }

    setValidationErrors(errors);
    return errors.length === 0;
  };

  const handleInputChange = (field: keyof ProjectFormData, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    setSaveStatus('idle');
  };

  const handleMediaUpdate = (multimedia: MultimediaItem[]) => {
    setFormData(prev => ({ ...prev, multimedia }));
    setSaveStatus('idle');

    // Auto-select first image if none selected
    if (!selectedImageForSave && multimedia.length > 0) {
      const firstImage = multimedia.find(item => item.url.includes('image') || item.url.includes('jpg') || item.url.includes('png'));
      if (firstImage) {
        setSelectedImageForSave(firstImage.url);
      }
    }
  };

  const handleSelectImageForSave = (imageUrl: string) => {
    setSelectedImageForSave(selectedImageForSave === imageUrl ? null : imageUrl);
  };

  const handleSave = async (publish: boolean = false) => {
    if (!validateForm()) return;

    setSaveStatus('saving');

    try {
      const multimedia = formData.multimedia.map(item => ({
        url: item.url,
        width: BigInt(Math.round(Number(item.width))),
        height: BigInt(Math.round(Number(item.height))),
        positionX: BigInt(Math.round(Number(item.positionX))),
        positionY: BigInt(Math.round(Number(item.positionY))),
        rotation: BigInt(Math.round(Number(item.rotation)))
      }));

      // Always save as draft (publish functionality commented out as requested)
      await saveToDraft({
        projectId: projectId || `project_${Date.now()}`,
        multimedia
      });

      setSaveStatus('saved');

      // Navigate to projects page after successful save
      setTimeout(() => {
        navigate('/projects');
      }, 1500);

    } catch (error) {
      console.error('Save failed:', error);
      setSaveStatus('error');

      setTimeout(() => {
        setSaveStatus('idle');
      }, 3000);
    }
  };

  if (!privyAuthenticated) {
    return (
      <Layout title="Project Editor">
        <div className="container max-w-4xl mx-auto py-8 px-6">
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              Please connect your wallet to create or edit projects.
            </AlertDescription>
          </Alert>
        </div>
      </Layout>
    );
  }

  return (
    <Layout title={projectId ? 'Edit Project' : 'Create Project'}>
      <div className="container max-w-6xl mx-auto py-8 px-6">
        {/* Header */}
        <motion.div
          className="mb-8"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-4">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate('/projects')}
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Projects
              </Button>
              <div>
                <h1 className="text-3xl font-bold">
                  {projectId ? 'Edit Project' : 'Create New Project'}
                </h1>
                <p className="text-muted-foreground">
                  {projectId ? 'Update your project details and media' : 'Design and publish your multimedia project'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {isPublished && (
                <Badge variant="secondary" className="bg-green-100 text-green-800">
                  Published
                </Badge>
              )}
              {isDraft && !isPublished && (
                <Badge variant="outline">
                  Draft
                </Badge>
              )}
            </div>
          </div>

          {/* Save status */}
          {saveStatus !== 'idle' && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-4"
            >
              {saveStatus === 'saving' && (
                <Alert>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <AlertDescription>Saving project to blockchain...</AlertDescription>
                </Alert>
              )}
              {saveStatus === 'saved' && (
                <Alert className="border-green-200 bg-green-50">
                  <CheckCircle className="h-4 w-4 text-green-600" />
                  <AlertDescription className="text-green-800">
                    Project saved as draft successfully! Redirecting...
                  </AlertDescription>
                </Alert>
              )}
              {saveStatus === 'error' && (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>
                    Failed to save project. Please try again.
                  </AlertDescription>
                </Alert>
              )}
            </motion.div>
          )}

          {/* Validation errors */}
          {validationErrors.length > 0 && (
            <Alert variant="destructive" className="mb-4">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                <ul className="list-disc list-inside">
                  {validationErrors.map((error, index) => (
                    <li key={index}>{error}</li>
                  ))}
                </ul>
              </AlertDescription>
            </Alert>
          )}
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Project Details Form */}
          <motion.div
            className="lg:col-span-1"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
          >
            <Card>
              <CardHeader>
                <CardTitle>Project Details</CardTitle>
                <CardDescription>
                  Set up your project information and pricing
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="title">Project Title</Label>
                  <Input
                    id="title"
                    placeholder="Enter project title"
                    value={formData.title}
                    onChange={(e) => handleInputChange('title', e.target.value)}
                  />
                </div>

                <Separator />

                <div className="space-y-2">
                  <Label htmlFor="tipAmount">Tip Amount (ETH)</Label>
                  <div className="relative">
                    <DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      id="tipAmount"
                      type="number"
                      step="0.001"
                      min="0"
                      placeholder="0.01"
                      className="pl-10"
                      value={formData.tipAmount}
                      onChange={(e) => handleInputChange('tipAmount', e.target.value)}
                    />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Amount users pay to view your project
                  </p>
                </div>

                <Separator />

                {/* Action Buttons */}
                <div className="space-y-3">
                  <Button
                    onClick={() => handleSave(false)}
                    disabled={isSaving}
                    className="w-full"
                    variant="outline"
                  >
                    {isSaving ? (
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    ) : (
                      <Save className="w-4 h-4 mr-2" />
                    )}
                    Save as Draft
                  </Button>

                  <Button
                    onClick={() => handleSave(true)}
                    disabled={isSaving || isPublished}
                    className="w-full"
                  >
                    {isSaving ? (
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    ) : (
                      <Upload className="w-4 h-4 mr-2" />
                    )}
                    {isPublished ? 'Published' : 'Publish Project'}
                  </Button>

                  <Button
                    onClick={() => { }}
                    variant="ghost"
                    className="w-full"
                  >
                    <Eye className="w-4 h-4 mr-2" />
                    Preview
                  </Button>
                </div>

                {/* Project Stats */}
                {formData.multimedia.length > 0 && (
                  <div className="pt-4 border-t">
                    <h4 className="font-medium mb-2">Project Stats</h4>
                    <div className="space-y-1 text-sm text-muted-foreground">
                      <div className="flex justify-between">
                        <span>Media Items:</span>
                        <span>{formData.multimedia.length}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Tip Amount:</span>
                        <span>{formData.tipAmount} ETH</span>
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>

          {/* Media Canvas */}
          <motion.div
            className="lg:col-span-2"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
          >
            <Card className="h-full">
              <CardHeader>
                <CardTitle>Media Canvas</CardTitle>
                <CardDescription>
                  Upload and arrange your multimedia content. All files are stored on IPFS via Pinata.
                </CardDescription>
              </CardHeader>
              <CardContent className="h-[600px]">
                <MediaCanvas
                  onMediaUpdate={handleMediaUpdate}
                  initialMedia={formData.multimedia}
                  className="h-full"
                />
              </CardContent>
            </Card>
          </motion.div>
        </div>

        {/* Error Display */}
        {error && (
          <Alert variant="destructive" className="mt-6">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
      </div>
    </Layout>
  );
}
