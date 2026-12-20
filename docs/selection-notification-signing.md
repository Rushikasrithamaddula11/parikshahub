# Selection notification signing

The signing helper uses Ed25519 over a canonical UTF-8 representation and SHA-256 checksum. Verify using the matching public key and key ID. Keep private keys in a secret manager or mounted secret file, never source or the database. Rotate keys by retaining historical public keys. PDFKit and QR dependencies are available for document generation, but the workflow and private object-storage persistence are not yet wired. The public verification endpoint accepts caller-supplied material and must be replaced by token-based stored-document lookup before exposure.
