import Image from "next/image";
import { getSales } from "@/lib/sales";

export const dynamic = "force-dynamic";

const money = new Intl.NumberFormat("en-MY", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const time = new Intl.DateTimeFormat("en-MY", {
  timeZone: "Asia/Kuala_Lumpur",
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: true,
});

export default async function Dashboard() {
  const sales = await getSales();
  const latest = sales.map((item) => item.synced_at).filter(Boolean).sort().at(-1);

  return (
    <main>
      <header>
        <Image src="/yelaoshr-logo.png" alt="YelaoShr" width={330} height={96} priority />
        <div className="sync-time">
          <span className="pulse" aria-hidden="true" />
          Last synced {latest ? time.format(new Date(latest)) : "—"}
        </div>
      </header>

      <section className="intro">
        <p className="eyebrow">LIVE OVERVIEW</p>
        <h1>Today’s Sales</h1>
        <p>All centers, together at a glance.</p>
      </section>

      <section className="sales-grid" aria-label="Sales by center">
        {sales.map((item) => {
          const hasData = item.sales_amount !== null;
          return (
            <article className={`sales-card ${!hasData ? "no-data" : ""}`} key={item.center_code}>
              <h2>{item.center_code}</h2>
              {hasData ? (
                <p className="amount"><span>RM</span>{money.format(item.sales_amount!)}</p>
              ) : (
                <p className="status">{item.sync_status === "failed" ? "Sync failed" : "No data"}</p>
              )}
              {item.sync_status === "failed" && hasData && <span className="stale">Latest saved value</span>}
            </article>
          );
        })}
      </section>
    </main>
  );
}
