# n8n demo video script (under 5 min, no cuts)

Prep before recording: self-hosted n8n open (public HTTPS URL so webhooks can reach it), ChatCoat API key ready to paste (Tools -> n8n -> Generate New Key), node NOT installed yet.

1. Say: "This is the ChatCoat community node for n8n, version 0.5.0: 50 real-time webhook events, 13 polling triggers and 32 actions."
2. Settings -> Community Nodes -> Install -> type n8n-nodes-chatcoat -> agree -> Install. Show installed v0.5.0.
3. New workflow -> add ChatCoat Webhook Trigger. Open the Event dropdown and scroll it: leads, comments, DMs, campaigns, posts, reviews and more, 50 events. Select Lead Created.
4. Create new credential -> paste API key -> Save. Show credential test success.
5. Show the optional filters (platform, campaign, tag, status). Set Platform Filter to instagram. Say: "Activating the workflow registers the webhook in ChatCoat automatically; deactivating removes it."
6. Click Listen for test event, then create a lead in ChatCoat (or send the test ping from Tools -> n8n) -> show the event envelope output with payload.
7. Add ChatCoat node -> Resource Lead, Operation Get Many -> Execute step -> show leads output.
8. Operation Create -> fill username "n8n demo lead" -> Execute -> show created lead.
9. Optional AI agent tool: add AI Agent node, attach ChatCoat as tool, run one action.
10. Say: "ChatCoat connects your social leads, comments and campaigns to n8n in real time." Stop.
