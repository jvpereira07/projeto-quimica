'use client';

import React, { useState, useEffect } from 'react';

interface FileRendererProps {
  fileId: string;
  filename: string;
  contentType?: string;
  baseUrl?: string;
  autoPreview?: boolean;
}

export function getFileType(filename: string, contentType?: string): 'image' | 'video' | 'audio' | 'pdf' | 'doc' {
  if (contentType) {
    const type = contentType.toLowerCase();
    if (type.startsWith('image/')) return 'image';
    if (type.startsWith('video/')) return 'video';
    if (type.startsWith('audio/')) return 'audio';
    if (type === 'application/pdf') return 'pdf';
  }

  const ext = filename.split('.').pop()?.toLowerCase();
  if (!ext) return 'doc';

  if (['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'bmp'].includes(ext)) return 'image';
  if (['mp4', 'webm', 'ogg', 'mov', 'mkv'].includes(ext)) return 'video';
  if (['mp3', 'wav', 'ogg', 'm4a', 'aac'].includes(ext)) return 'audio';
  if (ext === 'pdf') return 'pdf';

  return 'doc';
}

export function FileRenderer({ fileId, filename, contentType, baseUrl, autoPreview = false }: FileRendererProps) {
  const [showPdfPreview, setShowPdfPreview] = useState(autoPreview);
  const apiBase = baseUrl || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080';
  const fileUrl = `${apiBase}/files/${fileId}`;
  
  // Local metadata fallback cache
  const [meta, setMeta] = useState<{ filename: string; contentType?: string } | null>(null);

  useEffect(() => {
    // If we already have the real filename (not starting with default "Anexo-") and contentType, no need to fetch
    if (contentType && !filename.startsWith('Anexo-')) return;
    
    let isMounted = true;
    const fetchMeta = async () => {
      try {
        const response = await fetch(`${apiBase}/files/${fileId}/metadata`);
        if (response.ok && isMounted) {
          const data = await response.json();
          setMeta({ filename: data.filename, contentType: data.contentType });
        }
      } catch (err) {
        console.error('Error fetching file metadata:', err);
      }
    };
    
    void fetchMeta();
    return () => {
      isMounted = false;
    };
  }, [fileId, contentType, filename, apiBase]);

  const currentFilename = meta ? meta.filename : filename;
  const currentContentType = meta ? meta.contentType : contentType;
  const fileType = getFileType(currentFilename, currentContentType);

  if (fileType === 'image') {
    return (
      <div className="relative group overflow-hidden rounded-2xl border border-slate-200/80 shadow-sm bg-slate-50/50 transition-all duration-300 hover:shadow-md max-w-md w-full">
        <div className="overflow-hidden bg-slate-100 flex items-center justify-center min-h-[140px]">
          <img
            src={fileUrl}
            alt={currentFilename}
            className="w-full h-auto object-cover max-h-[300px] transition-transform duration-500 group-hover:scale-[1.02] cursor-pointer"
            onClick={() => window.open(fileUrl, '_blank')}
          />
        </div>
        <div className="p-3 bg-white border-t border-slate-100 flex items-center justify-between gap-3 text-xs">
          <span className="font-semibold text-slate-700 truncate" title={currentFilename}>
            {currentFilename}
          </span>
          <a
            href={fileUrl}
            download={currentFilename}
            className="text-blue-600 hover:text-blue-800 font-bold shrink-0 hover:underline transition"
          >
            Baixar
          </a>
        </div>
      </div>
    );
  }

  if (fileType === 'video') {
    return (
      <div className="rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden bg-slate-950 max-w-lg w-full">
        <video
          src={fileUrl}
          controls
          className="w-full h-auto max-h-[320px] outline-none"
        />
        <div className="p-3 bg-white border-t border-slate-100 flex items-center justify-between gap-3 text-xs">
          <span className="font-semibold text-slate-700 truncate" title={currentFilename}>
            {currentFilename}
          </span>
          <a
            href={fileUrl}
            download={currentFilename}
            className="text-blue-600 hover:text-blue-800 font-bold shrink-0 hover:underline transition"
          >
            Baixar
          </a>
        </div>
      </div>
    );
  }

  if (fileType === 'audio') {
    return (
      <div className="rounded-2xl border border-slate-200/80 shadow-sm p-4 bg-slate-50/60 max-w-sm w-full space-y-2.5">
        <div className="flex items-center gap-2 text-slate-700 min-w-0">
          <span className="text-base shrink-0">🎵</span>
          <span className="text-xs font-semibold truncate text-slate-600" title={currentFilename}>
            {currentFilename}
          </span>
        </div>
        <audio
          src={fileUrl}
          controls
          className="w-full outline-none h-10"
        />
      </div>
    );
  }

  if (fileType === 'pdf') {
    return (
      <div className="rounded-2xl border border-slate-200/80 shadow-sm bg-white overflow-hidden max-w-xl w-full transition-all duration-300">
        <div className="p-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <span className="text-2xl shrink-0">📕</span>
            <div className="min-w-0">
              <h4 className="text-xs font-bold text-slate-800 truncate" title={currentFilename}>
                {currentFilename}
              </h4>
              <p className="text-[9px] text-slate-400 font-semibold uppercase tracking-wider mt-0.5">
                Documento PDF
              </p>
            </div>
          </div>
          <div className="flex gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setShowPdfPreview(!showPdfPreview)}
              className="px-2.5 py-1.5 border border-slate-200 hover:bg-slate-50 rounded-xl transition text-[10px] font-bold text-slate-600"
            >
              {showPdfPreview ? 'Ocultar' : 'Visualizar'}
            </button>
            <a
              href={fileUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-2.5 py-1.5 border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-xl transition text-[10px] font-bold"
            >
              Abrir
            </a>
            <a
              href={fileUrl}
              download={currentFilename}
              className="px-2.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl transition text-[10px] font-bold"
            >
              Baixar
            </a>
          </div>
        </div>
        {showPdfPreview && (
          <div className="border-t border-slate-100 w-full h-[450px] bg-slate-100">
            <iframe
              src={fileUrl}
              className="w-full h-full border-0"
              title={currentFilename}
            />
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-slate-200/80 shadow-sm bg-white p-3.5 flex items-center justify-between gap-4 max-w-sm w-full">
      <div className="flex items-center gap-3 min-w-0">
        <span className="text-2xl shrink-0">📁</span>
        <div className="min-w-0">
          <h4 className="text-xs font-bold text-slate-800 truncate" title={currentFilename}>
            {currentFilename}
          </h4>
          <p className="text-[9px] text-slate-400 font-semibold uppercase tracking-wider mt-0.5">
            Anexo / Documento
          </p>
        </div>
      </div>
      <a
        href={fileUrl}
        download={currentFilename}
        className="px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl transition text-[10px] font-bold shrink-0"
      >
        Baixar
      </a>
    </div>
  );
}
