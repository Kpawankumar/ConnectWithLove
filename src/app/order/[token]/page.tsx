import OrderView from "@/components/Order";
export default async function Order({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  return <OrderView access={(await params).token} />;
}
