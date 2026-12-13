import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Edit3,
  Download,
  FileCheck2,
  Copy,
  Check,
  RotateCcw,
  ExternalLink,
  Layers,
  AlertTriangle,
  Globe
} from 'lucide-react';
import TemplateRenderer from '../templates/TemplateRenderer';
import { TEMPLATES } from '../types/portfolio';
import { generateAtsResumePdf } from '../pdf/generateAtsPdf';
import { generatePortfolioPdf } from '../pdf/generatePortfolioPdf';
import { api } from '../services/api';
import { savePublishedInfo, loadPublishedInfo, clearSavedPortfolio } from '../services/storage';

const generateSlug = (name) => {
  const raw = (name || 'portfolio')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '');
  const randomHex = Math.random().toString(36).substring(2, 8);
  return `${raw || 'portfolio'}-${randomHex}`;
};

export default function PreviewPortfolioPage({ portfolioData, setPortfolioData }) {
  const navigate = useNavigate();
  const [selectedTemplate, setSelectedTemplate] = useState(
    portfolioData.templateId || 'modern-professional'
  );
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);

  // Initialize publishedInfo immediately so the shareable link is available without delay
  const [publishedInfo, setPublishedInfo] = useState(() => {
    const existing = loadPublishedInfo();
    const currentOrigin = typeof window !== 'undefined' ? window.location.origin : '';
    if (existing && existing.slug) {
      const fixedUrl = existing.url || `${currentOrigin}/portfolio/${existing.slug}`;
      return { ...existing, url: fixedUrl };
    }
    const slug = generateSlug(portfolioData.personal?.fullName);
    const ownerToken = 'token_' + Math.random().toString(36).substring(2) + Date.now().toString(36);
    const info = {
      slug,
      ownerToken,
      url: `${currentOrigin}/portfolio/${slug}`,
      updatedAt: new Date().toISOString(),
    };
    savePublishedInfo(info);
    return info;
  });

  const [isSavingOnline, setIsSavingOnline] = useState(false);
  const [onlineSyncError, setOnlineSyncError] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showConfirmReset, setShowConfirmReset] = useState(false);

  // AUTOMATIC PERSISTENCE: Save to database and ensure public link is in sync
  useEffect(() => {
    let isCancelled = false;

    const autoSyncToDatabase = async () => {
      if (!publishedInfo?.slug) return;
      setIsSavingOnline(true);
      setOnlineSyncError(false);

      try {
        const slug = publishedInfo.slug;
        const ownerToken = publishedInfo.ownerToken;
        const currentOrigin = typeof window !== 'undefined' ? window.location.origin : '';
        const publicUrl = `${currentOrigin}/portfolio/${slug}`;

        const res = await api.publishPortfolio({
          slug,
          title: `${portfolioData.personal?.fullName || 'Personal'} Portfolio`,
          data: portfolioData,
          templateId: selectedTemplate,
          ownerToken,
        });

        if (!isCancelled) {
          if (res?.syncedOnline === false) {
            setOnlineSyncError(true);
          }
          const updatedInfo = {
            slug,
            ownerToken,
            url: publicUrl,
            updatedAt: new Date().toISOString(),
          };
          setPublishedInfo(updatedInfo);
          savePublishedInfo(updatedInfo);
        }
      } catch (err) {
        console.error('Automatic background sync failed:', err);
        if (!isCancelled) {
          setOnlineSyncError(true);
        }
      } finally {
        if (!isCancelled) {
          setIsSavingOnline(false);
        }
      }
    };

    autoSyncToDatabase();

    return () => {
      isCancelled = true;
    };
  }, [portfolioData, selectedTemplate, publishedInfo.slug, publishedInfo.ownerToken]);

  // Sync template change to state and storage
  const handleTemplateChange = (tmplId) => {
    setSelectedTemplate(tmplId);
    setPortfolioData((prev) => ({ ...prev, templateId: tmplId }));
  };

  const handleDownloadAtsResume = () => {
    generateAtsResumePdf(portfolioData);
  };

  const handleDownloadPortfolioPdf = async () => {
    setIsGeneratingPdf(true);
    try {
      await generatePortfolioPdf('portfolio-website-view', portfolioData.personal?.fullName || 'portfolio');
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const handleCopyLink = async () => {
    const linkToCopy = publishedInfo?.url || `${window.location.origin}/portfolio/${publishedInfo?.slug}`;
    if (!linkToCopy) return;

    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(linkToCopy);
      } else {
        const textArea = document.createElement('textarea');
        textArea.value = linkToCopy;
        textArea.readOnly = true;
        textArea.style.position = 'fixed';
        textArea.style.left = '-9999px';
        document.body.appendChild(textArea);
        textArea.select();
        textArea.setSelectionRange(0, 999999);
        document.execCommand('copy');
        document.body.removeChild(textArea);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch (err) {
      console.error('Failed to copy link:', err);
    }
  };

  const handleStartNew = () => {
    clearSavedPortfolio();
    window.location.href = '/create';
  };

  const shareText = encodeURIComponent(
    `Check out ${portfolioData.personal?.fullName || 'my'} personal portfolio website: ${publishedInfo?.url || ''}`
  );

  return (
    <div className="min-h-screen bg-slate-100/70 pb-20">
      {/* Top Floating Control Toolbar */}
      <section className="bg-white border-b border-borderLight sm:sticky sm:top-16 z-30 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            {/* Template Selector buttons */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 lg:pb-0">
              <span className="text-xs font-bold text-navy-900 uppercase tracking-wider shrink-0 flex items-center gap-1.5">
                <Layers className="w-4 h-4 text-accent" />
                <span>Template:</span>
              </span>
              <div className="flex items-center gap-1.5">
                {TEMPLATES.map((tmpl) => (
                  <button
                    key={tmpl.id}
                    type="button"
                    onClick={() => handleTemplateChange(tmpl.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
                      selectedTemplate === tmpl.id
                        ? 'bg-navy-900 text-white shadow-xs'
                        : 'bg-slate-100 text-textSecondary hover:bg-slate-200 hover:text-navy-900'
                    }`}
                  >
                    {tmpl.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => navigate('/create')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-borderLight bg-white text-xs font-semibold text-navy-900 hover:bg-slate-50 transition-colors shadow-2xs"
              >
                <Edit3 className="w-3.5 h-3.5 text-accent" />
                <span>Edit Information</span>
              </button>

              {publishedInfo?.slug && (
                <a
                  href={`/portfolio/${publishedInfo.slug}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-borderLight bg-white text-xs font-semibold text-navy-900 hover:bg-slate-50 transition-colors shadow-2xs"
                >
                  <Globe className="w-3.5 h-3.5 text-accent" />
                  <span>Preview Website</span>
                  <ExternalLink className="w-3 h-3 text-slate-400" />
                </a>
              )}

              <button
                type="button"
                onClick={handleDownloadAtsResume}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800 transition-colors shadow-2xs"
                title="Download single-column text-based ATS resume PDF"
              >
                <FileCheck2 className="w-3.5 h-3.5" />
                <span>ATS Resume PDF</span>
              </button>

              <button
                type="button"
                onClick={() => setShowConfirmReset(true)}
                className="p-2 rounded-lg border border-borderLight text-textSecondary hover:text-rose-600 hover:bg-rose-50 transition-colors"
                title="Start New Portfolio"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Shareable Link Bar (AUTOMATICALLY GENERATED - NO PUBLISH BUTTON) */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-borderLight shadow-sm space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-xs font-bold text-navy-900 uppercase tracking-wider">
                Your Shareable Portfolio Website URL
              </span>
              {isSavingOnline && (
                <span className="text-[11px] text-textSecondary italic">
                  (syncing...)
                </span>
              )}
            </div>
            <span className="text-xs text-textSecondary">
              Anyone with this link can view your portfolio online without needing a login.
            </span>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <div className="flex-grow flex items-center px-3 sm:px-4 py-2.5 rounded-xl bg-slate-50 border border-borderLight text-xs font-mono text-navy-900 select-all truncate">
              {publishedInfo?.url || `${window.location.origin}/portfolio/${publishedInfo?.slug}`}
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleCopyLink}
                className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-borderLight bg-white text-xs font-semibold text-navy-900 hover:bg-slate-50 transition-colors shadow-2xs"
              >
                {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4 text-accent" />}
                <span>{copied ? 'Copied Link!' : 'Copy Link'}</span>
              </button>

              <a
                href={`https://api.whatsapp.com/send?text=${shareText}`}
                target="_blank"
                rel="noreferrer"
                className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 transition-colors shadow-2xs"
              >
                <span>WhatsApp</span>
              </a>

              <a
                href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(publishedInfo?.url || '')}`}
                target="_blank"
                rel="noreferrer"
                className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0A66C2] text-white text-xs font-semibold hover:bg-[#004182] transition-colors shadow-2xs"
              >
                <span>LinkedIn</span>
              </a>
            </div>
          </div>
          {onlineSyncError && (
            <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
              Note: Online database sync failed. Your portfolio is saved in this browser, but sharing this link on mobile or other devices requires the backend database to be connected.
            </p>
          )}
        </div>
      </div>

      {/* ACTUAL GENERATED PERSONAL PORTFOLIO WEBSITE PREVIEW */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        <div className="bg-white rounded-3xl border border-borderLight shadow-md overflow-hidden">
          <div id="portfolio-website-view" className="w-full">
            <TemplateRenderer
              data={portfolioData}
              templateId={selectedTemplate}
              onDownloadResume={handleDownloadAtsResume}
            />
          </div>
        </div>
      </main>

      {/* Confirm Reset / Start New Modal */}
      {showConfirmReset && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl border border-borderLight">
            <div className="flex items-center gap-3 text-amber-600">
              <AlertTriangle className="w-6 h-6" />
              <h3 className="text-base font-bold text-navy-900">Start New Portfolio?</h3>
            </div>
            <p className="text-sm text-textSecondary leading-relaxed">
              This will clear the current draft form inputs and start a fresh portfolio. This action cannot be undone.
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowConfirmReset(false)}
                className="px-4 py-2 rounded-lg border border-borderLight text-xs font-semibold text-textSecondary hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleStartNew}
                className="px-4 py-2 rounded-lg bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 shadow-sm"
              >
                Clear & Start New
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
