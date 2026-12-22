import { notFound } from "next/navigation";
import InventoryApp from "@/components/inventory-app";

export default function DemoPage() {
  if (process.env.NODE_ENV !== "development") notFound();
  return <InventoryApp demo />;
}
