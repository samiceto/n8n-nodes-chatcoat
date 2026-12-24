# n8n demo video script (under 5 min, no cuts)

Prep before recording: self-hosted n8n open, ChatCoat API key ready to paste (Tools -> n8n -> Generate New Key), node NOT installed yet.

1. Say: "This is the ChatCoat community node for n8n."
2. Settings -> Community Nodes -> Install -> type n8n-nodes-chatcoat -> agree -> Install. Show installed v0.2.2.
3. New workflow -> add ChatCoat Trigger (New Lead) and ChatCoat node.
4. Open ChatCoat node -> Create new credential -> paste API key -> Save. Show credential test success.
5. Operation Get Leads -> Execute step -> show leads output.
6. Operation Create Lead -> fill username "n8n demo lead" -> Execute -> show created lead.
7. Trigger node: select credential, Execute step / poll -> show leads output.
8. Optional AI agent tool: add AI Agent node, attach ChatCoat as tool, run one action.
9. Say: "ChatCoat node connects leads between ChatCoat and n8n workflows." Stop.
