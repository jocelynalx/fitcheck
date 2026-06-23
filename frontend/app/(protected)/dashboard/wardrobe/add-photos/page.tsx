import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { hasSession } from "@/lib/auth";
import { AddPhotosClient } from "./add-photos-client";

export const metadata: Metadata = {
  title: "Add photos",
};

export default async function AddPhotosPage() {
  if (!(await hasSession())) {
    redirect("/login?next=/dashboard/wardrobe/add-photos");
  }
  return <AddPhotosClient />;
}
