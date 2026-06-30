import { NextRequest, NextResponse } from "next/server";
import chromium from "@sparticuz/chromium";
import { chromium as playwright } from "playwright-core";
import { centers } from "@/config/centers";
import { getAdminClient } from "@/lib/supabase";

export const runtime = "nodejs";
export const maxDuration = 300;

export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const cmsUrl = process.env.CMS_URL ?? "https://www.teacheryap-cms.net/";
  const username = process.env.CMS_USERNAME;
  const password = process.env.CMS_PASSWORD;
  const db = getAdminClient();
  if (!username || !password || !db) {
    return NextResponse.json({ error: "Missing CMS or Supabase environment variables" }, { status: 500 });
  }

  const browser = await playwright.launch({
    args: chromium.args,
    executablePath: process.env.CHROME_EXECUTABLE_PATH || await chromium.executablePath(),
    headless: true,
  });
  const results: Array<{ center: string; status: string; sales?: number; error?: string }> = [];

  try {
    const page = await browser.newPage();
    await page.goto(cmsUrl, { waitUntil: "domcontentloaded", timeout: 45_000 });
    await page.getByPlaceholder("Username").fill(username);
    await page.getByPlaceholder("Password").fill(password);
    await Promise.all([
      page.waitForLoadState("domcontentloaded"),
      page.getByRole("button", { name: "Sign In" }).click(),
    ]);
    await page.locator("#ic_number_switcher").waitFor({ state: "visible", timeout: 30_000 });

    for (const center of centers) {
      try {
        await page.locator("#ic_number_switcher").selectOption(center.cmsAccount);
        await page.waitForFunction(
          ({ account, code }) => {
            const select = document.querySelector<HTMLSelectElement>("#ic_number_switcher");
            const headingMatches = Array.from(document.querySelectorAll("body *:not(option):not(select)"))
              .some((element) => Array.from(element.childNodes).some((node) =>
                node.nodeType === 3 && (node.textContent ?? "").trim().startsWith(`${code} `),
              ));
            const sales = document.querySelector("a[href='/reports/module-centre-sales-report'] span.number[data-end]");
            return select?.value === account && headingMatches && Boolean(sales);
          },
          { account: center.cmsAccount, code: center.code },
          { timeout: 30_000 },
        );

        const raw = await page.locator("a[href='/reports/module-centre-sales-report'] span.number").getAttribute("data-end");
        const sales = Number(raw);
        if (!Number.isFinite(sales)) throw new Error("Sales value was missing or invalid");

        const syncedAt = new Date().toISOString();
        const { error } = await db.from("center_sales").upsert({
          center_code: center.code,
          sales_amount: sales,
          currency: "RM",
          synced_at: syncedAt,
          sync_status: "success",
        });
        if (error) throw error;
        results.push({ center: center.code, status: "success", sales });
      } catch (error) {
        const message = error instanceof Error ? error.message.slice(0, 180) : "Unknown sync error";
        const existing = await db.from("center_sales").select("center_code").eq("center_code", center.code).maybeSingle();
        if (existing.data) {
          await db.from("center_sales").update({ sync_status: "failed" }).eq("center_code", center.code);
        } else {
          await db.from("center_sales").insert({ center_code: center.code, sales_amount: null, currency: "RM", synced_at: null, sync_status: "failed" });
        }
        results.push({ center: center.code, status: "failed", error: message });
      }
    }
  } finally {
    await browser.close();
  }

  return NextResponse.json({ synced: results.filter((item) => item.status === "success").length, results });
}
