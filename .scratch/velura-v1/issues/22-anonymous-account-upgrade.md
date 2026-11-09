# 22: Anonymous account upgrade

**What to build:** Someone tries the tool without signing up, paints something they want to keep, creates an account, and their work is waiting for them in it. The drawing that convinced them to sign up is not the price of signing up.

**Blocked by:** 17

**Status:** ready-for-agent

- [ ] An anonymous visitor can paint immediately, with work stored locally
- [ ] Anonymous documents are prompted to be preserved before anything would discard them
- [ ] Signing up migrates all local documents into the new account with layers and history intact
- [ ] Migration is resumable and safe to retry if it fails part-way
- [ ] Local copies are only cleared once migration is confirmed
- [ ] Signing in to an existing account with local anonymous work merges rather than replaces
