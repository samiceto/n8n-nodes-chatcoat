# n8n-nodes-chatcoat

Community node for [ChatCoat](https://chatcoat.com): trigger workflows on leads, comments, DMs, posts, campaigns, channels and RSS items, and run ChatCoat actions from n8n.

## Install
In n8n: Settings > Community Nodes > Install `n8n-nodes-chatcoat`.

## Credentials
Generate an inbound API key in ChatCoat under Tools > n8n, then create a ChatCoat API credential in n8n with that key.

## ChatCoat Trigger (polling, deduped; first poll seeds existing records)
Campaign Created, Campaign Failed, Campaign Published, Channel Connected, Direct Message Sent, Draft Created, New Comment, New Direct Message, New Lead, New RSS Item, Post Failed, Post Published, Post Scheduled.

For real-time delivery, ChatCoat also streams signed events to an n8n Webhook node (Tools > n8n > Event Webhooks).

## ChatCoat actions
- **Campaign**: Cancel, Create, Delete, Get, Get Many, Publish Now, Request Approval, Schedule
- **Channel**: Get Many connected channels
- **Comment**: Get Many, Reply, Send Private Direct Message
- **Direct Message**: Get Many, Send
- **Lead**: Add Tag, Create, Delete, Get, Get Many, Remove Tag, Search, Update
- **Media**: Delete, Get Many
- **Post**: Cancel Scheduled, Create, Delete Published, Get, Get Many, Retry Failed, Update
- **RSS**: Get Many items

## Example
ChatCoat Trigger (New Lead) -> Gmail / Slack / CRM to notify your team when a buyer comments with buying intent. Or New Comment -> ChatCoat Reply to answer automatically.

## Compatibility
Tested with n8n Cloud (verified nodes) and self-hosted n8n. Requires a ChatCoat workspace and inbound API key.

## Support
support@chatcoat.com - https://chatcoat.com

## License
MIT
