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
    .refine(
      (v) =>
        new URL(v).origin === v &&
        !["localhost", "127.0.0.1", "[::1]"].includes(new URL(v).hostname),
    ),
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
    (parsed.data.CWL_MODE === "production" &&
      (process.env.CWL_LOCAL_DB ||
        process.env.CWL_PRIVATE_ROOT ||
        process.env.CWL_TEST ||
        Object.keys(process.env).some((k) =>
          /^NEXT_PUBLIC_.*(SECRET|SERVICE_ROLE|DATABASE_URL|SIGNING_KEY|CLEANUP_KEY)/.test(
            k,
          ),
        ) ||
        process.env.CWL_SIGNING_KEY === process.env.CWL_CLEANUP_KEY ||
        /^(1|true)$/i.test(process.env.DEMO_PAYMENT || ""))) ||
    (parsed.data.CWL_MODE === "local" &&
      (process.env.NETLIFY ||
        process.env.VERCEL ||
        process.env.AWS_LAMBDA_FUNCTION_NAME ||
        (process.env.NODE_ENV === "production" &&
          !(
            process.env.CWL_TEST === "1" &&
            parsed.data.CWL_ORIGIN === "http://localhost:3101" &&
            parsed.data.CWL_LOCAL_DB.includes(":55439/")
          ))))
  )
    throw Error("Invalid server configuration. Run npm run check:env.");
  return parsed.data;
}
