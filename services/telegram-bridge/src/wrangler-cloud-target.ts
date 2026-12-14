// Համաժամեցման պահեստի (D1 + R2) մուտքի կետ. մասերը՝ wrangler-cloud-target/ թղթապանակում (`target`, `material-sql`, `records`, `wrangler`)։
export { query } from "./wrangler-cloud-target/wrangler";
export { cloudMaterialSyncState } from "./wrangler-cloud-target/material-sql";
export { WranglerCloudSyncTarget } from "./wrangler-cloud-target/target";
export { cloudSyncStatus } from "./wrangler-cloud-target/records";

// Ինչ է անում այս ֆայլը. մեկ տեղից տալիս է համաժամեցման պահեստը, D1 հարցումը և վիճակագրությունը։
// Կանչում են cloud-import.ts, diagnose-topic.ts և tests/cloud-sync-import.test.ts, tests/qa-regressions.test.ts ֆայլերը։
