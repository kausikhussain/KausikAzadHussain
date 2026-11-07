import { RESUME_FILENAME, renderResumePdf } from "@/lib/resume-pdf";

/**
 * GET /resume/pdf — the résumé as a PDF, generated from `@/content` (never includes a phone number).
 *
 * Content only changes on deploy, so whether Next prerenders this at build time or renders it at
 * request time (the PDF writer stamps a creation date, which can end prerendering), the result is
 * the same document. Long CDN cache headers keep generation cost negligible either way.
 */
export async function GET() {
  const pdf = await renderResumePdf();
  return new Response(new Uint8Array(pdf), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${RESUME_FILENAME}"`,
      "Content-Length": String(pdf.byteLength),
      "Cache-Control": "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800",
      "X-Robots-Tag": "noindex",
    },
  });
}
