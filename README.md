# Labesny
Outfits from the clothes you own, matched to the weather. Free: no AI, no account, nothing leaves your device.

- `npm start`, then open http://localhost:4173
- `npm run phone` also lets devices on the same Wi-Fi open it (only use on a network you trust)
- `npm test` checks the outfit rules

Clothes are stored in the browser you use. Move them to another device with Wardrobe > Backup.
Outfit rules live in `src/outfits.js`; clothing types in `src/garments.js`; colours in `src/colors.js`.
