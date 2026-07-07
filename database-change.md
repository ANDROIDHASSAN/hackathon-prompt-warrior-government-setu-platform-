# Database Changes

This file documents all database changes made to the project as required by the database changes process.

## [2026-07-07] Remove Pradhan Mantri Awas Yojana (Gramin) Scheme

- **Date:** 2026-07-07
- **Change Summary:** Deleted the scheme document with `schemeId: "pm-awas-yojana-gramin"` from the schemes collection/database and schemes.json.
- **Reason:** The official portal website (pmayg.nic.in) is unreachable due to DNS failure, making the scheme's landing page inaccessible.
- **Migration File Name:** `migrations/20260707_remove_pm_awas_yojana_gramin.ts`
