import { z } from "zod";
const count = (max: number, fallback: number) =>
  z.coerce.number().int().min(1).max(max).default(fallback);
const schema = z.object({
  CWL_MAX_UPLOADS: count(20, 20),
  CWL_IMAGE_KIB: count(4096, 4096),
  CWL_IMAGE_PIXELS: count(20000000, 20000000),
  CWL_MEDIA_MIB: count(950, 800),
  CWL_EVIDENCE_MIB: count(150, 50),
  CWL_MAX_VALIDITY_DAYS: count(730, 730),
  CWL_DRAFT_DAYS: count(90, 30),
  CWL_EXPIRED_GRACE_DAYS: z.coerce.number().int().min(0).max(30).default(0),
  CWL_REQUESTS_PER_MINUTE: count(5000, 400),
});
export function limits() {
  const c = schema.parse(process.env);
  return {
    uploads: c.CWL_MAX_UPLOADS,
    imageBytes: c.CWL_IMAGE_KIB * 1024,
    pixels: c.CWL_IMAGE_PIXELS,
    mediaBytes: c.CWL_MEDIA_MIB * 1048576,
    evidenceBytes: c.CWL_EVIDENCE_MIB * 1048576,
    validity: c.CWL_MAX_VALIDITY_DAYS,
    draftDays: c.CWL_DRAFT_DAYS,
    grace: c.CWL_EXPIRED_GRACE_DAYS,
    requests: c.CWL_REQUESTS_PER_MINUTE,
  };
}
