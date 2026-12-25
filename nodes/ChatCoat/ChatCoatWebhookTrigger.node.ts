import { createHmac, timingSafeEqual } from 'crypto';
import {
  NodeApiError,
  NodeConnectionTypes,
  type IHookFunctions,
  type INodeType,
  type INodeTypeDescription,
  type IWebhookFunctions,
  type IWebhookResponseData,
  type JsonObject,
} from 'n8n-workflow';

type Row = Record<string, unknown>;

// Filter parameter name -> key sent to ChatCoat in the subscription body.
// Filters are also enforced here when an event arrives, so they work even
// if the backend subscription does not store them yet.
const FILTER_KEYS: Record<string, string> = {
  keyword: 'keyword',
  platform: 'platform',
  campaignId: 'campaign_id',
  productId: 'product_id',
  tag: 'tag',
  sentiment: 'sentiment',
  rating: 'rating',
  status: 'status',
};

function splitValues(value: unknown): string[] {
  return String(value ?? '')
    .split(',')
    .map((v) => v.trim().toLowerCase())
    .filter(Boolean)
    .slice(0, 20);
}

function readFilters(get: (name: string) => unknown): Record<string, string[]> {
  const filters: Record<string, string[]> = {};
  for (const [param, key] of Object.entries(FILTER_KEYS)) {
    let values: string[] = [];
    try {
      values = splitValues(get(param));
    } catch {
      values = [];
    }
    if (values.length) filters[key] = values;
  }
  return filters;
}

function payloadText(payload: Row): string {
  const fields = ['comment_text', 'message_text', 'content', 'title', 'event_name', 'note', 'text'];
  return fields
    .map((f) => payload[f])
    .filter((v): v is string => typeof v === 'string')
    .join(' ')
    .toLowerCase();
}

// All filled filters must match; comma-separated values are alternatives.
function matchesFilters(payload: Row, filters: Record<string, string[]>): boolean {
  for (const [key, values] of Object.entries(filters)) {
    let matched = false;
    if (key === 'keyword') {
      const text = payloadText(payload);
      matched = values.some((v) => text.includes(v));
    } else if (key === 'tag') {
      const tags = [...(Array.isArray(payload.tags) ? payload.tags : []),
        ...(Array.isArray(payload.added) ? payload.added : [])]
        .map((t) => String(t).toLowerCase());
      matched = values.some((v) => tags.includes(v));
    } else if (key === 'rating') {
      const rating = payload.star_rating ?? payload.rating;
      matched = rating !== undefined && values.includes(String(rating));
    } else {
      const field = key === 'platform' ? (payload.platform ?? payload.channel)
        : key === 'product_id' ? (payload.product_id ?? payload.external_id)
        : payload[key];
      matched = field !== undefined && values.includes(String(field).toLowerCase());
    }
    if (!matched) return false;
  }
  return true;
}

async function apiCall(
  ctx: IHookFunctions,
  options: Record<string, unknown>,
): Promise<Row> {
  const credentials = await ctx.getCredentials('chatCoatApi');
  const baseUrl = String(credentials.baseUrl || 'https://api.chatcoat.com').replace(/\/$/, '');
  return ctx.helpers.httpRequestWithAuthentication.call(ctx, 'chatCoatApi', {
    json: true,
    ...options,
    url: `${baseUrl}${String(options.url)}`,
  }) as Promise<Row>;
}

async function findSubscription(
  ctx: IHookFunctions,
  webhookUrl: string,
): Promise<Row | undefined> {
  const status = await apiCall(ctx, { method: 'GET', url: '/api/integrations/n8n/status' });
  const webhooks = Array.isArray(status.webhooks) ? (status.webhooks as Row[]) : [];
  return webhooks.find((w) => w.target_url === webhookUrl && w.is_active !== false);
}

