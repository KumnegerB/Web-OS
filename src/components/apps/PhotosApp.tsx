import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ImagePlus,
  Monitor,
  RotateCw,
  Trash2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useOS } from '../../context/OSContext';
import { vfs } from '../../services/vfs';

interface PhotosAppProps {
  initialFilePath?: string;
}

const IMAGE_EXTS = ['.png', '.jpg', '.jpeg', '.webp', '.gif'];

export const PhotosApp: React.FC<PhotosAppProps> = ({ initialFilePath }) => {
  const { nodes, settings, updateSettings } = useOS();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const images = useMemo(
    () =>
      nodes
        .filter(
          (n) =>
            n.type === 'file' &&
            IMAGE_EXTS.some((ext) => n.name.toLowerCase().endsWith(ext)),
        )
        .sort((a, b) => b.updatedAt - a.updatedAt),
    [nodes],
  );

  const [selectedPath, setSelectedPath] = useState<string | null>(
    initialFilePath ?? images[0]?.path ?? null,
  );
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);

  useEffect(() => {
    if (initialFilePath) {
      setSelectedPath(initialFilePath);
      setZoom(1);
      setRotation(0);
    }
  }, [initialFilePath]);

  useEffect(() => {
    if (!selectedPath && images.length > 0) {
      setSelectedPath(images[0].path);
    }
  }, [images, selectedPath]);

  const activeImage = useMemo(
    () => images.find((img) => img.path === selectedPath) ?? images[0],
    [images, selectedPath],
  );

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = String(reader.result ?? '');
      if (!dataUrl) return;
      const target = `/Pictures/${file.name}`;
      await vfs.writeFile(target, dataUrl);
      setSelectedPath(target);
      setZoom(1);
      setRotation(0);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleDelete = async (path: string) => {
    await vfs.deleteNode(path);
    if (selectedPath === path) setSelectedPath(null);
  };

  return (
    <div className="flex h-full w-full flex-col text-xs">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black/8 dark:border-white/10 bg-[#f3f3f3]/80 dark:bg-[#252525]/80 px-3 py-2">
        <div className="flex items-center gap-1.5">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleUpload}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-1.5 rounded-md bg-[#0067c0] px-2.5 py-1 font-medium text-white hover:bg-[#005a9e]"
          >
            <ImagePlus className="h-3.5 w-3.5" />
            <span>Import Image</span>
          </button>

          {settings.customWallpaper && (
            <button
              type="button"
              onClick={() => updateSettings({ customWallpaper: undefined })}
              className="rounded-md border border-black/10 dark:border-white/15 px-2.5 py-1 hover:bg-black/5 dark:hover:bg-white/10"
            >
              Reset Wallpaper
            </button>
          )}
        </div>

        {activeImage && (
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.4, z - 0.2))}
              title="Zoom out"
              className="rounded-md p-1.5 hover:bg-black/6 dark:hover:bg-white/10"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <span className="w-10 text-center text-[11px] tabular-nums">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(2.4, z + 0.2))}
              title="Zoom in"
              className="rounded-md p-1.5 hover:bg-black/6 dark:hover:bg-white/10"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setRotation((r) => (r + 90) % 360)}
              title="Rotate 90°"
              className="rounded-md p-1.5 hover:bg-black/6 dark:hover:bg-white/10"
            >
              <RotateCw className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() =>
                updateSettings({ customWallpaper: activeImage.content ?? '' })
              }
              className="flex items-center gap-1 rounded-md border border-black/10 dark:border-white/15 px-2.5 py-1 hover:bg-black/5 dark:hover:bg-white/10"
            >
              <Monitor className="h-3.5 w-3.5 text-[#0067c0] dark:text-[#60cdff]" />
              <span>Set as Wallpaper</span>
            </button>
            <button
              type="button"
              onClick={() => handleDelete(activeImage.path)}
              title="Delete image"
              className="rounded-md p-1.5 text-rose-500 hover:bg-rose-500/15"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Main Viewer */}
      <div className="flex-1 flex items-center justify-center overflow-hidden bg-black/5 dark:bg-[#141414] p-4">
        {activeImage && activeImage.content ? (
          <img
            src={activeImage.content}
            alt={activeImage.name}
            style={{
              transform: `scale(${zoom}) rotate(${rotation}deg)`,
            }}
            className="max-h-full max-w-full rounded-md object-contain shadow-lg transition-transform duration-150"
          />
        ) : (
          <div className="text-center text-slate-400 space-y-2">
            <p>No images in /Pictures yet.</p>
            <p className="text-[11px]">
              Draw something in Paint or click Import Image above.
            </p>
          </div>
        )}
      </div>

      {/* Bottom Thumbnail Strip */}
      {images.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto border-t border-black/8 dark:border-white/10 bg-[#f3f3f3]/80 dark:bg-[#1e1e1e] px-3 py-2">
          {images.map((img) => {
            const active = activeImage?.path === img.path;
            return (
              <button
                key={img.path}
                type="button"
                onClick={() => {
                  setSelectedPath(img.path);
                  setZoom(1);
                  setRotation(0);
                }}
                className={`h-12 w-16 shrink-0 overflow-hidden rounded-md border-2 transition-all ${
                  active
                    ? 'border-[#0067c0] dark:border-[#60cdff]'
                    : 'border-transparent opacity-70 hover:opacity-100'
                }`}
              >
                <img
                  src={img.content}
                  alt={img.name}
                  className="h-full w-full object-cover"
                />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
