import {AlertCircle, Check, Copy, Download, FolderArchive} from 'lucide-react';
import JSZip from 'jszip';
import {useState} from 'react';
import {LARAVEL_BLADE_FILES, type LaravelFileItem} from '../data/laravelBladeTemplates';

interface BladeExportViewProps {
  authToken: string;
}

export function BladeExportView({authToken}: BladeExportViewProps) {
  const [selectedPath, setSelectedPath] = useState<string>(LARAVEL_BLADE_FILES[0].path);
  const [copiedPath, setCopiedPath] = useState<string | null>(null);
  const [downloadingProject, setDownloadingProject] = useState(false);
  const [downloadingBlade, setDownloadingBlade] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  const selectedFile: LaravelFileItem =
    LARAVEL_BLADE_FILES.find((f) => f.path === selectedPath) ?? LARAVEL_BLADE_FILES[0];

  const categories = Array.from(new Set(LARAVEL_BLADE_FILES.map((f) => f.category)));

  const triggerBlobDownload = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(selectedFile.content);
      setCopiedPath(selectedFile.path);
      setTimeout(() => setCopiedPath(null), 2000);
    } catch {
      // Clipboard fallback not required in secure context
    }
  };

  const handleDownloadFile = () => {
    const blob = new Blob([selectedFile.content], {type: 'text/plain;charset=utf-8'});
    triggerBlobDownload(blob, selectedFile.label.split('/').pop() || 'template.php');
  };

  const handleDownloadProjectZip = async () => {
    setDownloadError(null);
    setDownloadingProject(true);
    try {
      const res = await fetch('/api/export/project-zip', {
        headers: {
          Authorization: `Bearer ${authToken}`,
        },
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => null);
        setDownloadError(errData?.message || 'Unable to download full website ZIP.');
        return;
      }
      const blob = await res.blob();
      triggerBlobDownload(blob, 'order-return-full-website.zip');
    } catch {
      setDownloadError('Network error while generating the website ZIP archive.');
    } finally {
      setDownloadingProject(false);
    }
  };

  const handleDownloadBladeZip = async () => {
    setDownloadError(null);
    setDownloadingBlade(true);
    try {
      const zip = new JSZip();
      for (const file of LARAVEL_BLADE_FILES) {
        const normalizedPath = file.path.replace(/^\/+/, '');
        zip.file(normalizedPath, file.content);
      }
      const blob = await zip.generateAsync({
        type: 'blob',
        compression: 'DEFLATE',
        compressionOptions: {level: 6},
      });
      triggerBlobDownload(blob, 'order-return-laravel-blade.zip');
    } catch {
      setDownloadError('Unable to generate the Laravel Blade ZIP archive.');
    } finally {
      setDownloadingBlade(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-lg p-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="max-w-2xl">
            <h1 className="font-display text-xl font-semibold text-slate-900">
              Export Website &amp; Laravel Blade Source
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Download the complete runnable website as a <span className="font-mono text-xs text-slate-700">.zip</span> archive, or export all Laravel Blade templates (<span className="font-mono text-xs text-slate-700">@csrf</span>, <span className="font-mono text-xs text-slate-700">@method(&apos;PUT&apos;)</span>, <span className="font-mono text-xs text-slate-700">@error</span>, <span className="font-mono text-xs text-slate-700">@forelse</span>) together. Secrets and password hashes are excluded from exports.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleDownloadBladeZip}
              disabled={downloadingBlade}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap"
            >
              <FolderArchive className="w-4 h-4" aria-hidden="true" />
              <span>{downloadingBlade ? 'Zipping Blade...' : 'Laravel Blade (.zip)'}</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadProjectZip}
              disabled={downloadingProject}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>{downloadingProject ? 'Preparing ZIP...' : 'Full Website (.zip)'}</span>
            </button>
          </div>
        </div>

        {downloadError && (
          <div
            role="alert"
            className="mt-4 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800"
          >
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{downloadError}</span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-lg p-4 space-y-5">
          {categories.map((category) => (
            <div key={category}>
              <div className="px-2 pb-1.5 text-xs font-semibold text-slate-500">
                {category}
              </div>
              <div className="space-y-0.5">
                {LARAVEL_BLADE_FILES.filter((f) => f.category === category).map((file) => {
                  const active = file.path === selectedFile.path;
                  return (
                    <button
                      key={file.path}
                      type="button"
                      onClick={() => setSelectedPath(file.path)}
                      className={`w-full text-left px-3 py-2 text-xs font-mono rounded-md transition-colors truncate ${
                        active
                          ? 'bg-blue-50 text-blue-800 font-semibold'
                          : 'text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {file.label}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3">
            <span className="font-mono text-xs font-medium text-slate-700 truncate">
              {selectedFile.path}
            </span>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap"
              >
                {copiedPath === selectedFile.path ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Copy Code</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleDownloadFile}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Download</span>
              </button>
            </div>
          </div>

          <pre className="p-5 text-xs font-mono leading-relaxed text-slate-800 overflow-x-auto max-h-[600px] bg-white">
            <code>{selectedFile.content}</code>
          </pre>
        </div>
      </div>
    </div>
  );
}
