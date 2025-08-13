import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogDescription,
  DialogFooter 
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { 
  Upload, 
  Loader2, 
  AlertCircle, 
  Eye,
  Coins
} from 'lucide-react';
import { MultimediaItem } from '@/hooks/tips';

interface PublishModalProps {
  isOpen: boolean;
  onClose: () => void;
  onPublish: (tipAmount: string) => Promise<void>;
  projectName: string;
  multimedia: MultimediaItem[];
  isLoading?: boolean;
}

export function PublishModal({ 
  isOpen, 
  onClose, 
  onPublish, 
  projectName, 
  multimedia,
  isLoading = false 
}: PublishModalProps) {
  const [tipAmount, setTipAmount] = useState('0.001');
  const [error, setError] = useState<string | null>(null);

  const handlePublish = async () => {
    setError(null);
    
    if (!tipAmount || parseFloat(tipAmount) < 0) {
      setError('Please enter a valid tip amount');
      return;
    }

    if (multimedia.length === 0) {
      setError('Please add at least one media item to your project');
      return;
    }

    try {
      await onPublish(tipAmount);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to publish project');
    }
  };

  const tipAmountInWei = parseFloat(tipAmount || '0') * 1e18;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Upload className="w-5 h-5" />
            Publish Project
          </DialogTitle>
          <DialogDescription>
            Set a tip amount for others to view your project on the marketplace
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Project Summary */}
          <div className="bg-muted/50 rounded-lg p-4 space-y-3">
            <div>
              <Label className="text-sm font-medium">Project Name</Label>
              <p className="text-sm text-muted-foreground mt-1">{projectName}</p>
            </div>
            
            <div>
              <Label className="text-sm font-medium">Media Items</Label>
              <div className="flex flex-wrap gap-1 mt-1">
                {multimedia.map((item, index) => (
                  <Badge key={index} variant="secondary" className="text-xs">
                    Media {index + 1}
                  </Badge>
                ))}
                <Badge variant="outline" className="text-xs">
                  {multimedia.length} total
                </Badge>
              </div>
            </div>
          </div>

          <Separator />

          {/* Tip Amount Input */}
          <div className="space-y-2">
            <Label htmlFor="tipAmount" className="flex items-center gap-2">
              <Coins className="w-4 h-4" />
              Tip Amount (CAMP)
            </Label>
            <Input
              id="tipAmount"
              type="number"
              step="0.001"
              min="0"
              value={tipAmount}
              onChange={(e) => setTipAmount(e.target.value)}
              placeholder="0.001"
              className="text-right"
            />
            <p className="text-xs text-muted-foreground">
              Users will need to pay this amount to view your project
            </p>
          </div>

          {/* Preview Info */}
          <div className="bg-primary/5 rounded-lg p-3 space-y-2">
            <div className="flex items-center gap-2 text-sm">
              <Eye className="w-4 h-4" />
              <span className="font-medium">Marketplace Preview</span>
            </div>
            <div className="text-sm text-muted-foreground space-y-1">
              <p>• Your project will be visible on the explorer page</p>
              <p>• Users can pay {tipAmount} CAMP to view and copy your project</p>
              <p>• You'll earn tips from each viewer</p>
            </div>
          </div>

          {/* Error Display */}
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex items-center gap-2 text-sm text-destructive bg-destructive/10 rounded-lg p-3"
            >
              <AlertCircle className="w-4 h-4" />
              {error}
            </motion.div>
          )}
        </div>

        <DialogFooter className="gap-2">
          <Button 
            variant="outline" 
            onClick={onClose}
            disabled={isLoading}
          >
            Cancel
          </Button>
          <Button 
            onClick={handlePublish}
            disabled={isLoading || !tipAmount}
            className="min-w-[100px]"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Publishing...
              </>
            ) : (
              <>
                <Upload className="w-4 h-4 mr-2" />
                Publish
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
