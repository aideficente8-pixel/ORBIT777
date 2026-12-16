import type { Server } from '@modelcontextprotocol/sdk/server/index.js';

export declare function createOrbit777McpServer(opts?: {
  writeEnabled?: boolean;
  codeWriteEnabled?: boolean;
}): Server;

export declare function dispatchOrbit777Tool(
  name: string,
  args?: Record<string, unknown>,
  opts?: { writeEnabled?: boolean; codeWriteEnabled?: boolean }
): Promise<any>;
