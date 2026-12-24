// Minimal local type declarations for the n8n-workflow interfaces this
// package uses. The real n8n-workflow package is type-only here (every
// import is `import type`), but installing it pulls native dependencies
// (isolated-vm) that fail to build in CI. n8n provides the real
// implementation at runtime.
declare module 'n8n-workflow' {
  export interface INodeProperties {
    displayName: string;
    name: string;
    type: string;
    default: unknown;
    required?: boolean;
    description?: string;
    noDataExpression?: boolean;
    typeOptions?: { password?: boolean };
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
    credentials?: Array<{ name: string; required?: boolean }>;
    properties: INodeProperties[];
  }

  export interface INodeExecutionData {
    json: Record<string, unknown>;
  }

  interface INodeHelpers {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    httpRequest(options: Record<string, unknown>): Promise<any>;
    returnJsonArray(data: unknown): INodeExecutionData[];
  }

  export interface IExecuteFunctions {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    getCredentials(name: string): Promise<Record<string, any>>;
    getNodeParameter(name: string, index: number): unknown;
    getInputData(): INodeExecutionData[];
    continueOnFail(): boolean;
    helpers: INodeHelpers;
  }

  export interface IPollFunctions {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    getCredentials(name: string): Promise<Record<string, any>>;
    getWorkflowStaticData(type: string): Record<string, unknown>;
    getMode(): string;
    helpers: INodeHelpers;
  }

  export interface INodeType {
    description: INodeTypeDescription;
    execute?(this: IExecuteFunctions): Promise<INodeExecutionData[][]>;
    poll?(this: IPollFunctions): Promise<INodeExecutionData[][] | null>;
  }

  export interface ICredentialType {
    name: string;
    displayName: string;
    documentationUrl?: string;
    properties: INodeProperties[];
  }
}
