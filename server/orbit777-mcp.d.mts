import type { Server } from '@modelcontextprotocol/sdk/server/index.js';

export declare const REMOTE_READ_TOOLS: Set<string>;
export declare const REMOTE_WRITE_TOOLS: Set<string>;

export declare function createOrbit777McpServer(opts?: {
  profile?: 'local' | 'remote';
  writeEnabled?: boolean;
  codeWriteEnabled?: boolean;
  actor?: string;
  transport?: string;
}): Server;

export declare function dispatchOrbit777Tool(
  name: string,
  args?: Record<string, unknown>,
  opts?: {
    profile?: 'local' | 'remote';
    writeEnabled?: boolean;
    codeWriteEnabled?: boolean;
    actor?: string;
    transport?: string;
  }
): Promise<any>;
