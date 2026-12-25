// Minimal local type declarations for the n8n-workflow interfaces this
// package uses. Installing the real n8n-workflow package pulls native
// dependencies (isolated-vm) that fail to build in CI. n8n provides the
// real implementation at runtime (peer dependency).
declare module 'n8n-workflow' {
  export const NodeConnectionTypes: { readonly Main: 'main' };

  export type JsonObject = Record<string, unknown>;

  export class NodeApiError extends Error {
    constructor(node: unknown, error: JsonObject);
  }

  export class NodeOperationError extends Error {
    constructor(node: unknown, message: string);
  }

  export interface INodeProperties {
    displayName: string;
    name: string;
    type: string;
    default: unknown;
    required?: boolean;
    description?: string;
    placeholder?: string;
    noDataExpression?: boolean;
    typeOptions?: { password?: boolean; minValue?: number; maxValue?: number };
    options?: Array<{
      name: string;
      value: string | number | boolean;
      action?: string;
      description?: string;
    }>;
    displayOptions?: { show?: Record<string, unknown[]>; hide?: Record<string, unknown[]> };
  }

  export interface INodeTypeDescription {
    displayName: string;
    name: string;
    icon?: string;
    group: string[];
    version: number;
    subtitle?: string;
    description: string;
    defaults: { name: string };
    inputs: string[];
    outputs: string[];
    polling?: boolean;
    usableAsTool?: boolean;
    webhooks?: Array<{
      name: string;
      httpMethod: string;
      responseMode?: string;
      path: string;
    }>;
    credentials?: Array<{ name: string; required?: boolean }>;
    properties: INodeProperties[];
  }

  export interface INodeExecutionData {
    json: Record<string, unknown>;
    pairedItem?: { item: number };
  }

  interface INodeHelpers {
    httpRequestWithAuthentication(
      this: unknown,
      credentialsType: string,
      options: Record<string, unknown>,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    ): Promise<any>;
    returnJsonArray(data: unknown): INodeExecutionData[];
  }

  export interface IExecuteFunctions {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    getCredentials(name: string): Promise<Record<string, any>>;
    getNodeParameter(name: string, index: number): unknown;
    getInputData(): INodeExecutionData[];
    getNode(): unknown;
    continueOnFail(): boolean;
    helpers: INodeHelpers;
  }

  export interface IPollFunctions {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    getCredentials(name: string): Promise<Record<string, any>>;
    getNodeParameter(name: string, index?: number): unknown;
    getWorkflowStaticData(type: string): Record<string, unknown>;
    getMode(): string;
    helpers: INodeHelpers;
  }

  export interface IHookFunctions {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    getCredentials(name: string): Promise<Record<string, any>>;
    getNodeParameter(name: string, index?: number): unknown;
    getWorkflowStaticData(type: string): Record<string, unknown>;
    getNodeWebhookUrl(name: string): string;
    getNode(): unknown;
    helpers: INodeHelpers;
  }

  export interface IWebhookFunctions {
    getBodyData(): Record<string, unknown>;
    getHeaderData(): Record<string, unknown>;
    getNodeParameter(name: string, index?: number): unknown;
    getWorkflowStaticData(type: string): Record<string, unknown>;
    getRequestObject(): { rawBody?: Buffer } | undefined;
    helpers: INodeHelpers;
  }

  export interface IWebhookResponseData {
    workflowData?: INodeExecutionData[][];
    webhookResponse?: string;
    responseCode?: number;
  }

  export interface INodeType {
    description: INodeTypeDescription;
    execute?(this: IExecuteFunctions): Promise<INodeExecutionData[][]>;
    poll?(this: IPollFunctions): Promise<INodeExecutionData[][] | null>;
    webhook?(this: IWebhookFunctions): Promise<IWebhookResponseData>;
    webhookMethods?: {
      default: {
        checkExists(this: IHookFunctions): Promise<boolean>;
        create(this: IHookFunctions): Promise<boolean>;
        delete(this: IHookFunctions): Promise<boolean>;
      };
    };
  }

  export interface IAuthenticateGeneric {
    type: 'generic';
    properties: {
      headers?: Record<string, string>;
    };
  }

  export interface ICredentialTestRequest {
    request: {
      baseURL?: string;
      url: string;
      method: string;
    };
  }

  export interface ICredentialType {
    name: string;
    displayName: string;
    icon?: string;
    documentationUrl?: string;
    properties: INodeProperties[];
    authenticate?: IAuthenticateGeneric;
    test?: ICredentialTestRequest;
  }
}
