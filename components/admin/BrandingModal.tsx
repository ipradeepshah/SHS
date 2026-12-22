"use client";
import { useState, useEffect, useRef } from "react";
import { Upload, Image as ImageIcon, Globe, CheckCircle2, AlertCircle, GitBranch } from "lucide-react";
import { STORE_NAME } from "@/lib/constants";

interface AssetMeta {
  type: "logo" | "favicon";
  url: string;
  filename: string;
  exists: boolean;
  size: number;
  updatedAt: string | null;
}

interface BrandingModalProps {
  isOpen: boolean;
  onClose: () => void;
  onUpdated: (message: string) => void;
}

function formatBytes(bytes: number): string {
  if (!bytes) return "0 KB";
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export default function BrandingModal({ isOpen, onClose, onUpdated }: BrandingModalProps) {
  const [logoMeta, setLogoMeta] = useState<AssetMeta | null>(null);
  const [faviconMeta, setFaviconMeta] = useState<AssetMeta | null>(null);
  const [version, setVersion] = useState<number>(0);
  const [uploading, setUploading] = useState<"logo" | "favicon" | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const logoInputRef = useRef<HTMLInputElement>(null);
  const faviconInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    fetch("/api/branding", { credentials: "include" })
      .then((res) => {
        if (!active) return null;
        if (res.status === 401) {
          setError("Your admin session is missing or expired. Please click Logout, log in again, and retry.");
          return null;
        }
        return res.ok ? res.json() : null;
      })
      .then((data) => {
        if (!active || !data) return;
        setError("");
        setSuccess("");
        if (data?.logo) setLogoMeta(data.logo);
        if (data?.favicon) setFaviconMeta(data.favicon);
        setVersion(Date.now());
      })
      .catch(() => {
        if (!active) return;
        setError("Could not load current logo and favicon details.");
      });
    return () => {
      active = false;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  async function handleUpload(type: "logo" | "favicon", file: File | undefined) {
    if (!file) return;
    setError("");
    setSuccess("");

    if (file.size > 3 * 1024 * 1024) {
      setError(`${type === "logo" ? "Logo" : "Favicon"} must be under 3MB.`);
      return;
    }

    const formData = new FormData();
    formData.append("type", type);
    formData.append("file", file);

    setUploading(type);
    try {
      const res = await fetch("/api/branding", {
        method: "POST",
        credentials: "include",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        if (res.status === 401) {
          setError("Your admin session is missing or expired. Please click Logout, log in again, and retry.");
        } else {
          setError(data?.error || "Upload failed. Please try again.");
        }
        return;
      }

      const meta: AssetMeta = {
        type,
        url: data.url,
        filename: data.filename,
        exists: data.exists,
        size: data.size,
        updatedAt: data.updatedAt,
      };
      if (type === "logo") setLogoMeta(meta);
      if (type === "favicon") setFaviconMeta(meta);

      const newVersion = Date.now();
      setVersion(newVersion);

      const label = type === "logo" ? "Website logo" : "Favicon";
      const msg = `${label} saved to ${meta.filename}!`;
      setSuccess(msg);
      onUpdated(msg);
    } catch {
      setError("Network error while uploading image. Please try again.");
    } finally {
      setUploading(null);
      if (type === "logo" && logoInputRef.current) logoInputRef.current.value = "";
      if (type === "favicon" && faviconInputRef.current) faviconInputRef.current.value = "";
    }
  }

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.6)",
        zIndex: 50,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "16px",
      }}
      onClick={onClose}
    >
      <div
        style={{
          background: "#fff",
          width: "100%",
          maxWidth: "740px",
          borderRadius: "20px",
          maxHeight: "92vh",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
          boxShadow: "0 20px 60px rgba(0,0,0,0.25)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          style={{
            background: "#0f2557",
            padding: "18px 24px",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexShrink: 0,
          }}
        >
          <div>
            <h2 style={{ color: "#fff", fontWeight: 700, fontSize: "17px", margin: 0 }}>
              Logo &amp; Favicon Settings
            </h2>
            <p style={{ color: "#93c5fd", fontSize: "12px", margin: "2px 0 0" }}>
              Replace branding images saved locally for {STORE_NAME}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close branding settings"
            style={{
              color: "rgba(255,255,255,0.75)",
              background: "none",
              border: "none",
              cursor: "pointer",
              fontSize: "26px",
              lineHeight: 1,
            }}
          >
            ×
          </button>
        </div>

        {/* Body */}
        <div style={{ overflow: "auto", padding: "24px" }}>
          {error && (
            <div
              style={{
                background: "#fef2f2",
                border: "1px solid #fecaca",
                borderRadius: "10px",
                padding: "10px 14px",
                fontSize: "13px",
                color: "#dc2626",
                marginBottom: "18px",
                display: "flex",
                alignItems: "center",
                gap: "8px",
              }}
            >
              <AlertCircle size={16} />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div
              style={{
                background: "#f0fdf4",
                border: "1px solid #bbf7d0",
                borderRadius: "10px",
                padding: "10px 14px",
                fontSize: "13px",
                color: "#15803d",
                marginBottom: "18px",
                display: "flex",
                alignItems: "center",
                gap: "8px",
              }}
            >
              <CheckCircle2 size={16} />
              <span>{success} Refresh the storefront tab if your browser shows the cached image.</span>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Website Logo Card */}
            <div
              style={{
                border: "1px solid #e5e7eb",
                borderRadius: "14px",
                padding: "18px",
                background: "#fafafa",
                display: "flex",
                flexDirection: "column",
                gap: "12px",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <ImageIcon size={18} color="#ea6c00" />
                <div>
                  <h3 style={{ margin: 0, fontSize: "15px", fontWeight: 700, color: "#0f2557" }}>
                    Website Logo
                  </h3>
                  <p style={{ margin: 0, fontSize: "11px", color: "#64748b" }}>
                    Saves to <code>public/logo.png</code>
                  </p>
                </div>
              </div>

              {/* Preview (light + dark bar) */}
              <div
                style={{
                  borderRadius: "10px",
                  overflow: "hidden",
                  border: "1px solid #e2e8f0",
                  background: "#fff",
                }}
              >
                <div
                  style={{
                    height: "96px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    padding: "12px",
                    background: "#ffffff",
                  }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={`/logo.png?v=${version}`}
                    alt={`${STORE_NAME} logo preview`}
                    style={{ maxHeight: "72px", maxWidth: "100%", objectFit: "contain" }}
                  />
                </div>
                <div
                  style={{
                    background: "#002D5A",
                    padding: "8px 12px",
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                  }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={`/logo.png?v=${version}`}
                    alt="Footer preview"
                    style={{ height: "24px", width: "auto", objectFit: "contain" }}
                  />
                  <span style={{ color: "#FF6B00", fontWeight: 700, fontSize: "12px" }}>
                    {STORE_NAME}
                  </span>
                </div>
              </div>

              <div style={{ fontSize: "12px", color: "#64748b", lineHeight: 1.5 }}>
                Used in the navbar, footer, and Google search schema.
                <br />
                {logoMeta?.exists && (
                  <span>
                    Current: <strong>{formatBytes(logoMeta.size)}</strong>
                  </span>
                )}
              </div>

              <input
                ref={logoInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) => handleUpload("logo", e.target.files?.[0])}
                style={{ display: "none" }}
              />
              <button
                type="button"
                disabled={uploading !== null}
                onClick={() => logoInputRef.current?.click()}
                style={{
                  marginTop: "auto",
                  width: "100%",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "8px",
                  background: uploading === "logo" ? "#94a3b8" : "#ea6c00",
                  color: "#fff",
                  border: "none",
                  padding: "11px 16px",
                  borderRadius: "10px",
                  fontWeight: 700,
                  fontSize: "13px",
                  cursor: uploading !== null ? "not-allowed" : "pointer",
                }}
              >
                <Upload size={15} />
                {uploading === "logo" ? "Uploading Logo…" : "Upload New Logo"}
              </button>
              <p style={{ margin: 0, fontSize: "11px", color: "#94a3b8", textAlign: "center" }}>
                PNG (transparent recommended), JPG, WebP — max 3MB
              </p>
            </div>

            {/* Favicon Card */}
            <div
              style={{
                border: "1px solid #e5e7eb",
                borderRadius: "14px",
                padding: "18px",
                background: "#fafafa",
                display: "flex",
                flexDirection: "column",
                gap: "12px",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <Globe size={18} color="#0f2557" />
                <div>
                  <h3 style={{ margin: 0, fontSize: "15px", fontWeight: 700, color: "#0f2557" }}>
                    Favicon (Tab Icon)
                  </h3>
                  <p style={{ margin: 0, fontSize: "11px", color: "#64748b" }}>
                    Saves to <code>public/favicon.png</code>
                  </p>
                </div>
              </div>

              {/* Preview (large + browser tab mockup) */}
              <div
                style={{
                  borderRadius: "10px",
                  overflow: "hidden",
                  border: "1px solid #e2e8f0",
                  background: "#fff",
                }}
              >
                <div
                  style={{
                    height: "96px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    padding: "12px",
                    background: "#ffffff",
                  }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={`/favicon.png?v=${version}`}
                    alt="Favicon preview"
                    style={{
                      width: "56px",
                      height: "56px",
                      objectFit: "contain",
                      borderRadius: "10px",
                      border: "1px solid #e2e8f0",
                      padding: "4px",
                    }}
                  />
                </div>
                <div
                  style={{
                    background: "#e2e8f0",
                    padding: "7px 10px 0",
                    display: "flex",
                    alignItems: "flex-end",
                  }}
                >
                  <div
                    style={{
                      background: "#fff",
                      borderRadius: "7px 7px 0 0",
                      padding: "5px 10px",
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                      fontSize: "11px",
                      color: "#1e293b",
                      fontWeight: 600,
                      maxWidth: "100%",
                    }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={`/favicon.png?v=${version}`}
                      alt="Tab icon preview"
                      style={{ width: "14px", height: "14px", objectFit: "contain" }}
                    />
                    <span className="truncate">{STORE_NAME}</span>
                  </div>
                </div>
              </div>

              <div style={{ fontSize: "12px", color: "#64748b", lineHeight: 1.5 }}>
                Used in browser tabs, bookmarks, and mobile shortcuts.
                <br />
                {faviconMeta?.exists && (
                  <span>
                    Current: <strong>{formatBytes(faviconMeta.size)}</strong>
                  </span>
                )}
              </div>

              <input
                ref={faviconInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/x-icon"
                onChange={(e) => handleUpload("favicon", e.target.files?.[0])}
                style={{ display: "none" }}
              />
              <button
                type="button"
                disabled={uploading !== null}
                onClick={() => faviconInputRef.current?.click()}
                style={{
                  marginTop: "auto",
                  width: "100%",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "8px",
                  background: uploading === "favicon" ? "#94a3b8" : "#0f2557",
                  color: "#fff",
                  border: "none",
                  padding: "11px 16px",
                  borderRadius: "10px",
                  fontWeight: 700,
                  fontSize: "13px",
                  cursor: uploading !== null ? "not-allowed" : "pointer",
                }}
              >
                <Upload size={15} />
                {uploading === "favicon" ? "Uploading Favicon…" : "Upload New Favicon"}
              </button>
              <p style={{ margin: 0, fontSize: "11px", color: "#94a3b8", textAlign: "center" }}>
                Square PNG (512×512 recommended), JPG, WebP, ICO — max 3MB
              </p>
            </div>
          </div>

          {/* GitHub sync tip */}
          <div
            style={{
              marginTop: "18px",
              background: "#eff6ff",
              border: "1px solid #bfdbfe",
              borderRadius: "10px",
              padding: "12px 14px",
              display: "flex",
              alignItems: "flex-start",
              gap: "10px",
              fontSize: "12px",
              color: "#1e40af",
              lineHeight: 1.5,
            }}
          >
            <GitBranch size={16} style={{ flexShrink: 0, marginTop: "2px" }} />
            <span>
              <strong>Local &amp; GitHub Sync:</strong> Uploading here directly replaces{" "}
              <code>public/logo.png</code> and <code>public/favicon.png</code> on your local drive.
              When you commit and push to GitHub, your new logo and favicon automatically go live.
            </span>
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end", marginTop: "18px" }}>
            <button
              type="button"
              onClick={onClose}
              style={{
                padding: "10px 22px",
                borderRadius: "10px",
                border: "1px solid #d1d5db",
                background: "#fff",
                fontWeight: 600,
                fontSize: "14px",
                cursor: "pointer",
                color: "#374151",
              }}
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
