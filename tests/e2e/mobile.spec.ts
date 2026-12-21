import { expect, test } from "@playwright/test";
import { createOrganization, createProject, signUp } from "./helpers";

async function expectNoHorizontalOverflow(page: import("@playwright/test").Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
}

test("main pages fit a phone screen", async ({ page }) => {
  await page.goto("/");
  await expectNoHorizontalOverflow(page);
  await signUp(page);
  await createOrganization(page);
  await expectNoHorizontalOverflow(page);
  const project = await createProject(page);
  await expectNoHorizontalOverflow(page);
  for (const url of [
    "/projects",
    "/libraries",
    "/libraries/import",
    "/settings/members",
    "/settings/ai-providers",
    `${new URL(project.url).pathname}/audits/new`,
  ]) {
    await page.goto(url);
    await expect(page.getByRole("main")).toBeVisible();
    await expectNoHorizontalOverflow(page);
  }

  // The sidebar opens as a drawer.
  await page.getByRole("button", { name: "Afficher ou masquer le menu" }).first().click();
  await expect(page.getByRole("link", { name: "Projets" })).toBeVisible();
});
