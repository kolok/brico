/**
 * Idempotent seed: a super-admin, a demo organization (with a sample
 * project and audit) and a global sample library imported from
 * public/samples/referentiel-exemple.csv. Safe to run several times.
 *
 * Runs outside Next.js (tsx): it uses its own Prisma client and only the
 * pure helpers of the app (no "server-only" modules).
 */
import "dotenv/config";
import { readFile } from "node:fs/promises";
import path from "node:path";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { parseCsv } from "../src/lib/import/parse";
import { validateRows } from "../src/lib/import/validate";
import { slugify } from "../src/lib/slug";

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

const ADMIN_EMAIL = (process.env.SEED_ADMIN_EMAIL || "admin@cosqua.local").toLowerCase();
const ADMIN_PASSWORD = process.env.SEED_ADMIN_PASSWORD || "admin1234";
const ADMIN_NAME = process.env.SEED_ADMIN_NAME || "Admin";
const DEMO_ORG = "Organisation de démo";
const SAMPLE_LIBRARY = "Référentiel d'exemple";

async function seedAdmin() {
  const existing = await prisma.user.findUnique({ where: { email: ADMIN_EMAIL } });
  if (existing) {
    if (!existing.isSuperAdmin)
      await prisma.user.update({ where: { id: existing.id }, data: { isSuperAdmin: true } });
    return existing;
  }
  return prisma.user.create({
    data: {
      email: ADMIN_EMAIL,
      name: ADMIN_NAME,
      isSuperAdmin: true,
      passwordHash: await bcrypt.hash(ADMIN_PASSWORD, 12),
    },
  });
}

async function seedSampleLibrary() {
  const csv = await readFile(
    path.join(process.cwd(), "public/samples/referentiel-exemple.csv"),
    "utf8",
  );
  const { criteria, errors } = validateRows(parseCsv(csv));
  if (errors.length) throw new Error(`Sample CSV is invalid: ${JSON.stringify(errors)}`);

  const slug = slugify(SAMPLE_LIBRARY);
  const library =
    (await prisma.auditLibrary.findFirst({ where: { organizationId: null, slug } })) ??
    (await prisma.auditLibrary.create({
      data: {
        name: SAMPLE_LIBRARY,
        slug,
        description:
          "Quelques critères d'accessibilité, de sécurité, de performance et d'écoconception pour découvrir COSQUA.",
      },
    }));

  const tagIds = new Map<string, string>();
  for (const name of new Set(criteria.flatMap((c) => c.tags))) {
    const tagSlug = slugify(name);
    const tag =
      (await prisma.tag.findFirst({ where: { organizationId: null, slug: tagSlug } })) ??
      (await prisma.tag.create({ data: { name, slug: tagSlug } }));
    tagIds.set(name, tag.id);
  }

  for (const c of criteria) {
    const tags = c.tags.map((t) => ({ id: tagIds.get(t)! }));
    await prisma.criterion.upsert({
      where: { libraryId_publicId: { libraryId: library.id, publicId: c.publicId } },
      create: {
        libraryId: library.id,
        publicId: c.publicId,
        name: c.name,
        description: c.description,
        tags: { connect: tags },
      },
      update: { name: c.name, description: c.description, tags: { set: tags } },
    });
  }
  return library;
}

async function seedDemoOrganization(adminId: string, libraryId: string) {
  if (await prisma.organization.findUnique({ where: { name: DEMO_ORG } })) return;
  const hasDefault = await prisma.membership.findFirst({
    where: { userId: adminId, isDefault: true },
  });
  const org = await prisma.organization.create({
    data: {
      name: DEMO_ORG,
      slug: slugify(DEMO_ORG),
      description: "Organisation créée par le seed pour explorer l'application.",
      memberships: { create: { userId: adminId, role: "ADMIN", isDefault: !hasDefault } },
    },
  });
  const project = await prisma.project.create({
    data: {
      organizationId: org.id,
      name: "Site vitrine",
      slug: "site-vitrine",
      description: "Site public de présentation, audité avec le référentiel d'exemple.",
      resources: {
        create: [
          {
            name: "Dépôt frontend",
            type: "FRONTEND_CODE",
            url: "https://example.com/site-vitrine",
          },
          {
            name: "Guide de contribution",
            type: "TECHNICAL_DOCUMENTATION",
            description: "Conventions de code et de revue.",
          },
        ],
      },
    },
  });
  const criteria = await prisma.criterion.findMany({
    where: { libraryId },
    select: { id: true, publicId: true },
  });
  const sampleStatuses = [
    "COMPLIANT",
    "COMPLIANT",
    "PARTIALLY_COMPLIANT",
    "NOT_COMPLIANT",
    "NOT_APPLICABLE",
  ] as const;
  await prisma.projectAudit.create({
    data: {
      projectId: project.id,
      libraryId,
      criteria: {
        create: criteria.map((c, i) => ({
          criterionId: c.id,
          status: i < sampleStatuses.length ? sampleStatuses[i] : "NOT_HANDLED_YET",
          updatedById: i < sampleStatuses.length ? adminId : null,
        })),
      },
    },
  });
}

async function main() {
  const admin = await seedAdmin();
  const library = await seedSampleLibrary();
  await seedDemoOrganization(admin.id, library.id);
  console.info(`Seed OK — super-admin: ${ADMIN_EMAIL}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
