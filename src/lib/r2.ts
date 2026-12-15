import "server-only";
import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

/**
 * Cloudflare R2 (متوافق مع S3). كل المفاتيح السرية تبقى على الخادم فقط.
 */
const accountId = process.env.R2_ACCOUNT_ID || "";
const accessKeyId = process.env.R2_ACCESS_KEY_ID || "";
const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY || "";
export const R2_BUCKET = process.env.R2_BUCKET || "";

export const isR2Configured = Boolean(accountId && accessKeyId && secretAccessKey && R2_BUCKET);

let client: S3Client | null = null;
export function r2(): S3Client {
  if (!isR2Configured) throw new Error("Cloudflare R2 غير مهيأ: راجع متغيرات البيئة R2_*");
  if (!client) {
    client = new S3Client({
      region: "auto",
      endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
      credentials: { accessKeyId, secretAccessKey },
      forcePathStyle: true,
      // R2 لا يدعم رؤوس checksum التي يضيفها SDK افتراضياً إلى الروابط الموقّعة
      requestChecksumCalculation: "WHEN_REQUIRED",
      responseChecksumValidation: "WHEN_REQUIRED",
    });
  }
  return client;
}

/** رابط رفع مباشر من المتصفح إلى R2 (يدعم الملفات الكبيرة دون المرور بخادم Vercel). */
export async function presignUpload(key: string, contentType: string, expiresIn = 60 * 60) {
  return getSignedUrl(
    r2(),
    new PutObjectCommand({ Bucket: R2_BUCKET, Key: key, ContentType: contentType }),
    { expiresIn },
  );
}

function asciiFallback(name: string) {
  const cleaned = name.replace(/[^\x20-\x7E]/g, "").replace(/["\\]/g, "").trim();
  return cleaned || "book.pdf";
}

/** رابط تنزيل موقّع مع ترويسة Content-Disposition (تحميل أو عرض داخل المتصفح). */
export async function presignDownload(
  key: string,
  fileName: string,
  disposition: "attachment" | "inline" = "attachment",
  expiresIn = 60 * 60,
) {
  const safeName = fileName.toLowerCase().endsWith(".pdf") ? fileName : `${fileName}.pdf`;
  const contentDisposition = `${disposition}; filename="${asciiFallback(safeName)}"; filename*=UTF-8''${encodeURIComponent(safeName)}`;
  return getSignedUrl(
    r2(),
    new GetObjectCommand({
      Bucket: R2_BUCKET,
      Key: key,
      ResponseContentDisposition: contentDisposition,
      ResponseContentType: "application/pdf",
      ResponseCacheControl: "private, max-age=3600",
    }),
    { expiresIn },
  );
}

export async function getObject(key: string) {
  return r2().send(new GetObjectCommand({ Bucket: R2_BUCKET, Key: key }));
}

export async function deleteObject(key: string | null | undefined) {
  if (!key || !isR2Configured) return;
  try {
    await r2().send(new DeleteObjectCommand({ Bucket: R2_BUCKET, Key: key }));
  } catch (err) {
    console.error("R2 delete failed", key, err);
  }
}
