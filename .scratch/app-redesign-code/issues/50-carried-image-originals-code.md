# 50: A carried painting takes its placed images' originals with it

**What to build:** A painting made signed out, with an image placed in it, opens on the artist's other devices after signing in, and the image can still be resized there without loss.

**Blocked by:** none

**Status:** ready-for-agent

- [ ] `migrateAnonymousDocuments` (`features/studio/lib/anonymous-migration.ts`) uploads the originals a painting names, as the studio's own sync does (today it hands `createCloudSync` no `assets`, so they are left out without a word)
- [ ] A painting whose original is missing on this device still moves, and says what it lost
- [ ] A test with a placed image, carried and then opened with nothing on the device

## Notes

Found while building 15, by reading; not tried. The original stays on the device it was placed on, and opening the painting there should send it, as the first sync of a carried painting is still owed its preview. Until then another device has the structure that names the image and no file for it, and `hydrateFromRemote` fails as a whole when one cannot be fetched.
