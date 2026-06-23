import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { hasSession } from "@/lib/auth";
import { AddItemClient } from "./add-item-client";

export const metadata: Metadata = {
  title: "Add item",
};

export default async function AddItemPage() {
  if (!(await hasSession())) {
    redirect("/login?next=/dashboard/wardrobe/add");
  }
  return <AddItemClient />;
}
