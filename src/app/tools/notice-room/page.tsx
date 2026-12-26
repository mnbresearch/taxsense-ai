import type { Metadata } from "next";
import { SiteFooter, SiteNav } from "../../_marketing/Chrome";
import NoticeRoom from "./NoticeRoom";

export const metadata: Metadata = {
  title: "Notice Room — paste an income-tax notice, get its deadline, gaps and a draft reply | TaxSense AI",
  description:
    "Paste an income-tax notice. TaxSense works out which section and which Act it is under, when the reply is due, what is wrong or missing on its face, and drafts the reply with your facts left for you to fill in.",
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
