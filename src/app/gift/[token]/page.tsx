import Recipient from "./Recipient";
export const metadata = {
  title: "A private gift",
  description: "Open your personal invitation.",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};
export default async function Page({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  return <Recipient token={(await params).token} />;
}
