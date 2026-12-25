# n8n-nodes-chatcoat

Community node for [ChatCoat](https://chatcoat.com): trigger workflows in real time on 50 ChatCoat events (leads, comments, DMs, conversations, campaigns, posts, approvals, reviews, mentions, accounts, products, RSS, automation and analytics), poll for 13 common events, and run 32 ChatCoat actions from n8n.

## Install
In n8n: Settings > Community Nodes > Install `n8n-nodes-chatcoat`.

## Credentials
Generate an inbound API key in ChatCoat under Tools > n8n, then create a ChatCoat API credential in n8n with that key.

## ChatCoat Webhook Trigger (real time, 50 events)
Pick one event; activating the workflow registers a signed webhook subscription in ChatCoat pointing at the workflow, and deactivating removes it. No polling delay.

Events: Account Connected, Account Disconnected, Agent Resumed, Approval Requested, Automation Run Completed, Brand Mention Found, Campaign Approved, Campaign Cancelled, Campaign Created, Campaign Failed, Campaign Partially Published, Campaign Published, Campaign Rejected, Campaign Updated, Comment Classified, Comment Received, Comment Replied, Comment Reply Failed, Consent Changed, Custom Automation Event, Direct Message Received, Direct Message Sent, Feed Sync Failed, Google Review Replied, Google Review Updated, Human Handoff Requested, Lead Created, Lead Deleted, Lead Note Added, Lead Status Changed, Lead Tags Changed, Lead Updated, Message Status Changed, New Conversation, New Google Review, New RSS Article, Performance Threshold Reached, Post Cancelled, Post Created, Post Deleted, Post Failed, Post Published, Post Rescheduled, Post Scheduled, Post Updated, Product Imported, Product Removed, Product Updated, Reconnection Required, Reply Draft Ready.

Optional filters (shown only where they apply, comma-separated alternatives, all filled filters must match): keyword, platform, campaign ID, product ID, tag, sentiment, star rating and status. Performance Threshold Reached also takes a campaign metric (comments or leads) and a target count.

Each delivery is the signed ChatCoat event envelope: `event_id`, `event_type`, `timestamp`, `organization_id`, `resource_id`, `payload`, `version`. Signatures are verified when the subscription secret is available. Your n8n instance must be reachable from the internet over HTTPS for ChatCoat to deliver events.

## ChatCoat Trigger (polling, deduped; first poll seeds existing records)
Campaign Created, Campaign Failed, Campaign Published, Channel Connected, Direct Message Sent, Draft Created, New Comment, New Direct Message, New Lead, New RSS Item, Post Failed, Post Published, Post Scheduled.

Use the webhook trigger for real-time delivery; polling remains for instances ChatCoat cannot reach.

## ChatCoat actions (32)
- **Campaign**: Cancel, Create, Delete, Get, Get Many, Publish Now, Request Approval, Schedule
- **Channel**: Get Many connected channels
- **Comment**: Get Many, Reply, Send Private Direct Message
- **Direct Message**: Get Many, Send
- **Lead**: Add Tag, Create, Delete, Get, Get Many, Remove Tag, Search, Update
- **Media**: Delete, Get Many
- **Post**: Cancel Scheduled, Create, Delete Published, Get, Get Many, Retry Failed, Update
- **RSS**: Get Many items

## Example
ChatCoat Webhook Trigger (Lead Created, platform filter `instagram`) -> Gmail / Slack / CRM to notify your team the moment a buyer comments with buying intent. Or Comment Received with keyword filter `price` -> ChatCoat Reply to answer automatically.

## Compatibility
Tested with n8n Cloud (verified nodes) and self-hosted n8n. Requires a ChatCoat workspace and inbound API key. Webhook delivery needs a public HTTPS n8n URL.

## Support
support@chatcoat.com - https://chatcoat.com

## License
MIT
