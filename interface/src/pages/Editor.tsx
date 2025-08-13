
import { useEffect, useState, useRef } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useDropzone } from 'react-dropzone';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useAuth } from "@campnetwork/origin/react";
import { Stage, Layer, Image as KonvaImage, Transformer } from 'react-konva';
import {
  Upload,
  Layers,
  Move,
  Square,
  Circle,
  Type,
  Eye,
  EyeOff,
  Lock,
  Unlock,
  Trash2,
  Save,
  Download,
  Edit3,
  Check
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useProjectStore } from '@/store/project-store';
import { useTipContract } from '@/hooks/tips';
import { useFileUpload } from '@/utils/pinata';
import useImage from 'use-image';
import { PublishModal } from '@/components/modals/PublishModal';

import { toast } from 'sonner';
import { showTransactionToast } from '@/components/ui/transaction-toast';

// Types for better type safety
interface ImageObject {
  id: string;
  type: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  scaleX: number;
  scaleY: number;
  visible: boolean;
  locked: boolean;
  src: string;
  originalFile?: string;
  ipfsHash?: string;
  zIndex: number;
}

// Konva Image Component
function CanvasImage({
  imageObj,
  isSelected,
  onSelect,
  onChange
}: {
  imageObj: ImageObject;
  isSelected: boolean;
  onSelect: () => void;
  onChange: (newAttrs: Partial<ImageObject>) => void;
}) {
  const [image] = useImage(imageObj.src);
  const shapeRef = useRef<any>();
  const trRef = useRef<any>();

  useEffect(() => {
    if (isSelected) {
      trRef.current.nodes([shapeRef.current]);
      trRef.current.getLayer().batchDraw();
    }
  }, [isSelected]);

  return (
    <>
      <KonvaImage
        ref={shapeRef}
        {...imageObj}
        image={image}
        draggable
        onClick={onSelect}
        onTap={onSelect}
        onDragEnd={(e) => {
          onChange({
            ...imageObj,
            x: e.target.x(),
            y: e.target.y(),
          });
        }}
        onTransformEnd={(e) => {
          const node = shapeRef.current;
          const scaleX = node.scaleX();
          const scaleY = node.scaleY();

          node.scaleX(1);
          node.scaleY(1);

          onChange({
            ...imageObj,
            x: node.x(),
            y: node.y(),
            width: Math.max(5, node.width() * scaleX),
            height: Math.max(node.height() * scaleY),
          });
        }}
      />
      {isSelected && (
        <Transformer
          ref={trRef}
          flipEnabled={false}
          boundBoxFunc={(oldBox, newBox) => {
            if (Math.abs(newBox.width) < 5 || Math.abs(newBox.height) < 5) {
              return oldBox;
            }
            return newBox;
          }}
        />
      )}
    </>
  );
}

