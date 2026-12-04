# Firebase rule fragments

These files are fragments for Firebase Realtime Database Rules. They are not n8n workflows and must not be imported into n8n.

- `generation-queue.rules.json` defines access and validation for generation requests.
- `quota.rules.json` defines authenticated quota access and validation.

Merge both top-level children into the existing Realtime Database rules without replacing the existing `recipes` rules.
