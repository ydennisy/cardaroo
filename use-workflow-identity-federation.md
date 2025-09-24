**Title:** Migrate GCP auth in GitHub Actions from JSON key to Workload Identity
Federation

**Description:** Currently our GitHub Actions workflows authenticate to GCP
using a long-lived service account JSON key. This is less secure and harder to
rotate. We should migrate to
[Workload Identity Federation (WIF)](https://cloud.google.com/iam/docs/workload-identity-federation),
which allows short-lived, OIDC-based tokens instead of static secrets.

**Tasks:**

- [ ] Create a Workload Identity Pool and Provider in GCP.
- [ ] Bind the pool/provider to the appropriate service account with
      least-privilege IAM.
- [ ] Update GitHub Actions workflows to use `google-github-actions/auth@v2`
      with `workload_identity_provider` and `service_account` instead of
      `credentials_json`.
- [ ] Remove the JSON key secret from GitHub repo/org secrets.
- [ ] Test that workflows can still authenticate and access Vertex AI/other GCP
      services.

**Acceptance Criteria:**

- All workflows currently using the JSON key succeed with WIF.
- No long-lived JSON keys remain in repo or org secrets.
- IAM permissions are scoped minimally to required resources.
