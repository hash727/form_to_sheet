"use client";

import React, { useState, useRef } from "react";
import { QRCodeCanvas } from "qrcode.react";

interface QrCodeModalProps {
  formName: string;
  publicUrl: string;
}

export default function QrCodeModal({ formName, publicUrl }: QrCodeModalProps) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const qrWrapperRef = useRef<HTMLDivElement>(null);

  function handleCopy() {
    navigator.clipboard.writeText(publicUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function handleDownloadPng() {
    const sourceCanvas = qrWrapperRef.current?.querySelector("canvas");
    if (!sourceCanvas) return;

    // Create a clean padded printable card canvas with title + QR code
    const exportCanvas = document.createElement("canvas");
    const size = 400;
    const padding = 40;
    const headerHeight = 60;
    const footerHeight = 40;

    exportCanvas.width = size + padding * 2;
    exportCanvas.height = size + padding * 2 + headerHeight + footerHeight;

    const ctx = exportCanvas.getContext("2d");
    if (!ctx) return;

    // White background
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, exportCanvas.width, exportCanvas.height);

    // Form Title
    ctx.fillStyle = "#0f172a";
    ctx.font = "bold 22px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(formName.slice(0, 32), exportCanvas.width / 2, padding + 32);

    // QR Code
    ctx.drawImage(sourceCanvas, padding, padding + headerHeight, size, size);

    // Footer instruction
    ctx.fillStyle = "#64748b";
    ctx.font = "14px sans-serif";
    ctx.fillText("Scan to open form", exportCanvas.width / 2, exportCanvas.height - padding + 10);

    const pngUrl = exportCanvas.toDataURL("image/png");
    const link = document.createElement("a");
    const slug = formName.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "form";
    link.href = pngUrl;
    link.download = `${slug}-qr.png`;
    link.click();
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="text-xs px-2.5 py-1 rounded border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 font-semibold"
      >
        QR Code
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4"
          onClick={() => setOpen(false)}
        >
          <div
            className="bg-white border border-slate-200 rounded-xl max-w-sm w-full p-6 shadow-xl text-center space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between text-left">
              <div>
                <h3 className="text-base font-bold text-slate-900">{formName}</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Scan with any phone camera to open the live form.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close QR modal"
                className="text-slate-400 hover:text-slate-700 text-sm font-bold px-1.5"
              >
                &#10005;
              </button>
            </div>

            <div
              ref={qrWrapperRef}
              className="inline-flex items-center justify-center p-4 bg-white border border-slate-200 rounded-xl shadow-inner mx-auto"
            >
              <QRCodeCanvas
                value={publicUrl}
                size={220}
                bgColor="#ffffff"
                fgColor="#0f172a"
                level="M"
              />
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-md px-3 py-2 text-[11px] font-mono text-slate-600 break-all">
              {publicUrl}
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={handleCopy}
                className="text-xs font-semibold py-2.5 px-3 rounded-md border border-slate-300 bg-white text-slate-800 hover:bg-slate-50"
              >
                {copied ? "Copied Link!" : "Copy Link"}
              </button>
              <button
                type="button"
                onClick={handleDownloadPng}
                className="text-xs font-semibold py-2.5 px-3 rounded-md bg-slate-900 text-white hover:bg-slate-800"
              >
                Download QR PNG
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
