import { ExternalLink, CheckCircle, Copy } from 'lucide-react';
import { toast } from 'sonner';
import { getTransactionUrl, formatTransactionHash } from '@/utils/transaction';

interface TransactionToastProps {
  message: string;
  hash: string;
  chainId?: number;
}

export const TransactionToastContent = ({ message, hash, chainId }: TransactionToastProps) => {
  const transactionUrl = getTransactionUrl(hash, chainId);
  
  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(hash);
      toast.success('Transaction hash copied!', { duration: 2000 });
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };
  
  return (
    <div className="flex flex-col gap-3 min-w-0">
      {/* Header with success icon and message */}
      <div className="flex items-center gap-2">
        <div className="flex-shrink-0 w-5 h-5 bg-green-100 rounded-full flex items-center justify-center">
          <CheckCircle className="w-3 h-3 text-green-600" />
        </div>
        <span className="font-medium text-gray-900 truncate">{message}</span>
      </div>
      
      {/* Transaction details */}
      <div className="flex items-center justify-between gap-2 bg-gray-50 rounded-lg p-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-xs text-gray-500 flex-shrink-0">Transaction:</span>
          <code className="text-xs font-mono text-gray-700 bg-white px-2 py-1 rounded border truncate">
            {formatTransactionHash(hash)}
          </code>
        </div>
        
        {/* Action buttons */}
        <div className="flex items-center gap-1 flex-shrink-0">
          <button
            onClick={copyToClipboard}
            className="p-1 hover:bg-gray-200 rounded transition-colors"
            title="Copy transaction hash"
          >
            <Copy className="w-3 h-3 text-gray-500" />
          </button>
          
          <a
            href={transactionUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="p-1 hover:bg-gray-200 rounded transition-colors"
            title="View on block explorer"
          >
            <ExternalLink className="w-3 h-3 text-gray-500" />
          </a>
        </div>
      </div>
    </div>
  );
};

export const showTransactionToast = (message: string, hash: string, chainId?: number) => {
  toast.success(<TransactionToastContent message={message} hash={hash} chainId={chainId} />, {
    duration: 8000, // Show longer for transaction toasts
  });
};
