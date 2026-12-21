import { expect, type Browser, type Page } from "@playwright/test";

export const PASSWORD = "e2e-password-123";

export function unique(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

/** Sign up a fresh user; ends on the onboarding page. */
export async function signUp(page: Page, name = unique("user")) {
  const email = `${name}@e2e.test`;
  await page.goto("/signup");
  await page.getByLabel("Nom").fill(name);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Mot de passe", { exact: true }).fill(PASSWORD);
  await page.getByLabel("Confirmer le mot de passe").fill(PASSWORD);
  await page.getByRole("button", { name: "Créer mon compte" }).click();
  await expect(page).toHaveURL(/\/onboarding/);
  return { name, email };
}

/** Create an organization from the onboarding page; ends on the dashboard. */
export async function createOrganization(page: Page, name = unique("Org")) {
  await page.getByLabel("Nom").fill(name);
  await page.getByRole("button", { name: "Créer l'organisation" }).click();
  await expect(page).toHaveURL(/\/dashboard/);
  return name;
}

export async function createProject(page: Page, name = unique("Projet")) {
  await page.goto("/projects/new");
  await page.getByLabel("Nom").fill(name);
  await page.getByRole("button", { name: "Créer le projet" }).click();
  await expect(page.getByRole("heading", { name })).toBeVisible();
  return { name, url: page.url() };
}

/** A new signed-up user with their own organization, in a separate context. */
export async function newUserWithOrg(browser: Browser) {
  const context = await browser.newContext({ locale: "fr-FR" });
  const page = await context.newPage();
  const user = await signUp(page);
  const org = await createOrganization(page);
  return { context, page, ...user, org };
}
