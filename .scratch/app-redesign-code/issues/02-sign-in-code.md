# 02: Sign-in code changes from the design

**What to build:** The code changes app redesign 13's design needs.

**Blocked by:** app redesign 13 and 29 (design), 18 (shared controls), 35 (document library grid: the moving cards and the account menu)

**Status:** ready-for-agent

- [ ] Separate wrong-code and expired-code messages ("That code is wrong. Check the latest email and try again." / "That code has expired. Send a new one."), with Sign in disabled when expired (hairline fill, ink-3 label, like every disabled primary button)
- [ ] "Send a new code" on the code step, with a 60 s wait after each send, counting down in its label, and the old code no longer working once a new one is sent
- [ ] Carried-over drawings show at the front of the library, dimmed with "Moving from this device…" while they upload and "Not uploaded yet · safe on this device" if one fails
- [ ] Sign-in body copy becomes "Your drawings follow you to every device you sign in on." and the code-sent helper "New code sent to <email>."
- [ ] Sign out in the avatar's menu, landing on sign-in with "You are signed out. Your documents stay in your account." and the address kept
- [ ] Email and code fields swap the hairline for ink-2 on hover, and the caret and vermilion ring appear on focus (29a–b); Send a new code shows the ring on keyboard focus and does not change on hover while it counts down (29c–d)
- [ ] Account menu: keyboard focus moves from the avatar to Sign out (29e); the avatar's hover adds ink 6% (29f); hover and focus show the tooltip "Account" (the tooltip is done in 35)
