# Security Policy

Do not report real credentials in public issues.

This repository is a local-first reference implementation. It demonstrates security patterns for
webhook processing, but it is not enterprise-certified software.

Before publishing changes, verify:

- `.env` is ignored;
- `.env.example` contains only safe local placeholders;
- no provider secrets are committed;
- no signatures are logged;
- no raw authorization headers or cookies are persisted;
- screenshots do not contain secrets.
