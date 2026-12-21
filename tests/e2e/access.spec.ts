import { expect, test } from "@playwright/test";
import { createProject, newUserWithOrg } from "./helpers";

test("readers cannot write and other organizations stay private", async ({ browser }) => {
  const admin = await newUserWithOrg(browser);
  const project = await createProject(admin.page);
  const reader = await newUserWithOrg(browser);

  // Another organization's project is not found.
  await reader.page.goto(new URL(project.url).pathname);
  await expect(reader.page.getByText("Page introuvable")).toBeVisible();

  // The admin adds the second user as a reader.
  await admin.page.goto("/settings/members");
  await admin.page.getByRole("textbox", { name: "Email" }).fill(reader.email);
  await admin.page.getByRole("combobox", { name: "Rôle" }).first().selectOption("READER");
  await admin.page.getByRole("button", { name: "Ajouter un membre" }).click();
  await expect(admin.page.getByText(reader.name, { exact: true })).toBeVisible();

  // The reader switches to the admin's organization and sees the project read-only.
  await reader.page.goto("/dashboard");
  await reader.page
    .getByRole("button", { name: new RegExp(reader.org) })
    .first()
    .click();
  await reader.page.getByRole("menuitem", { name: new RegExp(admin.org) }).click();
  await expect(reader.page.getByRole("button", { name: new RegExp(admin.org) })).toBeVisible();
  await reader.page.goto(new URL(project.url).pathname);
  await expect(reader.page.getByRole("heading", { name: project.name })).toBeVisible();
  await expect(reader.page.getByRole("link", { name: "Nouvel audit" })).toHaveCount(0);

  // Write pages are refused.
  await reader.page.goto("/projects/new");
  await expect(reader.page).toHaveURL(/\/forbidden/);
  await reader.page.goto("/settings/ai-providers");
  await expect(reader.page).toHaveURL(/\/forbidden/);

  await admin.context.close();
  await reader.context.close();
});

test("writers cannot manage AI providers", async ({ browser }) => {
  const admin = await newUserWithOrg(browser);
  const writer = await newUserWithOrg(browser);
  await admin.page.goto("/settings/members");
  await admin.page.getByRole("textbox", { name: "Email" }).fill(writer.email);
  await admin.page.getByRole("button", { name: "Ajouter un membre" }).click();
  await expect(admin.page.getByText(writer.name, { exact: true })).toBeVisible();

  await writer.page.goto("/dashboard");
  await writer.page
    .getByRole("button", { name: new RegExp(writer.org) })
    .first()
    .click();
  await writer.page.getByRole("menuitem", { name: new RegExp(admin.org) }).click();
  await expect(writer.page.getByRole("button", { name: new RegExp(admin.org) })).toBeVisible();
  await writer.page.goto("/projects/new");
  await expect(writer.page.getByRole("button", { name: "Créer le projet" })).toBeVisible();
  await writer.page.goto("/settings/ai-providers");
  await expect(writer.page).toHaveURL(/\/forbidden/);

  await admin.context.close();
  await writer.context.close();
});

test("unauthenticated users are sent to the login page", async ({ page }) => {
  await page.goto("/projects");
  await expect(page).toHaveURL(/\/login\?callbackUrl=%2Fprojects/);
});

test("the seeded super-admin signs in and reaches the admin area", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Email").fill(process.env.SEED_ADMIN_EMAIL || "admin@cosqua.local");
  await page.getByLabel("Mot de passe").fill(process.env.SEED_ADMIN_PASSWORD || "admin1234");
  await page.getByRole("button", { name: "Se connecter" }).click();
  await expect(page).toHaveURL(/\/dashboard/);
  await page.goto("/admin/users");
  await expect(page.getByRole("heading", { name: "Utilisateurs" })).toBeVisible();
  await page.goto("/admin/libraries");
  await expect(page.getByText("Référentiel d'exemple")).toBeVisible();
});
