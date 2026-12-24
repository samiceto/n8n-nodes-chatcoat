import {
  NodeApiError,
  NodeConnectionTypes,
  type IExecuteFunctions,
  type INodeType,
  type INodeTypeDescription,
  type INodeExecutionData,
  type JsonObject,
} from 'n8n-workflow';

const PLATFORMS = [
  'facebook', 'instagram', 'threads', 'tiktok', 'linkedin', 'youtube',
  'google_business', 'pinterest', 'x', 'telegram', 'discord', 'bluesky', 'wordpress',
].map((p) => ({ name: p, value: p }));

const show = (...ops: string[]) => ({ show: { operation: ops } });

export class ChatCoat implements INodeType {
  description: INodeTypeDescription = {
    displayName: 'ChatCoat', name: 'chatCoat', icon: 'file:chatcoat.svg',
    group: ['transform'], version: 1, subtitle: '={{$parameter["operation"]}}',
    description: 'Leads, comments, DMs, posts and campaigns in ChatCoat',
    defaults: { name: 'ChatCoat' },
    inputs: [NodeConnectionTypes.Main], outputs: [NodeConnectionTypes.Main],
    usableAsTool: true,
    credentials: [{ name: 'chatCoatApi', required: true }],
    properties: [
      { displayName: 'Operation', name: 'operation', type: 'options', default: 'createLead', noDataExpression: true,
        options: [
          { name: 'Create Lead', value: 'createLead', action: 'Create a lead' },
          { name: 'Get Leads', value: 'getLeads', action: 'Get leads' },
          { name: 'Get Comments', value: 'getComments', action: 'Get comments' },
          { name: 'Reply to Comment', value: 'replyComment', action: 'Reply to a comment publicly' },
          { name: 'Send Private DM to Commenter', value: 'privateDm', action: 'Send a private DM to a commenter' },
          { name: 'Get Direct Messages', value: 'getMessages', action: 'Get Facebook and Instagram direct messages' },
          { name: 'Send Direct Message', value: 'sendMessage', action: 'Send a direct message in a lead thread' },
          { name: 'Get Posts', value: 'getPosts', action: 'Get posts' },
          { name: 'Create Post', value: 'createPost', action: 'Create a post on one channel' },
          { name: 'Delete Published Post', value: 'deletePost', action: 'Delete a published post from its platform' },
          { name: 'Retry Failed Post', value: 'retryPost', action: 'Retry a failed post' },
          { name: 'Get Campaigns', value: 'getCampaigns', action: 'Get campaigns' },
          { name: 'Create Campaign', value: 'createCampaign', action: 'Create a campaign' },
          { name: 'Publish Campaign Now', value: 'publishCampaign', action: 'Publish a campaign now' },
          { name: 'Delete Campaign', value: 'deleteCampaign', action: 'Delete a campaign record' },
        ] },
      { displayName: 'Platform', name: 'platform', type: 'options', default: 'instagram', required: true,
        options: PLATFORMS, displayOptions: show('createLead', 'createPost', 'createCampaign') },
      { displayName: 'Username', name: 'username', type: 'string', default: '', required: true,
        displayOptions: show('createLead') },
      { displayName: 'Source Comment Text', name: 'sourceCommentText', type: 'string', default: '', required: true,
        displayOptions: show('createLead') },
      { displayName: 'Intent', name: 'intent', type: 'string', default: '', required: true,
        displayOptions: show('createLead') },
      { displayName: 'Limit', name: 'limit', type: 'number', default: 50, required: true,
        description: 'Max number of results to return',
        typeOptions: { minValue: 1 },
        displayOptions: show('getLeads', 'getComments', 'getMessages', 'getCampaigns') },
      { displayName: 'Comment ID', name: 'commentId', type: 'string', default: '', required: true,
        description: 'ChatCoat comment ID, for example from the New Comment trigger',
        displayOptions: show('replyComment', 'privateDm') },
      { displayName: 'Lead ID', name: 'leadId', type: 'string', default: '', required: true,
        description: 'ChatCoat lead ID of the DM thread (Facebook or Instagram)',
        displayOptions: show('sendMessage') },
      { displayName: 'Message Text', name: 'messageText', type: 'string', default: '', required: true,
        displayOptions: show('replyComment', 'privateDm', 'sendMessage') },
      { displayName: 'Post Status', name: 'postStatus', type: 'options', default: 'all', required: true,
        options: [
          { name: 'All', value: 'all' },
          { name: 'Draft', value: 'draft' },
          { name: 'Scheduled', value: 'scheduled' },
          { name: 'Published', value: 'published' },
          { name: 'Failed', value: 'failed' },
        ],
        displayOptions: show('getPosts') },
      { displayName: 'Campaign Name', name: 'campaignName', type: 'string', default: '', required: true,
        displayOptions: show('createPost', 'createCampaign') },
      { displayName: 'Caption', name: 'caption', type: 'string', default: '', required: true,
        displayOptions: show('createPost', 'createCampaign') },
      { displayName: 'Publish Now', name: 'publishNow', type: 'boolean', default: false, required: true,
        description: 'Whether to publish immediately instead of saving a draft',
        displayOptions: show('createPost', 'createCampaign') },
      { displayName: 'Post ID', name: 'postId', type: 'string', default: '', required: true,
        description: 'ChatCoat post ID, for example from Get Posts or the Post Published trigger',
        displayOptions: show('deletePost', 'retryPost') },
      { displayName: 'Campaign ID', name: 'campaignId', type: 'string', default: '', required: true,
        displayOptions: show('publishCampaign', 'deleteCampaign') },
    ],
  };

