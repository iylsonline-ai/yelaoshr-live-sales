export type SyncStatus = "success" | "failed" | "pending";

export type SalesRecord = {
  center_code: string;
  sales_amount: number | null;
  currency: "RM";
  synced_at: string | null;
  sync_status: SyncStatus;
};