export function Editor() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const projectId = searchParams.get('project');
  const [selectedId, selectShape] = useState<string | null>(null);
  const [stageRef, setStageRef] = useState<any>(null);
  const [isSaving, setIsSaving] = useState(false);

  const [showPublishModal, setShowPublishModal] = useState(false);

  const { origin, jwt } = useAuth();

  const {
    createNewProject,
    saveToDraft,
    publishProject,
    isLoading,
  } = useTipContract();

  const {
    currentProject,
    loadProject,
    createProject,
    addObject,
    updateObject,
    deleteObject,
    selectedObjectId,
    selectObject,
    updateProjectMeta,
  } = useProjectStore();

  const { uploadFile } = useFileUpload();

  useEffect(() => {
    const initializeProject = async () => {
      if (projectId) {
        loadProject(projectId);
      } else {
        // Create a new project if none specified
        const newProject = createProject('Untitled Project');
        const hash = await createNewProject({ projectId: newProject.id, title: 'Untitled Project' });
        showTransactionToast('Project created successfully!', hash);

        window.history.replaceState({}, '', `/editor?project=${newProject.id}`);
      }
    };

    initializeProject();
  }, [projectId, loadProject, createProject]);



  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: {
      'image/*': ['.png', '.jpg', '.jpeg', '.gif', '.webp']
    },
    noClick: true, // Disable click to upload - drag and drop only
    onDrop: async (acceptedFiles) => {
      for (const file of acceptedFiles) {
        try {
          // Upload to Pinata first
          const uploadResult = await uploadFile(file, jwt, origin);
          const ipfsUrl = uploadResult.url;

          addObject({
            type: 'image',
            x: Math.random() * 400 + 50,
            y: Math.random() * 300 + 50,
            width: 200,
            height: 200,
            rotation: 0,
            scaleX: 1,
            scaleY: 1,
            visible: true,
            locked: false,
            src: ipfsUrl,
          });

          toast.success(`Added ${file.name} to canvas`);
        } catch (error) {
          console.error('Failed to upload file:', error);
          toast.error(`Failed to upload ${file.name}`);
        }
      }
    },
  });

  const handleStageClick = (e: any) => {
    const clickedOnEmpty = e.target === e.target.getStage();
    if (clickedOnEmpty) {
      selectShape(null);
      selectObject(null);
    }
  };

  const selectedObject = currentProject?.objects.find(obj => obj.id === selectedObjectId);

  const handleSaveProject = async () => {
    if (!currentProject?.title?.trim()) {
      toast.error('Please enter a project name');
      return;
    }

    if (!currentProject?.objects || currentProject.objects.length === 0) {
      toast.error('Please add at least one image to save');
      return;
    }



    setIsSaving(true);
    try {
      // Update project name
      // updateProject(currentProject.id, { name: projectName });

      // Convert objects to multimedia format for contract
      const multimedia = currentProject.objects.map(obj => ({
        url: obj.src,
        width: BigInt(Math.round(obj.width)),
        height: BigInt(Math.round(obj.height)),
        positionX: BigInt(Math.round(obj.x)),
        positionY: BigInt(Math.round(obj.y)),
        rotation: BigInt(Math.round(obj.rotation))
      }));

      // Save to blockchain as draft
      const hash = await saveToDraft({ projectId: currentProject.id, multimedia });

      if (!hash) {
        throw new Error('Failed to save to blockchain');
      }

      showTransactionToast('Project saved as draft successfully!', hash);
    } catch (error) {
      console.error('Failed to save project:', error);
      toast.error('Failed to save project');
    } finally {
      setIsSaving(false);
    }
  };



  const handlePublishProject = async (tipAmount: string) => {
    if (!currentProject?.title?.trim()) {
      toast.error('Please enter a project name');
      return;
    }

    if (!currentProject?.objects || currentProject.objects.length === 0) {
      toast.error('Please add at least one image to publish');
      return;
    }

    try {
      // Convert objects to multimedia format for contract
      const multimedia = currentProject.objects.map(obj => ({
        url: obj.src,
        width: BigInt(Math.round(obj.width)),
        height: BigInt(Math.round(obj.height)),
        positionX: BigInt(Math.round(obj.x)),
        positionY: BigInt(Math.round(obj.y)),
        rotation: BigInt(Math.round(obj.rotation))
      }));

      // Publish to blockchain
      const hash = await publishProject({
        projectId: currentProject.id,
        multimedia,
        tipAmount
      });

      showTransactionToast('Project published successfully!', hash);
      
      // Navigate to explore page to see published project
      navigate('/explore');
    } catch (error) {
      console.error('Failed to publish project:', error);
      throw error; // Re-throw to let modal handle the error display
    }
  };

  return (
    <div className=" flex">
      {/* Canvas Area */}
      <div className="flex-1 relative">
        {/* Drop Zone Overlay */}
        {isDragActive && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="absolute inset-0 z-50 bg-primary/10 border-2 border-dashed border-primary flex items-center justify-center"
          >
            <div className="text-center">
              <Upload className="w-12 h-12 text-primary mx-auto mb-4" />
              <p className="text-lg font-semibold text-primary">Drop images here</p>
              <p className="text-sm text-muted-foreground">PNG, JPG, GIF up to 10MB</p>
            </div>
          </motion.div>
        )}

        {/* Canvas */}
        <div
          {...getRootProps({ className: 'w-full h-full canvas-container' })}
          style={{ cursor: isDragActive ? 'copy' : 'default' }}
        >
          <input {...getInputProps()} style={{ display: 'none' }} />

          <Stage
            width={window.innerWidth - 400} // Account for panels
            height={window.innerHeight - 64} // Account for topbar
            ref={setStageRef}
            onClick={handleStageClick}
            onTap={handleStageClick}
          >
            <Layer>
              {currentProject?.objects
                ?.filter(obj => obj.visible)
                .sort((a, b) => (a.zIndex || 0) - (b.zIndex || 0))
                .map((obj) => {
                  if (obj.type === 'image' && obj.src && !obj.locked) {
                    return (
                      <CanvasImage
                        key={obj.id}
                        imageObj={obj as ImageObject}
                        isSelected={obj.id === selectedObjectId}
                        onSelect={() => {
                          selectShape(obj.id);
                          selectObject(obj.id);
                        }}
                        onChange={(newAttrs) => {
                          updateObject(obj.id, newAttrs as any);
                        }}
                      />
                    );
                  }
                  return null;
                })}
            </Layer>
          </Stage>
        </div>

        {/* Canvas Toolbar */}
        <div className="absolute bottom-6 left-1/2 transform -translate-x-1/2">
          <Card className="p-2">
            <div className="flex items-center gap-2">
              {/* Preview button commented out as requested */}
              {/* <Button variant="ghost" size="sm">
                <Eye className="w-4 h-4" />
              </Button> */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="default"
                    size="sm"
                    // onClick={handleSaveProject}
                    disabled={isSaving || isLoading}
                  >
                    {isSaving || isLoading ? (
                      <motion.div
                        animate={{ rotate: 360 }}
                        transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                      >
                        <Save />
                      </motion.div>
                    ) : (
                      <Save className="w-4 h-4" />
                    )}
                    Export Image
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="center">
                  <DropdownMenuItem>
                    <Download className="w-4 h-4 mr-2" />
                    Export as PNG
                  </DropdownMenuItem>
                  <DropdownMenuItem>
                    <Download className="w-4 h-4 mr-2" />
                    Export as JPG
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </Card>
        </div>
      </div>

      {/* Right Panel */}
      <div className="w-80 border-l border-border bg-background flex flex-col">
        {/* Layers Panel */}
        <Card className="m-4 mb-2 flex-1">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-2">
              <Layers className="w-4 h-4" />
              Layers ({currentProject?.objects.length || 0})
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="space-y-1 max-h-64 overflow-y-auto scrollbar-thin">
              {currentProject?.objects
                ?.sort((a, b) => (b.zIndex || 0) - (a.zIndex || 0))
                .map((obj) => (
                  <div
                    key={obj.id}
                    className={`
                      flex items-center gap-3 px-4 py-2 text-sm cursor-pointer hover:bg-accent/50
                      ${obj.id === selectedObjectId ? 'bg-accent' : ''}
                    `}
                    onClick={() => selectObject(obj.id)}
                  >
                    <div className="flex items-center gap-2 flex-1">
                      <div className="w-6 h-6 bg-muted rounded border flex items-center justify-center">
                        {obj.type === 'image' && <img src={obj.src} alt="" className="w-full h-full object-cover" />}
                        {obj.type === 'text' && 'T'}
                        {obj.type === 'shape' && '⬜'}
                      </div>
                      <span className="truncate text-xs">
                        {obj.type === 'image' ? (obj.src.split('/').pop().slice(40) || 'Image') : obj.type}
                      </span>

                    </div>

                    <div className="flex items-center gap-1">


                      <Button
                        variant="ghost"
                        size="icon"
                        className="w-6 h-6"
                        onClick={(e) => {
                          e.stopPropagation();
                          updateObject(obj.id, { visible: !obj.visible });
                        }}
                      >
                        {obj.visible ? (
                          <Eye className="w-3 h-3" />
                        ) : (
                          <EyeOff className="w-3 h-3" />
                        )}
                      </Button>

                      <Button
                        variant="ghost"
                        size="icon"
                        className="w-6 h-6"
                        onClick={(e) => {
                          e.stopPropagation();
                          updateObject(obj.id, { locked: !obj.locked });
                        }}
                      >
                        {obj.locked ? (
                          <Lock className="w-3 h-3" />
                        ) : (
                          <Unlock className="w-3 h-3" />
                        )}
                      </Button>
                    </div>
                  </div>
                ))}

              {(!currentProject?.objects || currentProject.objects.length === 0) && (
                <div className="p-8 text-center text-muted-foreground">
                  <Layers className="w-8 h-8 mx-auto mb-2" />
                  <p className="text-sm">No objects yet</p>
                  <p className="text-xs">Drag images to get started</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Properties Panel */}
        {selectedObject && (
          <Card className="m-4 mt-2">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center justify-between">
                Properties
                <Button
                  variant="ghost"
                  size="icon"
                  className="w-6 h-6 text-destructive"
                  onClick={() => {
                    deleteObject(selectedObject.id);
                    selectObject(null);
                  }}
                >
                  <Trash2 className="w-3 h-3" />
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs">X Position</Label>
                  <Input
                    type="number"
                    value={Math.round(selectedObject.x)}
                    onChange={(e) =>
                      updateObject(selectedObject.id, { x: Number(e.target.value) })
                    }
                    className="h-8"
                  />
                </div>
                <div>
                  <Label className="text-xs">Y Position</Label>
                  <Input
                    type="number"
                    value={Math.round(selectedObject.y)}
                    onChange={(e) =>
                      updateObject(selectedObject.id, { y: Number(e.target.value) })
                    }
                    className="h-8"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs">Width</Label>
                  <Input
                    type="number"
                    value={Math.round(selectedObject.width)}
                    onChange={(e) =>
                      updateObject(selectedObject.id, { width: Number(e.target.value) })
                    }
                    className="h-8"
                  />
                </div>
                <div>
                  <Label className="text-xs">Height</Label>
                  <Input
                    type="number"
                    value={Math.round(selectedObject.height)}
                    onChange={(e) =>
                      updateObject(selectedObject.id, { height: Number(e.target.value) })
                    }
                    className="h-8"
                  />
                </div>
              </div>

              <div>
                <Label className="text-xs">Rotation</Label>
                <Input
                  type="number"
                  value={Math.round(selectedObject.rotation)}
                  onChange={(e) =>
                    updateObject(selectedObject.id, { rotation: Number(e.target.value) })
                  }
                  className="h-8"
                />
              </div>

              <div className="flex items-center gap-2">
                <Badge variant={selectedObject.visible ? 'default' : 'secondary'}>
                  {selectedObject.visible ? 'Visible' : 'Hidden'}
                </Badge>
                <Badge variant={selectedObject.locked ? 'destructive' : 'secondary'}>
                  {selectedObject.locked ? 'Locked' : 'Unlocked'}
                </Badge>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Action Buttons */}
        <Card className="m-4 mt-2">
          <CardContent className="pt-6">
            <div className="space-y-2">
              <Button
                onClick={handleSaveProject}
                disabled={isSaving || isLoading}
                className="w-full"
                variant="outline"
              >
                {isSaving ? (
                  <>
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                      className="mr-2"
                    >
                      <Save className="w-4 h-4" />
                    </motion.div>
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4 mr-2" />
                    Save Draft
                  </>
                )}
              </Button>
              
              <Button
                onClick={() => setShowPublishModal(true)}
                disabled={!currentProject?.objects?.length || !currentProject?.title?.trim() || isLoading}
                className="w-full"
              >
                <Upload className="w-4 h-4 mr-2" />
                Publish Project
              </Button>
            </div>
          </CardContent>
        </Card>

      </div>

      {/* Publish Modal */}
      <PublishModal
        isOpen={showPublishModal}
        onClose={() => setShowPublishModal(false)}
        onPublish={handlePublishProject}
        projectName={currentProject?.title || ''}
        multimedia={currentProject?.objects?.map(obj => ({
          url: obj.src,
          width: BigInt(Math.round(obj.width)),
          height: BigInt(Math.round(obj.height)),
          positionX: BigInt(Math.round(obj.x)),
          positionY: BigInt(Math.round(obj.y)),
          rotation: BigInt(Math.round(obj.rotation))
        })) || []}
        isLoading={isLoading}
      />
    </div>
  );
}
