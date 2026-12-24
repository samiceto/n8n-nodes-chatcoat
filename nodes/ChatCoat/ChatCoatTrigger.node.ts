import {
  NodeConnectionTypes,
  type IPollFunctions,
  type INodeType,
  type INodeTypeDescription,
  type INodeExecutionData,
} from 'n8n-workflow';

export class ChatCoatTrigger implements INodeType {
  description: INodeTypeDescription = {
    displayName: 'ChatCoat Trigger', name: 'chatCoatTrigger', icon: 'file:chatcoat.svg',
    group: ['trigger'], version: 1, subtitle: '={{$parameter["event"]}}',
    description: 'Starts the workflow when a new lead is captured in ChatCoat',
    defaults: { name: 'ChatCoat Trigger' }, polling: true,
    inputs: [], outputs: [NodeConnectionTypes.Main],
    credentials: [{ name: 'chatCoatApi', required: true }],
    properties: [
      { displayName: 'Event', name: 'event', type: 'options', default: 'leadCreated',
        options: [{ name: 'New Lead', value: 'leadCreated', description: 'Triggers when a new lead is captured' }] },
    ],
  };

  async poll(this: IPollFunctions): Promise<INodeExecutionData[][] | null> {
    const credentials = await this.getCredentials('chatCoatApi');
    const baseUrl = String(credentials.baseUrl || 'https://api.chatcoat.com').replace(/\/$/, '');
    const leads = (await this.helpers.httpRequestWithAuthentication.call(this, 'chatCoatApi', {
      method: 'GET', url: `${baseUrl}/api/leads`, json: true,
    })) as Array<Record<string, unknown>>;
    if (!Array.isArray(leads) || leads.length === 0) return null;
    const staticData = this.getWorkflowStaticData('node') as { lastLeadId?: string; seenIds?: string[] };
    if (this.getMode() === 'manual') {
      return [this.helpers.returnJsonArray(leads.slice(0, 1) as never)];
    }
    const seen = new Set(staticData.seenIds ?? []);
    if (!staticData.lastLeadId && seen.size === 0) {
      // First poll seeds dedupe so existing leads do not fire.
      staticData.seenIds = leads.map((l) => String(l.id)).slice(0, 200);
      staticData.lastLeadId = String(leads[0].id);
      return null;
    }
    const fresh = leads.filter((l) => !seen.has(String(l.id)));
    if (fresh.length === 0) return null;
    staticData.seenIds = [...fresh.map((l) => String(l.id)), ...seen].slice(0, 200);
    staticData.lastLeadId = String(fresh[0].id);
    return [this.helpers.returnJsonArray(fresh as never)];
  }
}
