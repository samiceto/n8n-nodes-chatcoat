import {
  NodeApiError,
  NodeOperationError,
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

const OP_RESOURCE: Record<string, string> = {
  createCampaign: 'campaign', deleteCampaign: 'campaign', getCampaigns: 'campaign', publishCampaign: 'campaign',
  getComments: 'comment', replyComment: 'comment', privateDm: 'comment',
  getMessages: 'directMessage', sendMessage: 'directMessage',
  createLead: 'lead', getLeads: 'lead',
  createPost: 'post', deletePost: 'post', getPosts: 'post', retryPost: 'post',
};
const show = (...ops: string[]) => ({
  show: { resource: [...new Set(ops.map((op) => OP_RESOURCE[op]))], operation: ops },
});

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
      { displayName: 'Resource', name: 'resource', type: 'options', default: 'lead', noDataExpression: true,
        options: [
          { name: 'Campaign', value: 'campaign' },
          { name: 'Comment', value: 'comment' },
          { name: 'Direct Message', value: 'directMessage' },
          { name: 'Lead', value: 'lead' },
          { name: 'Post', value: 'post' },
        ] },
      { displayName: 'Operation', name: 'operation', type: 'options', default: 'createCampaign', noDataExpression: true,
        displayOptions: { show: { resource: ['campaign'] } },
        options: [
          { name: 'Create', value: 'createCampaign', action: 'Create a campaign' },
          { name: 'Delete', value: 'deleteCampaign', action: 'Delete a campaign' },
          { name: 'Get Many', value: 'getCampaigns', action: 'Get many campaigns' },
          { name: 'Publish Now', value: 'publishCampaign', action: 'Publish a campaign now' },
        ] },
      { displayName: 'Operation', name: 'operation', type: 'options', default: 'getComments', noDataExpression: true,
        displayOptions: { show: { resource: ['comment'] } },
        options: [
          { name: 'Get Many', value: 'getComments', action: 'Get many comments' },
          { name: 'Reply', value: 'replyComment', action: 'Reply to a comment publicly' },
          { name: 'Send Private Direct Message', value: 'privateDm', action: 'Send a private direct message to a commenter' },
        ] },
      { displayName: 'Operation', name: 'operation', type: 'options', default: 'getMessages', noDataExpression: true,
        displayOptions: { show: { resource: ['directMessage'] } },
        options: [
          { name: 'Get Many', value: 'getMessages', action: 'Get many direct messages' },
          { name: 'Send', value: 'sendMessage', action: 'Send a direct message in a lead thread' },
        ] },
      { displayName: 'Operation', name: 'operation', type: 'options', default: 'createLead', noDataExpression: true,
        displayOptions: { show: { resource: ['lead'] } },
        options: [
          { name: 'Create', value: 'createLead', action: 'Create a lead' },
          { name: 'Get Many', value: 'getLeads', action: 'Get many leads' },
        ] },
      { displayName: 'Operation', name: 'operation', type: 'options', default: 'createPost', noDataExpression: true,
        displayOptions: { show: { resource: ['post'] } },
        options: [
          { name: 'Create', value: 'createPost', action: 'Create a post on one channel' },
          { name: 'Delete Published', value: 'deletePost', action: 'Delete a published post from its platform' },
          { name: 'Get Many', value: 'getPosts', action: 'Get many posts' },
          { name: 'Retry Failed', value: 'retryPost', action: 'Retry a failed post' },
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
          { name: 'Failed', value: 'failed' },
          { name: 'Published', value: 'published' },
          { name: 'Scheduled', value: 'scheduled' },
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
            throw new NodeOperationError(this.getNode(), `Unsupported operation: ${operation}`);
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
        if (error instanceof NodeOperationError) throw new NodeOperationError(this.getNode(), error.message);
        throw new NodeApiError(this.getNode(), error as JsonObject);
      }
    }
    return [out];
  }
}
