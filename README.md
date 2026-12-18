# AES Playground

A static browser tool for generating AES-256-GCM keys and testing UTF-8 text encryption and decryption. No dependencies or backend.

## Run locally

Serve the folder on localhost, for example with `python3 -m http.server 8000`, then open `http://localhost:8000`.

## Deploy to Vercel

Import this folder as a Vercel project with the **Other** framework preset. Leave the build command blank and set the output directory to `.`. Alternatively, run `vercel` in this folder if the Vercel CLI is installed and authenticated.

## Interoperability

The key is 32 random bytes in standard padded Base64. Each encryption uses a new 12-byte random nonce. The payload is standard padded Base64 of `nonce || ciphertext || 16-byte GCM tag`. Text is UTF-8; there is no AAD. Decryption rejects a wrong key or modified payload.

Use keys only in trusted environments. The browser does not transmit or persist input, but copied keys or payloads can be exposed by the clipboard or any script added to a deployed page.
