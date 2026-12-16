export declare const OAUTH_STATE_FILE: string;
export declare function isAllowedRedirectUri(rawUri: string): boolean;
export declare function getProtectedResourceMetadata(origin: string): Record<string, unknown>;
export declare function getAuthorizationServerMetadata(origin: string): Record<string, unknown>;
export declare function registerOAuthClient(body?: Record<string, unknown>): Promise<Record<string, unknown>>;
export declare function validateAuthorizeRequest(params: Record<string, unknown>): Promise<any>;
export declare function renderAuthorizePage(validated: any, errorMessage?: string): string;
export declare function issueAuthorizationCode(validated: any, passcode: string, approvedScopes: string | string[]): Promise<string>;
export declare function exchangeOAuthToken(params?: Record<string, unknown>): Promise<Record<string, unknown>>;
export declare function verifyOAuthAccessTokenSync(authHeader?: string): {
  ok: boolean;
  reason?: string;
  clientId?: string;
  clientName?: string;
  scopes?: string[];
};
export declare function revokeTestClient(clientId: string): Promise<void>;
