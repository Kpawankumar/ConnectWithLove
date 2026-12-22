import { z } from "zod";
const common = { CWL_SIGNING_KEY: z.string().min(32) };
const local = z.object({
  ...common,
  CWL_MODE: z.literal("local"),
  CWL_ORIGIN: z.enum(["http://localhost:3000", "http://localhost:3101"]),
  CWL_LOCAL_DB: z
    .string()
    .regex(/^postgres:\/\/cwl:[a-f0-9]{64}@127\.0\.0\.1:5543[89]\/postgres$/),
  CWL_PRIVATE_ROOT: z.string().min(1),
});
const production = z.object({
  ...common,
  CWL_MODE: z.literal("production"),
  CWL_ORIGIN: z
    .url({ protocol: /^https$/ })
    .refine((v) => new URL(v).origin === v),
  CWL_CLEANUP_KEY: z.string().min(32),
  SUPABASE_URL: z.url({ protocol: /^https$/ }),
  SUPABASE_PUBLISHABLE_KEY: z.string().min(10),
  SUPABASE_SECRET_KEY: z.string().min(20),
  DATABASE_URL: z
    .string()
    .regex(/^postgres(ql)?:\/\//)
    .refine((v) => URL.canParse(v) && !new URL(v).search),
  DATABASE_CA: z.string().optional(),
});
export function settings() {
  const parsed = z
    .discriminatedUnion("CWL_MODE", [local, production])
    .safeParse(process.env);
  if (
    !parsed.success ||
    (parsed.data.CWL_MODE === "local" &&
      (process.env.NETLIFY || process.env.VERCEL))
  )
    throw Error("Invalid server configuration. Run npm run check:env.");
  return parsed.data;
}
