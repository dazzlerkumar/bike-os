import type { Metadata } from "next";
import { DocsClient } from "@/components/os/docs-client";

export const metadata: Metadata = {
  title: "Document Vault • tripmeter",
};

export default function DocsPage() {
  return <DocsClient />;
}
