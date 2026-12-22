import Order from "@/components/Order";
export default async function Page({
  params,
}: {
  params: Promise<{ orderId: string }>;
}) {
  return <Order id={(await params).orderId} />;
}
