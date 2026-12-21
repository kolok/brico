# Brief description of the problem solved

_Describe here the subject of the Pull Request_

**Don't forget to tag**: `bug`, `enhancement`, `documentation`, `technical`, `dependencies`

**🗺️ context**: <!-- Which epic / opportunity is concerned? -->

**🤔 how**: <!-- Describe all tasks completed (bullet points) -->

## Example results / UI / Data

_add images or code examples here_

## Self-review

Things to do before requesting a review:

- [ ] I have thoroughly reviewed my code
- [ ] `make check` passes locally (and `make e2e` if a UI flow changed)
- [ ] CI passes
- [ ] New UI text is translated in `messages/fr.json` **and** `messages/en.json`
- [ ] New Server Actions check permissions (`requirePermission`) and scope data to the organization
- [ ] Schema changes come with a Prisma migration (`make migrate-dev name=…`)
- [ ] In case of adding environment variables, I have updated `.env.example`
- [ ] I have added tests that cover the new code

<!-- if needed

## ✅ TODO (WIP PR)

- [ ] Task to be done

## 📆 TODO (next PR)

- [ ] Task to do
-->
