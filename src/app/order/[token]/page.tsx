import Dashboard from "@/components/Dashboard";
export default async function Order({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  return <Dashboard tab="orders" access={(await params).token} />;
}