export class ChatCoatWebhookTrigger implements INodeType {
  description: INodeTypeDescription = {
    displayName: 'ChatCoat Webhook Trigger', name: 'chatCoatWebhookTrigger', icon: 'file:chatcoat.svg',
    group: ['trigger'], version: 1, subtitle: '={{$parameter["event"]}}',
    description: 'Starts the workflow in real time on any of 50 ChatCoat events, with optional filters',
    defaults: { name: 'ChatCoat Webhook Trigger' },
    inputs: [], outputs: [NodeConnectionTypes.Main],
    credentials: [{ name: 'chatCoatApi', required: true }],
    webhooks: [
      { name: 'default', httpMethod: 'POST', responseMode: 'onReceived', path: 'chatcoat' },
    ],
    properties: [
      { displayName: 'Event', name: 'event', type: 'options', default: 'lead.created', noDataExpression: true,
        description: 'The ChatCoat event that starts the workflow. The subscription is registered when the workflow is activated and removed when it is deactivated.',
        options: [
          { name: 'Account Connected', value: 'social_account.connected', description: 'Triggers when a social account connected or reconnected' },
          { name: 'Account Disconnected', value: 'social_account.disconnected', description: 'Triggers when a social account was disconnected or removed' },
          { name: 'Agent Resumed', value: 'conversation.agent_resumed', description: 'Triggers when an agent was reactivated for a customer' },
          { name: 'Approval Requested', value: 'approval.requested', description: 'Triggers when a campaign was submitted for review' },
          { name: 'Automation Run Completed', value: 'automation.run_completed', description: 'Triggers when a scheduled run finished, including skipped and failed runs' },
          { name: 'Brand Mention Found', value: 'mention.created', description: 'Triggers when social listening found a mention of a tracked keyword' },
          { name: 'Campaign Approved', value: 'approval.approved', description: 'Triggers when a reviewer approved a campaign' },
          { name: 'Campaign Cancelled', value: 'campaign.cancelled', description: 'Triggers when a campaign was cancelled' },
          { name: 'Campaign Created', value: 'campaign.created', description: 'Triggers when a new campaign was created' },
          { name: 'Campaign Failed', value: 'campaign.failed', description: 'Triggers when publishing finished with failures and no published posts' },
          { name: 'Campaign Partially Published', value: 'campaign.partial', description: 'Triggers when publishing finished with both published and failed posts' },
          { name: 'Campaign Published', value: 'campaign.published', description: 'Triggers when all posts in a campaign were published successfully' },
          { name: 'Campaign Rejected', value: 'approval.rejected', description: 'Triggers when a reviewer rejected a campaign' },
          { name: 'Campaign Updated', value: 'campaign.updated', description: 'Triggers when campaign details, product or schedule changed' },
          { name: 'Comment Classified', value: 'comment.classified', description: 'Triggers when a comment received a new intent or sentiment classification' },
          { name: 'Comment Received', value: 'comment.created', description: 'Triggers when a new comment was detected on a connected account' },
          { name: 'Comment Replied', value: 'comment.replied', description: 'Triggers when a public reply was sent successfully' },
          { name: 'Comment Reply Failed', value: 'comment.reply_failed', description: 'Triggers when a public reply failed and has no automatic retries left' },
          { name: 'Consent Changed', value: 'conversation.consent_changed', description: 'Triggers when a customer opted out or opted back in on a supported channel' },
          { name: 'Custom Automation Event', value: 'automation.custom_event', description: 'Triggers when a named keyword rule matched' },
          { name: 'Direct Message Received', value: 'dm.received', description: 'Triggers when a private message arrived' },
          { name: 'Direct Message Sent', value: 'dm.sent', description: 'Triggers when a private message was sent' },
          { name: 'Feed Sync Failed', value: 'rss.feed.failed', description: 'Triggers when a feed entered an error state' },
          { name: 'Google Review Replied', value: 'review.replied', description: 'Triggers when an owner reply was added or updated' },
          { name: 'Google Review Updated', value: 'review.updated', description: 'Triggers when the reviewer changed their rating or comment' },
          { name: 'Human Handoff Requested', value: 'conversation.handoff_requested', description: 'Triggers when an AI agent paused and requested human help' },
          { name: 'Lead Created', value: 'lead.created', description: 'Triggers when a new lead was captured or created' },
          { name: 'Lead Deleted', value: 'lead.deleted', description: 'Triggers when a lead was removed from ChatCoat' },
          { name: 'Lead Note Added', value: 'lead.note_added', description: 'Triggers when a teammate added a note to a lead' },
          { name: 'Lead Status Changed', value: 'lead.status_changed', description: 'Triggers when a lead moved to another stage, such as qualified or closed' },
          { name: 'Lead Tags Changed', value: 'lead.tags_changed', description: 'Triggers when tags were added to or removed from a lead' },
          { name: 'Lead Updated', value: 'lead.updated', description: 'Triggers when a lead profile, source, campaign or intent changed' },
          { name: 'Message Status Changed', value: 'dm.status_changed', description: 'Triggers when an outgoing WhatsApp message advanced or failed' },
          { name: 'New Conversation', value: 'conversation.created', description: 'Triggers when a new WhatsApp thread was created' },
          { name: 'New Google Review', value: 'review.created', description: 'Triggers when a Google review was first imported into ChatCoat' },
          { name: 'New RSS Article', value: 'rss.item.new', description: 'Triggers when a new article was imported from a feed' },
          { name: 'Performance Threshold Reached', value: 'analytics.threshold_reached', description: 'Triggers when a campaign crossed your lead or comment count threshold' },
          { name: 'Post Cancelled', value: 'post.cancelled', description: 'Triggers when an unpublished post was cancelled' },
          { name: 'Post Created', value: 'post.created', description: 'Triggers when a platform post was added to a campaign' },
          { name: 'Post Deleted', value: 'post.deleted', description: 'Triggers when a published post was removed from the platform' },
          { name: 'Post Failed', value: 'post.failed', description: 'Triggers when publishing failed with no automatic retries left' },
          { name: 'Post Published', value: 'post.published', description: 'Triggers when a post went live on a social network' },
          { name: 'Post Rescheduled', value: 'post.rescheduled', description: 'Triggers when an existing publishing time changed' },
          { name: 'Post Scheduled', value: 'post.scheduled', description: 'Triggers when a post was queued for publishing' },
          { name: 'Post Updated', value: 'post.updated', description: 'Triggers when a post caption or media changed' },
          { name: 'Product Imported', value: 'product.created', description: 'Triggers when a new product was added to the catalog' },
          { name: 'Product Removed', value: 'product.deleted', description: 'Triggers when a product was removed from the catalog' },
          { name: 'Product Updated', value: 'product.updated', description: 'Triggers when product details changed, including price or availability' },
          { name: 'Reconnection Required', value: 'social_account.reconnect_required', description: 'Triggers when a connected account entered an authorization error state' },
          { name: 'Reply Draft Ready', value: 'conversation.draft_ready', description: 'Triggers when a new WhatsApp agent draft is ready for review' },
        ] },
      { displayName: 'Campaign Metric', name: 'thresholdMetric', type: 'options', default: 'leads',
        required: true, noDataExpression: true,
        description: 'Which campaign count is watched. Each campaign is counted separately.',
        displayOptions: { show: { event: ['analytics.threshold_reached'] } },
        options: [
          { name: 'Comments', value: 'comments' },
          { name: 'Leads', value: 'leads' },
        ] },
      { displayName: 'Target Count', name: 'thresholdValue', type: 'number', default: 100,
        required: true, typeOptions: { minValue: 1, maxValue: 1000000 },
        description: 'Trigger when a campaign reaches this many comments or leads',
        displayOptions: { show: { event: ['analytics.threshold_reached'] } } },
      { displayName: 'Keyword Filter', name: 'keyword', type: 'string', default: '',
        placeholder: 'price, discount',
        description: 'Only trigger when the text contains one of these comma-separated keywords. Leave empty for all.',
        displayOptions: { show: { event: [
            'comment.created', 'dm.received', 'mention.created', 'rss.item.new', 'automation.custom_event',
            'lead.note_added',
        ] } } },
      { displayName: 'Platform Filter', name: 'platform', type: 'string', default: '',
        placeholder: 'instagram, facebook',
        description: 'Only trigger for these comma-separated platforms. Leave empty for all.',
        displayOptions: { show: { event: [
            'lead.created', 'lead.updated', 'lead.status_changed', 'lead.tags_changed', 'lead.note_added',
            'lead.deleted', 'comment.created', 'comment.replied', 'comment.classified', 'comment.reply_failed',
            'dm.received', 'dm.sent', 'dm.status_changed', 'conversation.created', 'conversation.consent_changed',
            'conversation.handoff_requested', 'conversation.agent_resumed', 'conversation.draft_ready',
            'post.created', 'post.scheduled', 'post.rescheduled', 'post.published', 'post.failed', 'post.updated',
            'post.cancelled', 'post.deleted', 'review.created', 'review.updated', 'review.replied',
            'mention.created', 'social_account.connected', 'social_account.disconnected',
            'social_account.reconnect_required',
        ] } } },
      { displayName: 'Campaign ID Filter', name: 'campaignId', type: 'string', default: '',
        placeholder: 'campaign_123',
        description: 'Only trigger for these comma-separated campaign IDs. Leave empty for all.',
        displayOptions: { show: { event: [
            'lead.created', 'lead.updated', 'lead.status_changed', 'lead.tags_changed', 'lead.note_added',
            'lead.deleted', 'campaign.created', 'campaign.updated', 'campaign.published', 'campaign.partial',
            'campaign.failed', 'campaign.cancelled', 'post.created', 'post.scheduled', 'post.rescheduled',
            'post.published', 'post.failed', 'post.updated', 'post.cancelled', 'post.deleted', 'approval.requested',
            'approval.approved', 'approval.rejected', 'automation.run_completed', 'automation.custom_event',
            'analytics.threshold_reached',
        ] } } },
      { displayName: 'Product ID Filter', name: 'productId', type: 'string', default: '',
        placeholder: 'product_123',
        description: 'Only trigger for these comma-separated product IDs. Leave empty for all.',
        displayOptions: { show: { event: [
            'product.created', 'product.updated', 'product.deleted',
        ] } } },
      { displayName: 'Tag Filter', name: 'tag', type: 'string', default: '',
        placeholder: 'vip, launch',
        description: 'Only trigger when the lead has one of these comma-separated tags. Leave empty for all.',
        displayOptions: { show: { event: [
            'lead.created', 'lead.updated', 'lead.tags_changed',
        ] } } },
      { displayName: 'Sentiment Filter', name: 'sentiment', type: 'string', default: '',
        placeholder: 'positive, negative',
        description: 'Only trigger for these comma-separated sentiments. Leave empty for all.',
        displayOptions: { show: { event: [
            'comment.classified', 'mention.created',
        ] } } },
      { displayName: 'Rating Filter', name: 'rating', type: 'string', default: '',
        placeholder: '1, 2',
        description: 'Only trigger for these comma-separated star ratings, for example 1, 2 for unhappy reviews. Leave empty for all.',
        displayOptions: { show: { event: [
            'review.created', 'review.updated', 'review.replied',
        ] } } },
      { displayName: 'Status Filter', name: 'status', type: 'string', default: '',
        placeholder: 'qualified, failed',
        description: 'Only trigger for these comma-separated statuses. Leave empty for all.',
        displayOptions: { show: { event: [
            'lead.created', 'lead.status_changed', 'campaign.created', 'campaign.updated', 'campaign.published',
            'campaign.partial', 'campaign.failed', 'campaign.cancelled', 'post.created', 'post.scheduled',
            'post.rescheduled', 'post.published', 'post.failed', 'post.updated', 'post.cancelled', 'post.deleted',
            'dm.status_changed', 'social_account.connected', 'social_account.disconnected',
            'social_account.reconnect_required', 'approval.requested', 'approval.approved', 'approval.rejected',
            'automation.run_completed',
        ] } } },
    ],
  };

