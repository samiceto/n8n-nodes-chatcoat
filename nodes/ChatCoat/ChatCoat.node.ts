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
  cancelCampaign: 'campaign', createCampaign: 'campaign', deleteCampaign: 'campaign', getCampaign: 'campaign',
  getCampaigns: 'campaign', publishCampaign: 'campaign', requestApproval: 'campaign', scheduleCampaign: 'campaign',
  getChannels: 'channel',
  getComments: 'comment', replyComment: 'comment', privateDm: 'comment',
  getMessages: 'directMessage', sendMessage: 'directMessage',
  addLeadTag: 'lead', createLead: 'lead', deleteLead: 'lead', getLead: 'lead', getLeads: 'lead',
  removeLeadTag: 'lead', searchLeads: 'lead', updateLead: 'lead',
  deleteMedia: 'media', getMedia: 'media',
  cancelPost: 'post', createPost: 'post', deletePost: 'post', getPost: 'post', getPosts: 'post',
  retryPost: 'post', updatePost: 'post',
  getRssItems: 'rss',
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
          { name: 'Channel', value: 'channel' },
          { name: 'Comment', value: 'comment' },
          { name: 'Direct Message', value: 'directMessage' },
          { name: 'Lead', value: 'lead' },
          { name: 'Media', value: 'media' },
          { name: 'Post', value: 'post' },
          { name: 'RSS', value: 'rss' },
        ] },
      { displayName: 'Operation', name: 'operation', type: 'options', default: 'createCampaign', noDataExpression: true,
        displayOptions: { show: { resource: ['campaign'] } },
        options: [
          { name: 'Cancel', value: 'cancelCampaign', action: 'Cancel a scheduled campaign' },
          { name: 'Create', value: 'createCampaign', action: 'Create a campaign' },
          { name: 'Delete', value: 'deleteCampaign', action: 'Delete a campaign' },
          { name: 'Get', value: 'getCampaign', action: 'Get a campaign' },
          { name: 'Get Many', value: 'getCampaigns', action: 'Get many campaigns' },
          { name: 'Publish Now', value: 'publishCampaign', action: 'Publish a campaign now' },
          { name: 'Request Approval', value: 'requestApproval', action: 'Request approval for a campaign' },
          { name: 'Schedule', value: 'scheduleCampaign', action: 'Schedule a campaign' },
        ] },
      { displayName: 'Operation', name: 'operation', type: 'options', default: 'getChannels', noDataExpression: true,
        displayOptions: { show: { resource: ['channel'] } },
        options: [
          { name: 'Get Many', value: 'getChannels', action: 'Get many connected channels' },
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
          { name: 'Add Tag', value: 'addLeadTag', action: 'Add a tag to a lead' },
          { name: 'Create', value: 'createLead', action: 'Create a lead' },
          { name: 'Delete', value: 'deleteLead', action: 'Delete a lead' },
          { name: 'Get', value: 'getLead', action: 'Get a lead' },
          { name: 'Get Many', value: 'getLeads', action: 'Get many leads' },
          { name: 'Remove Tag', value: 'removeLeadTag', action: 'Remove a tag from a lead' },
          { name: 'Search', value: 'searchLeads', action: 'Search leads by platform, status or intent' },
          { name: 'Update', value: 'updateLead', action: 'Update a lead' },
        ] },
      { displayName: 'Operation', name: 'operation', type: 'options', default: 'getMedia', noDataExpression: true,
        displayOptions: { show: { resource: ['media'] } },
        options: [
          { name: 'Delete', value: 'deleteMedia', action: 'Delete a media asset' },
          { name: 'Get Many', value: 'getMedia', action: 'Get many media assets' },
        ] },
      { displayName: 'Operation', name: 'operation', type: 'options', default: 'createPost', noDataExpression: true,
        displayOptions: { show: { resource: ['post'] } },
        options: [
          { name: 'Cancel Scheduled', value: 'cancelPost', action: 'Cancel a scheduled post' },
          { name: 'Create', value: 'createPost', action: 'Create a post on one channel' },
          { name: 'Delete Published', value: 'deletePost', action: 'Delete a published post from its platform' },
          { name: 'Get', value: 'getPost', action: 'Get a post' },
          { name: 'Get Many', value: 'getPosts', action: 'Get many posts' },
          { name: 'Retry Failed', value: 'retryPost', action: 'Retry a failed post' },
          { name: 'Update', value: 'updatePost', action: 'Update a draft, scheduled or failed post' },
        ] },
      { displayName: 'Operation', name: 'operation', type: 'options', default: 'getRssItems', noDataExpression: true,
        displayOptions: { show: { resource: ['rss'] } },
        options: [
          { name: 'Get Many', value: 'getRssItems', action: 'Get many RSS items' },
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
        displayOptions: show('getLeads', 'searchLeads', 'getComments', 'getMessages', 'getCampaigns', 'getMedia', 'getRssItems') },
      { displayName: 'Comment ID', name: 'commentId', type: 'string', default: '', required: true,
        description: 'ChatCoat comment ID, for example from the New Comment trigger',
        displayOptions: show('replyComment', 'privateDm') },
      { displayName: 'Lead ID', name: 'leadId', type: 'string', default: '', required: true,
        description: 'ChatCoat lead ID of the DM thread (Facebook or Instagram)',
        displayOptions: show('sendMessage', 'getLead', 'deleteLead', 'updateLead', 'addLeadTag', 'removeLeadTag') },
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
        displayOptions: show('deletePost', 'retryPost', 'cancelPost', 'getPost', 'updatePost') },
      { displayName: 'Campaign ID', name: 'campaignId', type: 'string', default: '', required: true,
        displayOptions: show('publishCampaign', 'deleteCampaign', 'getCampaign', 'cancelCampaign', 'requestApproval', 'scheduleCampaign') },
      { displayName: 'Lead Status', name: 'leadStatus', type: 'string', default: '', required: true,
        description: 'New lead status, for example contacted or converted. Leave empty to keep.',
        displayOptions: show('updateLead', 'searchLeads') },
      { displayName: 'Lead Tags', name: 'leadTags', type: 'string', default: '', required: true,
        description: 'Comma-separated tags. For update this replaces all tags; leave empty to keep.',
        displayOptions: show('updateLead') },
      { displayName: 'Tag', name: 'tag', type: 'string', default: '', required: true,
        displayOptions: show('addLeadTag', 'removeLeadTag') },
      { displayName: 'Lead Notes', name: 'leadNotes', type: 'string', default: '', required: true,
        description: 'Leave empty to keep existing notes',
        displayOptions: show('updateLead') },
      { displayName: 'Search Platform', name: 'searchPlatform', type: 'string', default: '', required: true,
        description: 'Platform filter, for example facebook. Leave empty for all.',
        displayOptions: show('searchLeads') },
      { displayName: 'Search Intent', name: 'searchIntent', type: 'string', default: '', required: true,
        description: 'Intent filter. Leave empty for all.',
        displayOptions: show('searchLeads') },
      { displayName: 'Client Email', name: 'clientEmail', type: 'string', default: '', required: true,
        description: 'Email to send the approval link to. Leave empty to only get the link.',
        displayOptions: show('requestApproval') },
      { displayName: 'Scheduled At', name: 'scheduledAt', type: 'string', default: '', required: true,
        description: 'Future date and time in ISO format, for example 2026-12-25T10:00:00Z',
        displayOptions: show('scheduleCampaign', 'updatePost') },
      { displayName: 'New Caption', name: 'newCaption', type: 'string', default: '', required: true,
        description: 'Leave empty to keep the caption',
        displayOptions: show('updatePost') },
      { displayName: 'Media ID', name: 'mediaId', type: 'string', default: '', required: true,
        displayOptions: show('deleteMedia') },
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
          case 'getLead':
            result = await call({ method: 'GET',
              url: `${baseUrl}/api/leads/${encodeURIComponent(String(param('leadId')))}` });
            break;
          case 'deleteLead':
            result = await call({ method: 'DELETE',
              url: `${baseUrl}/api/leads/${encodeURIComponent(String(param('leadId')))}` });
            break;
          case 'updateLead': {
            const tags = String(param('leadTags') || '').split(',').map((t) => t.trim()).filter(Boolean);
            result = await call({ method: 'PATCH',
              url: `${baseUrl}/api/leads/${encodeURIComponent(String(param('leadId')))}`,
              body: {
                status: param('leadStatus') || undefined,
                tags: tags.length ? tags : undefined,
                notes: param('leadNotes') || undefined,
              } });
            break;
          }
          case 'addLeadTag':
          case 'removeLeadTag': {
            const lead = (await call({ method: 'GET',
              url: `${baseUrl}/api/leads/${encodeURIComponent(String(param('leadId')))}` })) as { tags?: string[] };
            const current = Array.isArray(lead?.tags) ? lead.tags : [];
            const tag = String(param('tag'));
            const tags = operation === 'addLeadTag'
              ? [...new Set([...current, tag])]
              : current.filter((t) => t !== tag);
            result = await call({ method: 'PATCH',
              url: `${baseUrl}/api/leads/${encodeURIComponent(String(param('leadId')))}`,
              body: { tags } });
            break;
          }
          case 'searchLeads':
            result = await call({ method: 'GET', url: `${baseUrl}/api/leads`, qs: {
              limit: param('limit'),
              platform: param('searchPlatform') || undefined,
              status: param('leadStatus') || undefined,
              intent: param('searchIntent') || undefined,
            } });
            break;
          case 'getChannels':
            result = await call({ method: 'GET', url: `${baseUrl}/api/connections/health` });
            break;
          case 'getCampaign':
            result = await call({ method: 'GET',
              url: `${baseUrl}/api/campaigns/${encodeURIComponent(String(param('campaignId')))}` });
            break;
          case 'cancelCampaign':
            result = await call({ method: 'POST',
              url: `${baseUrl}/api/campaigns/${encodeURIComponent(String(param('campaignId')))}/cancel` });
            break;
          case 'requestApproval':
            result = await call({ method: 'POST',
              url: `${baseUrl}/api/campaigns/${encodeURIComponent(String(param('campaignId')))}/request-approval`,
              body: { client_email: param('clientEmail') || undefined } });
            break;
          case 'scheduleCampaign':
            result = await call({ method: 'POST',
              url: `${baseUrl}/api/campaigns/${encodeURIComponent(String(param('campaignId')))}/schedule`,
              body: { scheduled_publish_at: param('scheduledAt') } });
            break;
          case 'cancelPost':
            result = await call({ method: 'POST',
              url: `${baseUrl}/api/campaigns/posts/${encodeURIComponent(String(param('postId')))}/cancel` });
            break;
          case 'getPost': {
            const posts = (await call({ method: 'GET', url: `${baseUrl}/api/calendar/posts`,
              qs: { limit: 1000 } })) as Array<{ id: string }>;
            result = (Array.isArray(posts) ? posts : []).filter((r) => String(r.id) === String(param('postId')));
            break;
          }
          case 'updatePost':
            result = await call({ method: 'PATCH',
              url: `${baseUrl}/api/campaigns/posts/${encodeURIComponent(String(param('postId')))}`,
              body: {
                caption: param('newCaption') || undefined,
                scheduled_publish_at: param('scheduledAt') || undefined,
              } });
            break;
          case 'getMedia':
            result = await call({ method: 'GET', url: `${baseUrl}/api/media`, qs: { limit: param('limit') } });
            break;
          case 'deleteMedia':
            result = await call({ method: 'DELETE',
              url: `${baseUrl}/api/media/${encodeURIComponent(String(param('mediaId')))}` });
            break;
          case 'getRssItems':
            result = await call({ method: 'GET', url: `${baseUrl}/api/rss/items`, qs: { limit: param('limit') } });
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
