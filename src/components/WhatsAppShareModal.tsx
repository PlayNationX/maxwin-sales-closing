import React, { useState } from 'react';
import { DailyClosing, Branch, AppSettings } from '../types';
import { WhatsAppService } from '../services/whatsappService';
import { MessageSquare, Phone, Copy, Check, X, Send, Mail } from 'lucide-react';
import { GlassSurface } from './cupertino/GlassSurface';

interface WhatsAppShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  closing: DailyClosing;
  branch: Branch;
  settings: AppSettings;
}

export const WhatsAppShareModal: React.FC<WhatsAppShareModalProps> = ({
  isOpen,
  onClose,
  closing,
  branch,
  settings
}) => {
  const [phone, setPhone] = useState('');
  const [copied, setCopied] = useState(false);
  const [isSending, setIsSending] = useState(false);

  if (!isOpen) return null;

  const closingText = WhatsAppService.generateClosingText(closing, branch, settings);

  const handleCopyText = async () => {
    try {
      await navigator.clipboard.writeText(closingText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Fallback
    }
  };

  const handleDirectShare = () => {
    setIsSending(true);
    setTimeout(() => {
      WhatsAppService.shareOnWhatsApp(closing, branch, settings);
      setIsSending(false);
    }, 450);
  };

  const handleSendToPhone = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSending(true);
    setTimeout(() => {
      WhatsAppService.shareOnWhatsApp(closing, branch, settings, phone);
      setIsSending(false);
    }, 450);
  };

  const handleEmailShare = () => {
    WhatsAppService.shareViaEmail(closing, branch, settings);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-md p-4 animate-backdrop-blur">
      <div className="w-full max-w-lg bg-white dark:bg-[#1c1c1e] rounded-cupertino-modal shadow-cupertino-lg border border-black/[0.08] dark:border-white/[0.1] overflow-hidden flex flex-col max-h-[90vh] animate-spring-modal">
        {/* Header */}
        <div className="p-5 border-b border-black/[0.04] dark:border-white/[0.06] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <MessageSquare size={20} />
            </div>
            <div>
              <h2 className="text-base font-bold text-apple-gray-900 dark:text-apple-gray-100">
                Share Sales Closing Statement
              </h2>
              <p className="text-xs text-apple-gray-500 mt-0.5">
                {branch.name} • {closing.date}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-black/[0.05] dark:hover:bg-white/[0.08] text-apple-gray-400 hover:text-apple-gray-600 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 space-y-4 overflow-y-auto">
          {/* Quick Share Buttons */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              onClick={handleDirectShare}
              disabled={isSending}
              className="h-11 px-4 rounded-cupertino-btn bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-cupertino-sm transition-all active:scale-[0.98] btn-tactile overflow-hidden"
            >
              <Send size={15} className={isSending ? 'animate-airplane-swoop' : ''} />
              <span>{isSending ? 'Sending...' : 'Share on WhatsApp'}</span>
            </button>

            <button
              onClick={handleCopyText}
              className="h-11 px-4 rounded-cupertino-btn bg-black/[0.05] dark:bg-white/[0.08] hover:bg-black/[0.08] dark:hover:bg-white/[0.14] text-apple-gray-800 dark:text-apple-gray-200 font-bold text-xs flex items-center justify-center gap-2 transition-all active:scale-[0.98] border border-black/[0.04] dark:border-white/[0.06] btn-tactile"
            >
              {copied ? <Check size={15} className="text-emerald-600" /> : <Copy size={15} />}
              <span>{copied ? 'Copied to Clipboard!' : 'Copy Statement Text'}</span>
            </button>
          </div>

          {/* Send to Specific Number Form */}
          <form onSubmit={handleSendToPhone} className="p-3.5 rounded-2xl bg-apple-gray-50 dark:bg-apple-gray-900/60 border border-black/[0.04] dark:border-white/[0.06] space-y-2">
            <label className="text-[11px] font-bold text-apple-gray-500 uppercase tracking-wider block">
              Send Directly to UAE Number (Optional)
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Phone size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-apple-gray-400" />
                <input
                  type="tel"
                  value={phone}
                  onChange={e => setPhone(e.target.value)}
                  placeholder="e.g. 0501234567 or +971501234567"
                  className="w-full h-10 pl-9 pr-3 text-xs rounded-cupertino-input border border-black/[0.08] dark:border-white/[0.1] bg-white dark:bg-[#161618] text-apple-gray-900 dark:text-apple-gray-100 font-mono font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <button
                type="submit"
                disabled={isSending}
                className="h-10 px-4 rounded-cupertino-btn bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1.5 transition-all btn-tactile overflow-hidden"
              >
                <Send size={13} className={isSending ? 'animate-airplane-swoop' : ''} />
                <span>Send</span>
              </button>
            </div>
          </form>

          {/* Message Preview */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-apple-gray-500 uppercase tracking-wider">
                WhatsApp Message Preview
              </span>
              <button
                type="button"
                onClick={handleEmailShare}
                className="text-[11px] font-bold text-apple-blue hover:underline flex items-center gap-1"
              >
                <Mail size={12} />
                <span>Send via Email instead</span>
              </button>
            </div>
            <pre className="p-3.5 rounded-2xl bg-apple-gray-100 dark:bg-black/40 border border-black/[0.04] dark:border-white/[0.06] text-[11px] font-mono leading-relaxed text-apple-gray-800 dark:text-apple-gray-200 overflow-x-auto whitespace-pre-wrap max-h-56">
              {closingText}
            </pre>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-black/[0.04] dark:border-white/[0.06] flex justify-end">
          <button
            onClick={onClose}
            className="h-9 px-4 rounded-cupertino-btn bg-black/[0.05] dark:bg-white/[0.08] hover:bg-black/[0.08] text-xs font-bold text-apple-gray-700 dark:text-apple-300"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
