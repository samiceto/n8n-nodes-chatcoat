import type { ICredentialType, INodeProperties } from 'n8n-workflow';
export class ChatCoatApi implements ICredentialType {
  name = 'chatCoatApi';
  displayName = 'ChatCoat API';
  documentationUrl = 'https://chatcoat.com/tools/n8n';
  properties: INodeProperties[] = [
    { displayName: 'API Key', name: 'apiKey', type: 'string', typeOptions: { password: true }, default: '', required: true,
      description: 'Generate in ChatCoat under Tools > n8n > Inbound API Keys' },
    { displayName: 'Base URL', name: 'baseUrl', type: 'string', default: 'https://api.chatcoat.com', required: true },
  ];
}
