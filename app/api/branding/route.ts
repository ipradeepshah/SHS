export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import fs from "fs";
import path from "path";

const SESSION_COOKIE_NAME = "siyaram_admin_session";
const MAX_FILE_SIZE = 3 * 1024 * 1024; // 3MB

const TARGET_FILES: Record<string, string> = {
  logo: "logo.png",
  favicon: "favicon.png",
};

function isValidImageMagicBytes(buf: Buffer): boolean {
  if (buf.length < 12) return false;
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return true;
  }
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return true;
  }
  // WebP: RIFF....WEBP
  if (
    buf.toString("ascii", 0, 4) === "RIFF" &&
    buf.toString("ascii", 8, 12) === "WEBP"
  ) {
    return true;
  }
  // ICO: 00 00 01 00
  if (buf[0] === 0x00 && buf[1] === 0x00 && buf[2] === 0x01 && buf[3] === 0x00) {
    return true;
  }
  return false;
}

function getSafeTargetPath(type: string): { filename: string; filePath: string } | null {
  const filename = Object.prototype.hasOwnProperty.call(TARGET_FILES, type)
    ? TARGET_FILES[type]
    : null;
  if (!filename) return null;

  const publicDir = path.resolve(process.cwd(), "public");
  const filePath = path.resolve(publicDir, filename);
  if (!filePath.startsWith(publicDir + path.sep)) return null;

  return { filename, filePath };
}

function getFileMeta(type: string) {
  const target = getSafeTargetPath(type);
  if (!target) return null;
  if (!fs.existsSync(target.filePath)) {
    return {
      type,
      url: `/${target.filename}`,
      filename: `public/${target.filename}`,
      exists: false,
      size: 0,
      updatedAt: null,
    };
  }
  const stats = fs.statSync(target.filePath);
  return {
    type,
    url: `/${target.filename}`,
    filename: `public/${target.filename}`,
    exists: true,
    size: stats.size,
    updatedAt: stats.mtime.toISOString(),
  };
}

function isSameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return true;
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host");
  if (!host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export async function GET() {
  const cookieStore = await cookies();
  if (!cookieStore.has(SESSION_COOKIE_NAME)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  return NextResponse.json({
    logo: getFileMeta("logo"),
    favicon: getFileMeta("favicon"),
  });
}

export async function POST(req: Request) {
  const cookieStore = await cookies();
  if (!cookieStore.has(SESSION_COOKIE_NAME)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!isSameOrigin(req)) {
    return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  }

  try {
    const formData = await req.formData();
    const type = String(formData.get("type") || "").toLowerCase();
    const file = formData.get("file");

    const target = getSafeTargetPath(type);
    if (!target) {
      return NextResponse.json(
        { error: "Invalid asset type. Use 'logo' or 'favicon'." },
        { status: 400 }
      );
    }

    if (!(file instanceof File) || file.size === 0) {
      return NextResponse.json({ error: "No image file provided." }, { status: 400 });
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: "File size must be under 3MB." },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    if (!isValidImageMagicBytes(buffer)) {
      return NextResponse.json(
        { error: "Unsupported file format. Please upload a PNG, JPG, WebP, or ICO image." },
        { status: 400 }
      );
    }

    const publicDir = path.dirname(target.filePath);
    if (!fs.existsSync(publicDir)) {
      fs.mkdirSync(publicDir, { recursive: true });
    }

    fs.writeFileSync(target.filePath, buffer);
    const meta = getFileMeta(type);

    return NextResponse.json({
      success: true,
      ...meta,
    });
  } catch (error) {
    console.error("Branding upload error:", error);
    return NextResponse.json({ error: "Failed to save branding image." }, { status: 500 });
  }
}
