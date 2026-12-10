- Store prices and package ids live only in src/lib/store-catalog.ts; checkout stays gated by CHECKOUT_ENABLED until a payment provider is connected, so the store never charges or credits client-side.

- Shared character cards live separately from editable story cast; reserve one generation per story/name and atomically charge only after a saved portrait, so co-producers cannot overwrite locked references.
