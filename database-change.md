# Database Changes

This file documents all database changes made to the project as required by the database changes process.

## [2026-07-07] Remove Pradhan Mantri Awas Yojana (Gramin) Scheme

- **Date:** 2026-07-07
- **Change Summary:** Deleted the scheme document with `schemeId: "pm-awas-yojana-gramin"` from the schemes collection/database and schemes.json.
- **Reason:** The official portal website (pmayg.nic.in) is unreachable due to DNS failure, making the scheme's landing page inaccessible.
- **Migration File Name:** `migrations/20260707_remove_pm_awas_yojana_gramin.ts`

## [2026-07-07] Add super-admin role to User Schema

- **Date:** 2026-07-07
- **Change Summary:** Added `"super-admin"` to the `role` enum in the User Schema.
- **Reason:** To support a new Super Admin view/role that can watch all grievances and system logs.
- **Migration File Name:** `migrations/20260707_add_super_admin_role.ts`

## [2026-07-07] Add address field to Complaint Schema

- **Date:** 2026-07-07
- **Change Summary:** Added the optional `address` string field to the Complaint Schema.
- **Reason:** To allow storing physical address detail when registering a grievance via the form.
- **Migration File Name:** `migrations/20260707_add_address_to_complaint_schema.ts`

## [2026-07-07] Add Nagar Sevak fields to Complaint Schema

- **Date:** 2026-07-07
- **Change Summary:** Added optional `nagarSevakName`, `nagarSevakPhone`, `nagarSevakMessage`, and `nagarSevakMessageStatus` fields to the Complaint Schema.
- **Reason:** To hold geolocated municipal councillor (Nagar Sevak) information and track SMS alerts sent when grievances are filed.
- **Migration File Name:** `migrations/20260707_add_nagar_sevak_to_complaint.ts`



