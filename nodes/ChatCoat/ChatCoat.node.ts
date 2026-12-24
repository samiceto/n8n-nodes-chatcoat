import {
  NodeApiError,
  NodeConnectionTypes,
  type IExecuteFunctions,
  type INodeType,
  type INodeTypeDescription,
  type INodeExecutionData,
  type JsonObject,
} from 'n8n-workflow';

export class ChatCoat implements INodeType {
  description: INodeTypeDescription = {
    displayName: 'ChatCoat', name: 'chatCoat', icon: 'file:chatcoat.svg',
    group: ['transform'], version: 1, subtitle: '={{$parameter["operation"]}}',
    description: 'Create and list leads in ChatCoat',
    defaults: { name: 'ChatCoat' },
    inputs: [NodeConnectionTypes.Main], outputs: [NodeConnectionTypes.Main],
    usableAsTool: true,
    credentials: [{ name: 'chatCoatApi', required: true }],
    properties: [
      { displayName: 'Operation', name: 'operation', type: 'options', default: 'createLead', noDataExpression: true,
        options: [
          { name: 'Create Lead', value: 'createLead', action: 'Create a lead' },
          { name: 'Get Leads', value: 'getLeads', action: 'Get leads' },
        ] },
      { displayName: 'Platform', name: 'platform', type: 'string', default: 'instagram', required: true,
        displayOptions: { show: { operation: ['createLead'] } } },
      { displayName: 'Username', name: 'username', type: 'string', default: '',
        displayOptions: { show: { operation: ['createLead'] } } },
      { displayName: 'Source Comment Text', name: 'sourceCommentText', type: 'string', default: '',
        displayOptions: { show: { operation: ['createLead'] } } },
      { displayName: 'Intent', name: 'intent', type: 'string', default: '',
        displayOptions: { show: { operation: ['createLead'] } } },
      { displayName: 'Limit', name: 'limit', type: 'number', default: 50,
        description: 'Max number of results to return',
        typeOptions: { minValue: 1 },
        displayOptions: { show: { operation: ['getLeads'] } } },
    ],
  };

  async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
    const credentials = await this.getCredentials('chatCoatApi');
    const baseUrl = String(credentials.baseUrl || 'https://api.chatcoat.com').replace(/\/$/, '');
    const operation = this.getNodeParameter('operation', 0) as string;
    const items = this.getInputData();
    const out: INodeExecutionData[] = [];
    for (let i = 0; i < items.length; i++) {
      try {
        let result: unknown;
        if (operation === 'createLead') {
          result = await this.helpers.httpRequestWithAuthentication.call(this, 'chatCoatApi', {
            method: 'POST', url: `${baseUrl}/api/leads`, json: true,
            body: {
              platform: this.getNodeParameter('platform', i),
              username: this.getNodeParameter('username', i) || undefined,
              source_comment_text: this.getNodeParameter('sourceCommentText', i) || undefined,
              intent: this.getNodeParameter('intent', i) || undefined,
            },
          });
        } else {
          const limit = this.getNodeParameter('limit', i) as number;
          result = await this.helpers.httpRequestWithAuthentication.call(this, 'chatCoatApi', {
            method: 'GET', url: `${baseUrl}/api/leads`, json: true, qs: { limit },
          });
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
