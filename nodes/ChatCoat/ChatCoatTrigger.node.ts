import {
  NodeConnectionTypes,
  type IPollFunctions,
  type INodeType,
  type INodeTypeDescription,
  type INodeExecutionData,
} from 'n8n-workflow';

type Row = Record<string, unknown>;

const EVENT_ENDPOINTS: Record<string, { path: string; qs?: Record<string, unknown>; filter?: (r: Row) => boolean }> = {
  leadCreated: { path: '/api/leads' },
  commentCreated: { path: '/api/comments', qs: { limit: 100 } },
  dmReceived: {
    path: '/api/meta/messages',
    qs: { limit: 100 },
    filter: (r) => r.direction === 'inbound',
  },
  postPublished: { path: '/api/calendar/posts', qs: { status: 'published', limit: 1000 } },
  postFailed: { path: '/api/calendar/posts', qs: { status: 'failed', limit: 1000 } },
  campaignCreated: { path: '/api/campaigns', qs: { limit: 100 } },
};

export class ChatCoatTrigger implements INodeType {
  description: INodeTypeDescription = {
    displayName: 'ChatCoat Trigger', name: 'chatCoatTrigger', icon: 'file:chatcoat.svg',
    group: ['trigger'], version: 1, subtitle: '={{$parameter["event"]}}',
    description: 'Starts the workflow on ChatCoat leads, comments, DMs, posts and campaigns',
    defaults: { name: 'ChatCoat Trigger' }, polling: true,
    inputs: [], outputs: [NodeConnectionTypes.Main],
    credentials: [{ name: 'chatCoatApi', required: true }],
    properties: [
      { displayName: 'Event', name: 'event', type: 'options', default: 'leadCreated', noDataExpression: true,
        options: [
          { name: 'Campaign Created', value: 'campaignCreated', description: 'Triggers when a campaign is created' },
          { name: 'New Comment', value: 'commentCreated', description: 'Triggers when a new comment arrives on a post' },
          { name: 'New Direct Message', value: 'dmReceived', description: 'Triggers when a Facebook or Instagram direct message is received' },
          { name: 'New Lead', value: 'leadCreated', description: 'Triggers when a new lead is captured' },
          { name: 'Post Failed', value: 'postFailed', description: 'Triggers when a post fails to publish' },
          { name: 'Post Published', value: 'postPublished', description: 'Triggers when a post is published' },
        ] },
    ],
  };

  async poll(this: IPollFunctions): Promise<INodeExecutionData[][] | null> {
    const credentials = await this.getCredentials('chatCoatApi');
    const baseUrl = String(credentials.baseUrl || 'https://api.chatcoat.com').replace(/\/$/, '');
    const event = String(this.getNodeParameter('event'));
    const endpoint = EVENT_ENDPOINTS[event] ?? EVENT_ENDPOINTS.leadCreated;
    const rows = (await this.helpers.httpRequestWithAuthentication.call(this, 'chatCoatApi', {
      method: 'GET', url: `${baseUrl}${endpoint.path}`, json: true, qs: endpoint.qs,
    })) as Row[];
    if (!Array.isArray(rows)) return null;
    const items = endpoint.filter ? rows.filter(endpoint.filter) : rows;
    if (items.length === 0) return null;
    if (this.getMode() === 'manual') {
      return [this.helpers.returnJsonArray(items.slice(0, 1) as never)];
    }
    const staticData = this.getWorkflowStaticData('node') as {
      seenIds?: string[];
      seenByEvent?: Record<string, string[]>;
    };
    staticData.seenByEvent = staticData.seenByEvent ?? {};
    // Migrate pre-expansion lead dedupe state.
    if (event === 'leadCreated' && !staticData.seenByEvent[event] && staticData.seenIds) {
      staticData.seenByEvent[event] = staticData.seenIds;
    }
    const seenList = staticData.seenByEvent[event];
    if (!seenList) {
      // First poll seeds dedupe so existing records do not fire.
      staticData.seenByEvent[event] = items.map((r) => String(r.id)).slice(0, 500);
      return null;
    }
    const seen = new Set(seenList);
    const fresh = items.filter((r) => !seen.has(String(r.id)));
    if (fresh.length === 0) return null;
    staticData.seenByEvent[event] = [...fresh.map((r) => String(r.id)), ...seen].slice(0, 500);
    return [this.helpers.returnJsonArray(fresh as never)];
  }
}
