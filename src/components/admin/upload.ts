"use client";

export type UploadKind = "pdf" | "cover" | "author";

/** يطلب رابطاً موقّعاً ثم يرفع الملف مباشرة إلى R2 مع تتبّع نسبة التقدّم. */
export async function uploadToR2(file: File, kind: UploadKind, onProgress?: (pct: number) => void): Promise<string> {
  const res = await fetch("/api/admin/upload-url", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ kind, contentType: file.type, size: file.size }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "تعذّر الحصول على رابط الرفع");

  await new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", data.url);
    xhr.setRequestHeader("Content-Type", file.type);
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && onProgress) onProgress(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onload = () => (xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error(`فشل الرفع (${xhr.status})`)));
    xhr.onerror = () => reject(new Error("فشل الرفع: تحقق من إعدادات CORS في R2"));
    xhr.send(file);
  });
  return data.key as string;
}

/** محاولة تقدير عدد صفحات ملف PDF محلياً (اختياري، قد لا ينجح مع كل الملفات). */
export async function guessPdfPages(file: File): Promise<number | null> {
  try {
    if (file.size > 300 * 1024 * 1024) return null;
    const text = new TextDecoder("latin1").decode(await file.arrayBuffer());
    const counts = [...text.matchAll(/\/Type\s*\/Pages\b[^>]*?\/Count\s+(\d+)/g)].map((m) => Number(m[1]));
    const alt = [...text.matchAll(/\/Count\s+(\d+)[^>]*?\/Type\s*\/Pages\b/g)].map((m) => Number(m[1]));
    const max = Math.max(0, ...counts, ...alt);
    return max > 0 ? max : null;
  } catch {
    return null;
  }
}
