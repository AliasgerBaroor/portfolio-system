## Storage Key Ownership and Upload Isolation

### Invariant: Every upload attempt receives a new storage key

Every asset upload attempt MUST receive a newly generated, unique storage key.

Storage keys MUST NEVER be reused, even when:
- A previous upload failed.
- An upload was marked `FAILED`.
- An asset was marked `DELETED`.
- A previous storage object was deleted.
- A client retries an upload.

### Storage key generation

Storage keys follow this structure:

```text
{environmentId}/{uuid}
```

The UUID is generated independently for each upload attempt.

Original filenames MUST NOT be used as storage keys.

### Ownership rules

1. The asset database record MUST be created before the storage upload begins.
2. Each storage object MUST have one corresponding asset ownership identity:
   `(storageProvider, storageBucket, storageKey)`.
3. Upload operations MUST NOT overwrite or reuse existing storage keys.
4. A failed or deleted asset does not make its storage key available for reuse.
5. Upload retries MUST create new asset records and new storage keys.
6. The database's composite unique constraint MUST protect storage identity uniqueness.

### Recovery implications

- Upload recovery operates on the original asset and its original storage key.
- A late upload may recreate its own storage object after recovery has deleted it.
- Orphan reconciliation identifies and eventually removes storage objects that no longer have database ownership.
- Orphan reconciliation MUST preserve objects associated with asset records, regardless of their status.

### Concurrency limitation

Unique storage keys isolate upload attempts from one another, but they do not cancel in-flight storage requests.

A recovery operation cannot guarantee that an already-started upload will not finish later.

Therefore, orphan reconciliation remains a necessary independent recovery mechanism.

### Design principle

**Storage object identity is immutable. Upload attempts are isolated. Recovery operates on ownership, never on reusable storage keys.**