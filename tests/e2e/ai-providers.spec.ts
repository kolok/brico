import { expect, test } from "@playwright/test";
import { createOrganization, signUp } from "./helpers";

test("admins configure AI providers without ever seeing the key again", async ({ page }) => {
  await signUp(page);
  await createOrganization(page);
  await page.goto("/settings/ai-providers");
  await expect(page.getByText("Aucun provider IA")).toBeVisible();

  await page.getByRole("button", { name: "Ajouter un provider" }).first().click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Nom").fill("Local LLM");
  await dialog.getByLabel("Type").selectOption("OPENAI_COMPATIBLE");
  await dialog.getByLabel("Clé API").fill("sk-local-secret-1234");
  await dialog.getByLabel("URL de base").fill("http://127.0.0.1:9/v1");
  await expect(dialog.getByLabel("Modèle par défaut")).toHaveValue("llama3.1");
  await dialog.getByRole("button", { name: "Enregistrer" }).click();
  await expect(dialog).toBeHidden();

  // Listed as the default provider, key masked.
  await expect(page.getByText("Local LLM")).toBeVisible();
  await expect(page.getByText("Par défaut")).toBeVisible();
  await expect(page.getByText("Clé : sk-…1234")).toBeVisible();
  expect(await page.content()).not.toContain("sk-local-secret-1234");

  // Nothing listens on port 9: the connection test reports a failure.
  await page.getByRole("button", { name: "Tester" }).click();
  await expect(page.getByText("La connexion au provider a échoué.")).toBeVisible({
    timeout: 30_000,
  });

  // Editing keeps the stored key unless a new one is typed.
  await page.getByRole("button", { name: "Actions" }).click();
  await page.getByRole("menuitem", { name: "Modifier" }).click();
  await expect(
    page.getByRole("dialog").getByText("Clé actuelle : sk-…1234. Laissez vide pour la conserver."),
  ).toBeVisible();
});