  async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
    const credentials = await this.getCredentials('chatCoatApi');
    const baseUrl = String(credentials.baseUrl || 'https://api.chatcoat.com').replace(/\/$/, '');
    const operation = this.getNodeParameter('operation', 0) as string;
    const items = this.getInputData();
    const out: INodeExecutionData[] = [];
    const call = (options: Record<string, unknown>) =>
      this.helpers.httpRequestWithAuthentication.call(this, 'chatCoatApi', { json: true, ...options });
    for (let i = 0; i < items.length; i++) {
      try {
        const param = (name: string) => this.getNodeParameter(name, i);
        let result: unknown;
        switch (operation) {
          case 'createLead':
            result = await call({ method: 'POST', url: `${baseUrl}/api/leads`, body: {
              platform: param('platform'),
              username: param('username') || undefined,
              source_comment_text: param('sourceCommentText') || undefined,
              intent: param('intent') || undefined,
            } });
            break;
          case 'getLeads':
            result = await call({ method: 'GET', url: `${baseUrl}/api/leads`, qs: { limit: param('limit') } });
            break;
          case 'getComments':
            result = await call({ method: 'GET', url: `${baseUrl}/api/comments`, qs: { limit: param('limit') } });
            break;
          case 'replyComment':
            result = await call({ method: 'POST',
              url: `${baseUrl}/api/comments/${encodeURIComponent(String(param('commentId')))}/reply`,
              body: { message_text: param('messageText') } });
            break;
          case 'privateDm':
            result = await call({ method: 'POST',
              url: `${baseUrl}/api/comments/${encodeURIComponent(String(param('commentId')))}/private-dm`,
              body: { message_text: param('messageText') } });
            break;
          case 'getMessages':
            result = await call({ method: 'GET', url: `${baseUrl}/api/meta/messages`, qs: { limit: param('limit') } });
            break;
          case 'sendMessage':
            result = await call({ method: 'POST', url: `${baseUrl}/api/meta/messages`,
              body: { lead_id: param('leadId'), message_text: param('messageText') } });
            break;
          case 'getPosts': {
            const status = String(param('postStatus'));
            result = await call({ method: 'GET', url: `${baseUrl}/api/calendar/posts`,
              qs: status === 'all' ? { limit: 1000 } : { status, limit: 1000 } });
            break;
          }
          case 'createPost':
          case 'createCampaign': {
            result = await call({ method: 'POST', url: `${baseUrl}/api/campaigns`, body: {
              name: param('campaignName'),
              posts: [{ platform: param('platform'), caption: param('caption') }],
            } });
            if (param('publishNow') && result && typeof result === 'object' && 'id' in result) {
              result = await call({ method: 'POST',
                url: `${baseUrl}/api/campaigns/${encodeURIComponent(String((result as { id: unknown }).id))}/publish-now` });
            }
            break;
          }
          case 'deletePost':
            result = await call({ method: 'POST',
              url: `${baseUrl}/api/campaigns/posts/${encodeURIComponent(String(param('postId')))}/delete-now` });
            break;
          case 'retryPost':
            result = await call({ method: 'POST',
              url: `${baseUrl}/api/campaigns/posts/${encodeURIComponent(String(param('postId')))}/retry` });
            break;
          case 'getCampaigns':
            result = await call({ method: 'GET', url: `${baseUrl}/api/campaigns`, qs: { limit: param('limit') } });
            break;
          case 'publishCampaign':
            result = await call({ method: 'POST',
              url: `${baseUrl}/api/campaigns/${encodeURIComponent(String(param('campaignId')))}/publish-now` });
            break;
          case 'deleteCampaign':
            result = await call({ method: 'DELETE',
              url: `${baseUrl}/api/campaigns/${encodeURIComponent(String(param('campaignId')))}` });
            break;
          default:
            throw new Error(`Unsupported operation: ${operation}`);
        }
        const rows = Array.isArray(result) ? result : [result];
        out.push(
          ...this.helpers.returnJsonArray(rows as never).map((item) => ({
            ...item,
            pairedItem: { item: i },
          })),
        );
      } catch (error) {
        if (this.continueOnFail()) {
          out.push({ json: { error: String(error) }, pairedItem: { item: i } });
          continue;
        }
        throw new NodeApiError(this.getNode(), error as JsonObject);
      }
    }
    return [out];
  }
}
