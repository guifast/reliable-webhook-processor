# Contributing

Run the quality gate before opening a pull request:

```bash
pnpm format:check
pnpm lint
pnpm typecheck
pnpm test
pnpm test:integration
pnpm test:e2e
pnpm build
```

Keep the project focused on webhook reliability. Do not add billing, auth, AI agents, Kubernetes,
Kafka or unrelated product surfaces.
