# GA Events

These are the current GA events we are tracking.

```js
// use-create-flow.ts
gtag('event', 'card_generated', {
  card_id: generatedCardId.value,
});

// use-create-flow.ts
gtag('event', 'ecard_sent', {
  card_id: generatedCardId.value,
});

// success.vue
gtag('event', 'purchase_complete', {
  card_id: cardId.value,
  session_id: sessionId.value,
});

// cancel.vue
gtag('event', 'purchase_cancelled', {
  card_id: cardId.value,
});
```
