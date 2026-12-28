# 02: Sign-in code changes from the design

**What to build:** The code changes app redesign 13's design needs.

**Blocked by:** app redesign 13 and 29 (design), 18 (shared controls), 35 (document library grid: the moving cards and the account menu)

**Status:** done: branch `app-redesign-code/sign-in`

- [x] Separate wrong-code and expired-code messages ("That code is wrong. Check the latest email and try again." / "That code has expired. Send a new one."), with Sign in disabled when expired (hairline fill, ink-3 label, like every disabled primary button)
- [x] "Send a new code" on the code step, with a 60 s wait after each send, counting down in its label, and the old code no longer working once a new one is sent
- [x] Carried-over drawings show at the front of the library, dimmed with "Moving from this device…" while they upload and "Not uploaded yet · safe on this device" if one fails
- [x] Sign-in body copy becomes "Your drawings follow you to every device you sign in on." and the code-sent helper "New code sent to <email>."
- [x] Sign out in the avatar's menu, landing on sign-in with "You are signed out. Your documents stay in your account." and the address kept
- [x] Email and code fields swap the hairline for ink-2 on hover, and the caret and vermilion ring appear on focus (29a–b); Send a new code shows the ring on keyboard focus and does not change on hover while it counts down (29c–d)
- [x] Account menu: keyboard focus moves from the avatar to Sign out (29e); the avatar's hover adds ink 6% (29f); hover and focus show the tooltip "Account" (the tooltip is done in 35)

## Notes

- Wrong or expired: the account only says no, so the page counts fifteen minutes from asking for the code (`convex/auth.ts`). Convex Auth already deletes the old code on a new send. Nothing in `convex/` changed.
- 13t draws only the address and Sign out, so "Settings…" left the library's account menu. ⌘, (or the artist's own key) still opens settings there.
- A carried drawing's picture is drawn on this device as it moves, by a second engine with its own memory for history, and uploaded as its preview. One this device cannot draw moves without it. A picture that fails to upload fails the move, which is tried again.
- The painting the studio waits for after signing in moves without a picture, so going back to it is no slower.
- As drawn, against DESIGN.md's wording: the empty field's hint is ink-3 on light (2.4:1), and the resend countdown is left-aligned in a fixed box.
- Sign-in's busy buttons stay ink. The shared button elsewhere is unchanged.
- Not in the frames: a new code that fails to send says so in the code's help slot; "1 drawing on this device moves to your library."; a drawing with no picture is a plain tile; a failed card does nothing.
- A move that partly fails shows both toasts; the success one leaves by itself, which is 13s.
