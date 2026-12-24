# n8n-nodes-chatcoat

Community node for [ChatCoat](https://chatcoat.com): trigger workflows on new leads captured from social comments/DMs, and create/list leads from n8n.

## Install
In n8n: Settings > Community Nodes > Install `n8n-nodes-chatcoat`.

## Credentials
Generate an inbound API key in ChatCoat under Tools > n8n, then create a ChatCoat API credential in n8n with that key.

## Nodes
- **ChatCoat Trigger** — New Lead (polling, deduped by lead id; first poll seeds existing leads).
- **ChatCoat** — Create Lead, Get Leads.

For real-time delivery, ChatCoat also streams signed events to an n8n Webhook node (Tools > n8n > Event Webhooks).

## Operations
- Create Lead: platform (required), username, source comment text, intent.
- Get Leads: limit (default 50), newest first.
- Trigger: New Lead polling; existing leads are seeded on first poll and do not fire.

## Example
ChatCoat Trigger (New Lead) -> Gmail / Slack / CRM to notify your team when a buyer comments with buying intent.

## Compatibility
Tested with n8n Cloud (verified nodes) and self-hosted n8n. Requires a ChatCoat workspace and inbound API key.

## Support
support@chatcoat.com - https://chatcoat.com

## License
MIT
