import type { Metadata } from "next";
import { Suspense } from "react";
import { ShareholderApp } from "@/features/shareholder/ShareholderApp";

export const metadata: Metadata = {
  title: "Shareholder Dashboard",
};

export default function ShareholderPage() {
  // ShareholderApp reads ?tab=, so it renders inside a Suspense boundary.
  return (
    <Suspense>
      <ShareholderApp />
    </Suspense>
  );
}
