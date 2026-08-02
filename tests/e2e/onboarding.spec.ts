/**
 * purpose: Verify public onboarding entry points render from landing page.
 * callers: Playwright e2e suite.
 * deps: @playwright/test.
 * API: Defines onboarding smoke coverage.
 * side effects: Drives browser navigation against local Next app.
 */
import { expect, test } from "@playwright/test";

test("landing page links into signup and login flows", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByRole("heading", { level: 1, name: "Grounded answers for serious reading." })).toBeVisible();
  await page.getByRole("link", { name: "Start free" }).click();
  await expect(page).toHaveURL(/\/signup$/);
  await expect(page.getByRole("heading", { level: 1, name: "Sign up" })).toBeVisible();
  await expect(page.getByLabel("Email")).toBeVisible();
  await expect(page.getByLabel("Password")).toBeVisible();

  await page.getByRole("link", { name: "Already have account?" }).click();
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole("heading", { level: 1, name: "Log in" })).toBeVisible();
});

test("language switcher updates interface copy", async ({ page }) => {
  await page.goto("/");

  await page.getByLabel("Language").selectOption("id");
  await expect(page.getByRole("heading", { level: 1, name: "Jawaban berbasis sumber untuk membaca serius." })).toBeVisible();
  await expect(page.getByRole("link", { name: "Mulai gratis" })).toBeVisible();

  await page.getByRole("link", { name: "Mulai gratis" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Daftar" })).toBeVisible();
  await expect(page.getByLabel("Email")).toBeVisible();
  await expect(page.getByLabel("Kata sandi")).toBeVisible();

  await page.getByLabel("Bahasa").selectOption("ja");
  await expect(page.getByRole("heading", { level: 1, name: "登録" })).toBeVisible();
  await expect(page.getByRole("link", { name: "ホームへ戻る" })).toBeVisible();
});
