# 02: Sign-in code changes from the design

**What to build:** The code changes app redesign 13's design needs.

**Blocked by:** app redesign 13 (design)

**Status:** ready-for-agent

- [ ] Separate wrong-code and expired-code messages ("That code is wrong. Check the latest email and try again." / "That code has expired. Send a new one."), with Sign in disabled when expired (hairline fill, ink-3 label, like every disabled primary button)
- [ ] "Send a new code" on the code step, with a 60 s wait after each send, counting down in its label, and the old code no longer working once a new one is sent
- [ ] Carried-over drawings show at the front of the library, dimmed with "Moving from this device…" while they upload and "Not uploaded yet · safe on this device" if one fails
- [ ] Sign-in body copy becomes "Your drawings follow you to every device you sign in on." and the code-sent helper "New code sent to <email>. The old one stops working."
- [ ] Sign out in the avatar's menu, landing on sign-in with "You are signed out. Your documents stay in your account." and the address kept