  webhookMethods = {
    default: {
      async checkExists(this: IHookFunctions): Promise<boolean> {
        const webhookUrl = this.getNodeWebhookUrl('default');
        const event = String(this.getNodeParameter('event'));
        const staticData = this.getWorkflowStaticData('node') as Row;
        try {
          const existing = await findSubscription(this, webhookUrl);
          if (!existing) return false;
          const events = Array.isArray(existing.events) ? existing.events.map(String) : [];
          if (!events.includes(event) && !events.includes('*')) return false;
          // Adopt the existing subscription. Its signing secret is only
          // returned at creation time, so keep any secret already stored.
          if (staticData.subscriptionId !== existing.id) {
            staticData.subscriptionId = existing.id;
            delete staticData.webhookSecret;
          }
          staticData.subscribedEvent = event;
          staticData.subscribedUrl = webhookUrl;
          return true;
        } catch (error) {
          throw new NodeApiError(this.getNode(), error as JsonObject);
        }
      },

      async create(this: IHookFunctions): Promise<boolean> {
        const webhookUrl = this.getNodeWebhookUrl('default');
        const event = String(this.getNodeParameter('event'));
        const filters = readFilters((name) => this.getNodeParameter(name));
        const body: Row = {
          name: `n8n: ${event}`,
          target_url: webhookUrl,
          events: [event],
        };
        if (Object.keys(filters).length) body.filters = filters;
        if (event === 'analytics.threshold_reached') {
          body.threshold_metric = String(this.getNodeParameter('thresholdMetric'));
          body.threshold_value = Number(this.getNodeParameter('thresholdValue'));
        }
        try {
          // Idempotent per target URL on the backend: re-activating or
          // changing the event updates the same subscription row.
          const created = await apiCall(this, {
            method: 'POST', url: '/api/integrations/n8n/webhook', body,
          });
          const staticData = this.getWorkflowStaticData('node') as Row;
          staticData.subscriptionId = created.id;
          if (typeof created.secret === 'string' && created.secret) {
            staticData.webhookSecret = created.secret;
          }
          staticData.subscribedEvent = event;
          staticData.subscribedUrl = webhookUrl;
          return true;
        } catch (error) {
          throw new NodeApiError(this.getNode(), error as JsonObject);
        }
      },

      async delete(this: IHookFunctions): Promise<boolean> {
        const webhookUrl = this.getNodeWebhookUrl('default');
        const staticData = this.getWorkflowStaticData('node') as Row;
        try {
          let subscriptionId = staticData.subscriptionId as string | undefined;
          if (!subscriptionId) {
            const existing = await findSubscription(this, webhookUrl);
            subscriptionId = existing?.id as string | undefined;
          }
          if (subscriptionId) {
            await apiCall(this, {
              method: 'DELETE',
              url: `/api/integrations/n8n/webhook/${encodeURIComponent(subscriptionId)}`,
            });
          }
        } catch (error) {
          // Already gone (404) is fine; anything else should surface so the
          // user knows events may keep arriving.
          const status = (error as Row)?.httpCode ?? (error as Row)?.statusCode;
          if (String(status) !== '404') {
            throw new NodeApiError(this.getNode(), error as JsonObject);
          }
        }
        delete staticData.subscriptionId;
        delete staticData.webhookSecret;
        delete staticData.subscribedEvent;
        delete staticData.subscribedUrl;
        return true;
      },
    },
  };

