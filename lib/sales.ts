import { centers } from "@/config/centers";
import { getAdminClient } from "@/lib/supabase";
import type { SalesRecord } from "@/lib/types";

export async function getSales(): Promise<SalesRecord[]> {
  const db = getAdminClient();
  if (!db) return centers.map(emptyRecord);

  const { data, error } = await db.from("center_sales").select("center_code,sales_amount,currency,synced_at,sync_status");
  if (error) {
    console.error("Could not load center sales:", error.message);
    return centers.map(emptyRecord);
  }

  const records = new Map((data as SalesRecord[]).map((record) => [record.center_code, record]));
  return centers.map((center) => records.get(center.code) ?? emptyRecord(center));
}

function emptyRecord(center: { code: string }): SalesRecord {
  return { center_code: center.code, sales_amount: null, currency: "RM", synced_at: null, sync_status: "pending" };
}
