import path from "node:path";
import { expect, test } from "@playwright/test";
import { createOrganization, createProject, signUp, unique } from "./helpers";

test("sign up, import a library, audit a project and comment", async ({ page }) => {
  await signUp(page);
  await createOrganization(page);
  const project = await createProject(page);

  // Import the sample CSV into a new organization library.
  const libraryName = unique("Référentiel");
  await page.goto("/libraries/import");
  await page
    .locator('input[type="file"]')
    .setInputFiles(path.join(process.cwd(), "public/samples/referentiel-exemple.csv"));
  await page.getByRole("radio", { name: /Nouveau référentiel/ }).check();
  await page.getByRole("textbox", { name: "Nouveau référentiel" }).fill(libraryName);
  await page.getByRole("button", { name: "Analyser le fichier" }).click();
  await expect(page.getByRole("cell", { name: libraryName })).toBeVisible();
  await page.getByRole("button", { name: "Importer", exact: true }).click();
  await expect(page.getByText("Import terminé")).toBeVisible();

  // Start an audit with it.
  await page.goto(`${project.url}/audits/new`);
  await page.locator("label", { hasText: libraryName }).click();
  await page.getByRole("button", { name: "Lancer l'audit" }).click();
  await expect(page).toHaveURL(/\/audits\/[^/]+$/);
  await expect(page.getByText("0 / 14 critères traités")).toBeVisible();

  // Change a criterion status: KPIs follow.
  await page
    .getByRole("combobox", { name: "Statut", exact: true })
    .first()
    .selectOption("COMPLIANT");
  await expect(page.getByText("1 / 14 critères traités")).toBeVisible();

  // Open the criterion and comment.
  await page.getByRole("link", { name: /ACC-1/ }).first().click();
  await expect(page.getByRole("heading", { name: /alternative textuelle/ })).toBeVisible();
  const comment = `Vérifié sur la page d'accueil ${Date.now()}`;
  await page.getByPlaceholder("Ajouter un commentaire…").fill(comment);
  await page.getByRole("button", { name: "Commenter" }).click();
  await expect(page.getByText(comment)).toBeVisible();
});
