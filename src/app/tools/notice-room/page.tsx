import type { Metadata } from "next";
import { SiteFooter, SiteNav } from "../../_marketing/Chrome";
import NoticeRoom from "./NoticeRoom";

export const metadata: Metadata = {
  title: "Notice Room: income-tax and GST notices, with the reply date and the letters to send | TaxSense AI",
  description:
    "Upload or paste an income-tax or GST notice. TaxSense reads which section it is under, when the reply is due and what is wrong or missing on its face, then writes the reply, a request for time, a correction, a stay or an appeal, as a Word file.",
  alternates: { canonical: "https://taxsense.mnbresearch.com/tools/notice-room" },
};

export default function Page() {
  return (
    <>
      <SiteNav current="/tools" />
      <NoticeRoom />
      <SiteFooter />
    </>
  );
}
