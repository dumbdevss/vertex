import React, { useState, useRef, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useDropzone } from 'react-dropzone';
import { 
  Upload, 
  Plus, 
  X, 
  Image as ImageIcon, 
  Video, 
  Music, 
  File as FileIcon,
  Loader2,
  AlertCircle,
  Check,
  Trash2,
  Download
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useFileUpload } from '@/utils/pinata';
import { MultimediaItem } from '@/hooks/tips';
import { useAuth } from "@campnetwork/origin/react";

interface MediaCanvasProps {
  onMediaUpdate?: (media: MultimediaItem[]) => void;
  initialMedia?: MultimediaItem[];
  className?: string;
}

interface CanvasItem {
  id: string;
  file: File;
  ipfsHash: string;
  url: string;
  name: string;
  fileSize: number;
  type: string;
  position: { x: number; y: number };
  size: { width: number; height: number };
  rotation: number;
  isDragging: boolean;
}

export function MediaCanvas({ onMediaUpdate, initialMedia = [], className = '' }: MediaCanvasProps) {
  const [canvasItems, setCanvasItems] = useState<CanvasItem[]>([]);
  const [isDragOver, setIsDragOver] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [selectedItem, setSelectedItem] = useState<string | null>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const { uploadFile } = useFileUpload();
  const { origin, jwt } = useAuth();

  // Convert MultimediaItem to CanvasItem for initial load
  useEffect(() => {
    if (initialMedia.length > 0) {
      const items: CanvasItem[] = initialMedia.map((item, index) => ({
        id: `initial-${index}`,
        file: new File([], 'initial-file'),
        ipfsHash: item.url.replace('https://gateway.pinata.cloud/ipfs/', ''),
        url: item.url,
        name: `Media ${index + 1}`,
        fileSize: 0,
        type: 'image/*',
        position: { 
          x: Number(item.positionX), 
          y: Number(item.positionY) 
        },
        size: { 
          width: Number(item.width), 
          height: Number(item.height) 
        },
        rotation: Number(item.rotation),
        isDragging: false
      }));
      setCanvasItems(items);
    }
  }, [initialMedia]);

  // Update parent when canvas items change
  useEffect(() => {
    const multimediaItems: MultimediaItem[] = canvasItems.map(item => ({
      url: item.url,
      width: BigInt(item.size.width),
      height: BigInt(item.size.height),
      positionX: BigInt(item.position.x),
      positionY: BigInt(item.position.y),
      rotation: BigInt(item.rotation)
    }));
    
    onMediaUpdate?.(multimediaItems);
  }, [canvasItems, onMediaUpdate]);

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    if (!acceptedFiles.length) return;
    
    setIsUploading(true);
    setError(null);
    
    try {
      
      const uploadPromises = acceptedFiles.map(async (file) => {
        setUploadProgress(prev => [...prev, file.name]);
        
        try {
          const result = await uploadFile(file, jwt, origin);
          
          const newItem: CanvasItem = {
            id: `item-${Date.now()}-${Math.random()}`,
            file,
            ipfsHash: result.url,
            url: result.url,
            name: file.name,
            fileSize: file.size,
            type: file.type,
            position: { 
              x: Math.random() * 300, 
              y: Math.random() * 200 
            },
            size: { 
              width: 200, 
              height: 150 
            },
            rotation: 0,
            isDragging: false
          };
          
          setCanvasItems(prev => [...prev, newItem]);
          setUploadProgress(prev => prev.filter(name => name !== file.name));
          
          return result;
        } catch (err) {
          setUploadProgress(prev => prev.filter(name => name !== file.name));
          throw err;
        }
      });
      
      await Promise.all(uploadPromises);
    } catch (err) {
      console.error('Upload failed:', err);
      setError('Failed to upload one or more files');
    } finally {
      setIsUploading(false);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'image/*': ['.png', '.jpg', '.jpeg', '.gif', '.webp'],
      'video/*': ['.mp4', '.webm', '.ogg'],
      'audio/*': ['.mp3', '.wav', '.ogg']
    },
    multiple: true,
    noClick: true // Disable click to upload - drag and drop only
  });

  const getFileIcon = (type: string) => {
    if (type.startsWith('image/')) return <ImageIcon className="w-4 h-4" />;
    if (type.startsWith('video/')) return <Video className="w-4 h-4" />;
    if (type.startsWith('audio/')) return <Music className="w-4 h-4" />;
    return <FileIcon className="w-4 h-4" />;
  };

  const handleFileInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files) {
      onDrop(Array.from(files));
    }
    // Reset input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }, [onDrop]);

  const handleItemDrag = useCallback((itemId: string, newPosition: { x: number; y: number }) => {
    setCanvasItems(prev => 
      prev.map(item => 
        item.id === itemId 
          ? { ...item, position: newPosition }
          : item
      )
    );
  }, []);

  const handleItemResize = useCallback((itemId: string, newSize: { width: number; height: number }) => {
    setCanvasItems(prev => 
      prev.map(item => 
        item.id === itemId 
          ? { ...item, size: newSize }
          : item
      )
    );
  }, []);

  const handleItemRotate = useCallback((itemId: string, rotation: number) => {
    setCanvasItems(prev => 
      prev.map(item => 
        item.id === itemId 
          ? { ...item, rotation }
          : item
      )
    );
  }, []);

  const handleRemoveItem = useCallback((itemId: string) => {
    setCanvasItems(prev => prev.filter(item => item.id !== itemId));
    if (selectedItem === itemId) {
      setSelectedItem(null);
    }
  }, [selectedItem]);

  // Handle keyboard delete
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Delete' && selectedItem) {
        handleRemoveItem(selectedItem);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [selectedItem, handleRemoveItem]);

  // Export selected item as image
  const exportSelectedItem = useCallback(async (format: 'png' | 'jpg') => {
    if (!selectedItem) {
      setError('Please select an item to export');
      return;
    }

    const item = canvasItems.find(i => i.id === selectedItem);
    if (!item || !item.type.startsWith('image/')) {
      setError('Selected item is not an image');
      return;
    }

    try {
      // Create a canvas to render the image
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      const img = new Image();
      
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        canvas.width = item.size.width;
        canvas.height = item.size.height;
        
        // Apply rotation if needed
        if (item.rotation !== 0) {
          ctx!.translate(canvas.width / 2, canvas.height / 2);
          ctx!.rotate((item.rotation * Math.PI) / 180);
          ctx!.translate(-canvas.width / 2, -canvas.height / 2);
        }
        
        ctx!.drawImage(img, 0, 0, canvas.width, canvas.height);
        
        // Download the image
        canvas.toBlob((blob) => {
          if (blob) {
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `${item.name.split('.')[0]}.${format}`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
          }
        }, `image/${format}`, 0.9);
      };
      
      img.src = item.url;
    } catch (err) {
      setError('Failed to export image');
      console.error('Export error:', err);
    }
  }, [selectedItem, canvasItems]);

  const openFileDialog = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  return (
    <div className={`relative w-full h-full min-h-[500px] ${className}`}>
      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept="image/*,video/*,audio/*"
        onChange={handleFileInputChange}
        className="hidden"
      />

      {/* Canvas Area */}
      <div 
        {...getRootProps()}
        className={`
          flex-1 relative bg-gray-50 rounded-lg border-2 border-dashed transition-colors
          ${isDragActive ? 'border-primary bg-primary/5' : 'border-gray-300'}
          ${canvasItems.length === 0 ? 'min-h-[400px]' : ''}
        `}
      >
        {/* Input disabled for click uploads - drag and drop only */}

        {/* Empty state */}
        {canvasItems.length === 0 && !isUploading && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center p-8"
          >
            <Upload className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
            <h3 className="text-lg font-semibold mb-2">Upload Your Media</h3>
            <p className="text-muted-foreground mb-4">
              Drag and drop files here
            </p>
            <p className="text-sm text-muted-foreground">
              Supports images, videos, and audio files
            </p>
          </motion.div>
        )}

        {/* Canvas Items */}
        <AnimatePresence>
          {canvasItems.map((item) => (
            <CanvasMediaItem
              key={item.id}
              item={item}
              isSelected={selectedItem === item.id}
              onSelect={() => setSelectedItem(item.id)}
              onDrag={handleItemDrag}
              onResize={handleItemResize}
              onRotate={handleItemRotate}
              onRemove={() => handleRemoveItem(item.id)}
            />
          ))}
        </AnimatePresence>

        {/* Upload overlay */}
        {isDragActive && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-primary/10 backdrop-blur-sm flex items-center justify-center z-50"
          >
            <div className="text-center">
              <Upload className="w-16 h-16 mx-auto mb-4 text-primary" />
              <p className="text-lg font-semibold text-primary">Drop files to upload</p>
            </div>
          </motion.div>
        )}
      </div>

      {/* Export controls for selected item */}
      {selectedItem && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 20 }}
          className="absolute top-4 right-4 flex gap-2 bg-background/90 backdrop-blur-sm rounded-lg p-2 shadow-lg border"
        >
          <Button
            size="sm"
            variant="outline"
            onClick={() => exportSelectedItem('png')}
            className="flex items-center gap-1"
          >
            <Download className="w-3 h-3" />
            PNG
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => exportSelectedItem('jpg')}
            className="flex items-center gap-1"
          >
            <Download className="w-3 h-3" />
            JPG
          </Button>
          <Button
            size="sm"
            variant="destructive"
            onClick={() => handleRemoveItem(selectedItem)}
            className="flex items-center gap-1"
          >
            <Trash2 className="w-3 h-3" />
            Delete
          </Button>
        </motion.div>
      )}

      {/* Instructions */}
      {canvasItems.length > 0 && (
        <div className="absolute bottom-4 left-4 bg-background/90 backdrop-blur-sm rounded-lg p-3 shadow-lg border text-sm text-muted-foreground">
          <p>• Click to select items</p>
          <p>• Press Delete key to remove selected item</p>
          <p>• Drag to move, resize handles to scale</p>
        </div>
      )}

      {/* Upload progress */}
      <AnimatePresence>
        {uploadProgress.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="absolute bottom-20 right-4 max-w-sm"
          >
            <Card className="p-4">
              <h4 className="font-semibold mb-2 flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin" />
                Uploading Files
              </h4>
              <div className="space-y-1">
                {uploadProgress.map((progress, index) => (
                  <div key={index} className="text-sm flex items-center gap-2">
                    {progress.startsWith('✓') ? (
                      <Check className="w-3 h-3 text-green-500" />
                    ) : progress.startsWith('✗') ? (
                      <AlertCircle className="w-3 h-3 text-red-500" />
                    ) : (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    )}
                    <span className={
                      progress.startsWith('✓') ? 'text-green-600' :
                      progress.startsWith('✗') ? 'text-red-600' :
                      'text-muted-foreground'
                    }>
                      {progress.replace(/^[✓✗]\s/, '')}
                    </span>
                  </div>
                ))}
              </div>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Error display */}
      {error && (
        <Alert className="absolute top-4 left-4 right-4 max-w-md mx-auto">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setError(null)}
            className="absolute top-2 right-2"
          >
            <X className="w-4 h-4" />
          </Button>
        </Alert>
      )}

      {/* Media info panel */}
      {canvasItems.length > 0 && (
        <div className="absolute top-4 left-4">
          <Card className="p-3">
            <div className="flex items-center gap-2 text-sm">
              <Badge variant="secondary">
                {canvasItems.length} {canvasItems.length === 1 ? 'item' : 'items'}
              </Badge>
              <span className="text-muted-foreground">
                Click items to select • Drag to move
              </span>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}

// Individual canvas item component
interface CanvasMediaItemProps {
  item: CanvasItem;
  isSelected: boolean;
  onSelect: () => void;
  onDrag: (itemId: string, position: { x: number; y: number }) => void;
  onResize: (itemId: string, size: { width: number; height: number }) => void;
  onRotate: (itemId: string, rotation: number) => void;
  onRemove: () => void;
}

function CanvasMediaItem({ 
  item, 
  isSelected, 
  onSelect, 
  onDrag, 
  onResize, 
  onRotate, 
  onRemove 
}: CanvasMediaItemProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    onSelect();
    setIsDragging(true);
    setDragStart({
      x: e.clientX - item.position.x,
      y: e.clientY - item.position.y
    });
  }, [item.position, onSelect]);

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (isDragging) {
      onDrag(item.id, {
        x: e.clientX - dragStart.x,
        y: e.clientY - dragStart.y
      });
    }
  }, [isDragging, dragStart, item.id, onDrag]);

  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
  }, []);

  useEffect(() => {
    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      return () => {
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
      };
    }
  }, [isDragging, handleMouseMove, handleMouseUp]);

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.8 }}
      className={`
        absolute cursor-move select-none
        ${isSelected ? 'ring-2 ring-primary ring-offset-2' : ''}
        ${isDragging ? 'z-50' : 'z-10'}
      `}
      style={{
        left: item.position.x,
        top: item.position.y,
        width: item.size.width,
        height: item.size.height,
        transform: `rotate(${item.rotation}deg)`
      }}
      onMouseDown={handleMouseDown}
    >
      <div className="relative w-full h-full group">
        {/* Media content */}
        {item.type.startsWith('image/') ? (
          <img
            src={item.url}
            alt={item.name}
            className="w-full h-full object-cover rounded-lg shadow-lg"
            draggable={false}
          />
        ) : item.type.startsWith('video/') ? (
          <video
            src={item.url}
            className="w-full h-full object-cover rounded-lg shadow-lg"
            controls
          />
        ) : item.type.startsWith('audio/') ? (
          <div className="w-full h-full bg-muted rounded-lg shadow-lg flex items-center justify-center">
            <Music className="w-8 h-8 mb-2" />
            <span className="text-sm truncate">{item.name}</span>
          </div>
        ) : (
          <div className="w-full h-full bg-muted rounded-lg shadow-lg flex items-center justify-center">
            <FileIcon className="w-8 h-8 mb-2" />
            <span className="text-sm truncate">{item.name}</span>
          </div>
        )}

        {/* Controls overlay */}
        {isSelected && (
          <div className="absolute inset-0 pointer-events-none">
            {/* Remove button */}
            <Button
              size="sm"
              variant="destructive"
              className="absolute -top-2 -right-2 w-6 h-6 rounded-full pointer-events-auto"
              onClick={(e) => {
                e.stopPropagation();
                onRemove();
              }}
            >
              <X className="w-3 h-3" />
            </Button>

            {/* Resize handles */}
            <div className="absolute -bottom-2 -right-2 w-4 h-4 bg-primary rounded-full cursor-se-resize pointer-events-auto" />
          </div>
        )}

        {/* File info tooltip */}
        <div className="absolute bottom-2 left-2 opacity-0 group-hover:opacity-100 transition-opacity">
          <Badge variant="secondary" className="text-xs">
            {item.name}
          </Badge>
        </div>
      </div>
    </motion.div>
  );
}
