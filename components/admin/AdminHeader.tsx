"use client";
import Link from "next/link";
import { Package, ArrowLeft, Image as ImageIcon } from "lucide-react";
import { STORE_NAME } from "@/lib/constants";

interface AdminHeaderProps {
  onLogout: () => void;
  onOpenBranding: () => void;
}

export default function AdminHeader({ onLogout, onOpenBranding }: AdminHeaderProps) {
  return (
    <header style={{ background: "#0f2557", minHeight: "60px", padding: "10px 20px", display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "10px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
        <div style={{ width: "34px", height: "34px", borderRadius: "9px", background: "#ea6c00", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Package size={19} color="#fff" />
        </div>
        <div>
          <span style={{ color: "#fff", fontWeight: 700, fontSize: "15px" }}>Admin Portal</span>
          <span style={{ color: "#93c5fd", fontSize: "12px", marginLeft: "8px" }}>{STORE_NAME}</span>
        </div>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
        <button
          type="button"
          onClick={onOpenBranding}
          style={{ color: "#fff", background: "rgba(234,108,0,0.22)", border: "1px solid rgba(234,108,0,0.7)", padding: "5px 12px", borderRadius: "7px", cursor: "pointer", fontSize: "13px", fontWeight: 600, display: "flex", alignItems: "center", gap: "6px" }}
        >
          <ImageIcon size={14} /> Logo &amp; Favicon
        </button>
        <Link href="/" style={{ color: "#bfdbfe", fontSize: "13px", textDecoration: "none", display: "flex", alignItems: "center", gap: "5px" }}>
          <ArrowLeft size={14} /> View Store
        </Link>
        <button
          onClick={onLogout}
          style={{ color: "#bfdbfe", background: "none", border: "1px solid rgba(255,255,255,0.25)", padding: "5px 14px", borderRadius: "7px", cursor: "pointer", fontSize: "13px" }}
        >
          Logout
        </button>
      </div>
    </header>
  );
}
