import type {
  IAuthenticateGeneric,
  ICredentialTestRequest,
  ICredentialType,
  INodeProperties,
} from 'n8n-workflow';

export class ChatCoatApi implements ICredentialType {
  name = 'chatCoatApi';
  displayName = 'ChatCoat API';
  icon = 'file:chatcoat.svg' as const;
  documentationUrl = 'https://chatcoat.com/tools/n8n';
  properties: INodeProperties[] = [
    { displayName: 'API Key', name: 'apiKey', type: 'string', typeOptions: { password: true }, default: '', required: true,
      description: 'Generate in ChatCoat under Tools > n8n > Inbound API Keys' },
    { displayName: 'Base URL', name: 'baseUrl', type: 'string', default: 'https://api.chatcoat.com', required: true },
  ];
  authenticate: IAuthenticateGeneric = {
    type: 'generic',
    properties: {
      headers: {
        Authorization: '=Bearer {{$credentials.apiKey}}',
        Accept: 'application/json',
      },
    },
  };
  test: ICredentialTestRequest = {
    request: {
      baseURL: '={{$credentials.baseUrl}}',
      url: '/api/leads',
      method: 'GET',
    },
  };
}
