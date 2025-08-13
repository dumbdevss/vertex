import { useState, useCallback } from 'react';
import { PinataSDK } from 'pinata';
import { useToast } from '../hooks/use-toast';

// Initialize Pinata SDK
const pinata = new PinataSDK({
  pinataJwt: import.meta.env.VITE_PINATA_JWT || '',
  pinataGateway: import.meta.env.VITE_PINATA_GATEWAY || 'gateway.pinata.cloud',
});

export interface UploadResult {
  url: string;
  hash: string;
  size: number;
}

// async function assignImage(imageId: string, jwt: string) {
//   await fetch(`${import.meta.env.VITE_ORIGIN_API}/auth/merv/assign-image`, {
//     method: "POST",
//     headers: {
//       Authorization: `Bearer ${jwt}`,
//       "Content-Type": "application/json",
//     },
//     body: JSON.stringify({ image_id: imageId }),
//   });
// }

export const handleMint = async (file: File, meta: Record<string, unknown>, jwt: string, origin: any) => {
  if (!origin || !jwt) throw new Error("User not authenticated");

  const licence = {
    price: 0n,
    duration: 25920000,
    royaltyBps: 5,
    paymentToken: "0x1aE9c40eCd2DD6ad5858E5430A556d7aff28A44b",
  } as const;

  await origin.mintFile(file, meta, licence);
};

export const useFileUpload = () => {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const { toast } = useToast();

  // Upload thumbnail to Pinata
  const uploadFile = useCallback(async (file: File, jwt: string, origin: any): Promise<UploadResult | null> => {
    if (!file) {
      toast({
        title: "No file selected",
        description: "Please select a thumbnail image to upload.",
        variant: "destructive",
      });
      return null;
    }

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast({
        title: "Invalid file type",
        description: "Please select an image file for the thumbnail.",
        variant: "destructive",
      });
      return null;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast({
        title: "File too large",
        description: "Thumbnail must be less than 5MB.",
        variant: "destructive",
      });
      return null;
    }

    try {
      setIsUploading(true);
      setUploadProgress(0);

      // Get presigned URL from server
      setUploadProgress(10);

      setUploadProgress(30);

      // Upload file using Pinata SDK with presigned URL
      const upload = await pinata.upload.public.file(file);
      if (jwt) {
        handleMint(file, {
          name: file.name,
          size: file.size,
          type: file.type,
          url: upload.cid,
        }, jwt, origin);
      }

      if (upload.cid) {
        setUploadProgress(90);

        // Convert CID to gateway URL
        const ipfsLink = await pinata.gateways.public.convert(upload.cid);

        setUploadProgress(100);

        const result: UploadResult = {
          url: ipfsLink,
          hash: upload.cid,
          size: file.size,
        };

        toast({
          title: "Thumbnail uploaded successfully",
          description: "Your thumbnail has been uploaded to IPFS.",
        });

        return result;
      } else {
        throw new Error('Upload failed - no CID returned');
      }
    } catch (error) {
      console.error('Thumbnail upload error:', error);
      toast({
        title: "Upload failed",
        description: `Failed to upload thumbnail: ${error instanceof Error ? error.message : String(error)}`,
        variant: "destructive",
      });
      return null;
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
    }
  }, [toast]);

  return {
    uploadFile,
    isUploading,
    uploadProgress,
  };
};
