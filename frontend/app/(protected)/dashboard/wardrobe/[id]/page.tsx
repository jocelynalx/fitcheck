import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { hasSession } from "@/lib/auth";
import { ItemDetailClient } from "./item-detail-client";

export const metadata: Metadata = {
  title: "Item",
};

export default async function ItemDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!(await hasSession())) {
    redirect(`/login?next=/dashboard/wardrobe/${id}`);
  }
  return <ItemDetailClient id={id} />;
}
