# 50: A carried painting takes its placed images' originals with it

**What to build:** A painting made signed out, with an image placed in it, opens on the artist's other devices after signing in, and the image can still be resized there without loss.

**Blocked by:** none

**Status:** done: branch `app-redesign-code/carried-image-originals`

- [x] `migrateAnonymousDocuments` (`features/studio/lib/anonymous-migration.ts`) uploads the originals a painting names, as the studio's own sync does (today it hands `createCloudSync` no `assets`, so they are left out without a word)
- [x] A painting whose original is missing on this device still moves, and says what it lost
- [x] A test with a placed image, carried and then opened with nothing on the device

## Notes

Found while building 15, by reading; not tried. The original stays on the device it was placed on, and opening the painting there should send it, as the first sync of a carried painting is still owed its preview. Until then another device has the structure that names the image and no file for it, and `hydrateFromRemote` fails as a whole when one cannot be fetched.

Built:

- No frame draws the message. A painting that moves without an original says so in the error toast 13s draws, so it stays until dismissed: "“<painting>” moved without the original of <layer>, so that photo can’t be resized." With two or more it counts them.
- An original is lost only if this device lacks it and the account does too. One the account already holds, from another painting, is not.
- Opening a painting no longer fails for an original that never reached the account: it is not asked for, and the picture shows but cannot be moved. One the account has and cannot hand over still fails the load, to be tried again.
- Paintings carried before this: they have their preview, so opening them sent nothing, unlike what the note above expects. Opening one where the image was placed now sends an original the account lacks.
- A `.velura` export of a painting with a lost original failed. It now leaves that original out.

