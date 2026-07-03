---
name: whatsapp-live-cdp
whenToUse: Use when the user asks the bot to operate the visible Messages panel, interact with a chat, react to a message, attach media, search chats, or perform UI-only WhatsApp behavior.
---

# WhatsApp Live CDP Guidance

The Messages tab shows the live WhatsApp session through the local runtime. Use
stable provider tools first. Use live CDP-style actions only for UI behaviors
that are not covered by stable tools.

## Mental Model

- The live panel is the user's real WhatsApp session.
- The screenshot/frame is an observation surface.
- Inputs are actions: click, type, key, scroll, wait, and verify.
- A script should always observe before acting and verify after acting.

## Automation Loop

1. Observe the frame and current URL/state.
2. Locate by semantic regions: chat list, search box, active chat header,
   composer, attachment button, send button, message bubble, reaction target.
3. Prefer text/role/label/selectors when available. Use coordinates only after
   deriving them from the latest frame dimensions.
4. Perform one action.
5. Observe again and verify the expected state.
6. Stop and ask if the state is ambiguous.

## Do Not

- Do not hard-code viewport-specific pixels as the primary strategy.
- Do not send or react before the target chat and payload are confirmed.
- Do not log out, clear sessions, or switch accounts unless the user asks.
- Do not continue rapid automation when WhatsApp shows rate limits, blocked
  actions, device warnings, or login prompts.
