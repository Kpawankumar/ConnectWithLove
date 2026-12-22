import Checkout from "@/components/Checkout";
export default async function Page({
  params,
}: {
  params: Promise<{ draftId: string }>;
}) {
  return <Checkout id={(await params).draftId} />;
}