  async webhook(this: IWebhookFunctions): Promise<IWebhookResponseData> {
    const body = this.getBodyData() as Row;
    const event = String(this.getNodeParameter('event'));
    const staticData = this.getWorkflowStaticData('node') as Row;

    // Verify the HMAC signature when we hold the subscription secret and
    // n8n exposes the raw request body. The backend signs the exact bytes
    // it sent, so re-serializing the parsed body would not match.
    const secret = staticData.webhookSecret;
    const headers = this.getHeaderData() as Row;
    const signature = headers['x-chatcoat-signature'];
    const rawBody = this.getRequestObject()?.rawBody;
    if (typeof secret === 'string' && secret && typeof signature === 'string' && rawBody) {
      const expected = `sha256=${createHmac('sha256', secret).update(rawBody).digest('hex')}`;
      const given = Buffer.from(signature);
      const wanted = Buffer.from(expected);
      if (given.length !== wanted.length || !timingSafeEqual(given, wanted)) {
        return { webhookResponse: 'Invalid signature', responseCode: 401, workflowData: [[]] };
      }
    }

    if (!body || typeof body !== 'object' || body.event_type !== event) {
      return { workflowData: [[]] };
    }
    const payload = (body.payload ?? {}) as Row;
    const filters = readFilters((name) => this.getNodeParameter(name));
    if (!matchesFilters(payload, filters)) {
      return { workflowData: [[]] };
    }
    if (event === 'analytics.threshold_reached' && payload.metric !== undefined) {
      const metric = String(this.getNodeParameter('thresholdMetric'));
      if (String(payload.metric) !== metric) return { workflowData: [[]] };
    }
    return { workflowData: [this.helpers.returnJsonArray([body] as never)] };
  }
}
