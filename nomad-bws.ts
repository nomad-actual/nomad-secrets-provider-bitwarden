#!/usr/bin/env node
import * as fs from 'fs';
import * as path from 'path';
import { BitwardenClient, type ClientSettings, DeviceType } from '@bitwarden/sdk-napi';

interface FetchResponse {
  result: Record<string, string>;
  error?: string;
}

interface BitwardenConfig {
  projectId: string;
  appId: string;
  token: string;
  apiUrl?: string;
  stateFile?: string;
}

const operation = process.argv[2];

if (!operation) {
  console.error('Usage: bws-nomad <fingerprint|fetch> [path]');
  process.exit(1);
}

async function main() {
  try {
    if (operation === 'fingerprint') {
      console.log(JSON.stringify({ type: 'secrets', version: '0.1.0' }));
      process.exit(0);
    }

    if (operation === 'fetch') {
      const pathArg = process.argv[3];
      if (!pathArg) {
        const response = { result: {}, error: 'Missing secret path argument' };
        console.log(JSON.stringify(response));
        process.exit(1);
      }

      const response = await fetch(pathArg);
      console.log(JSON.stringify(response));

      if (response.error) {
        process.exit(1);
      }

      process.exit(0);
    }

    console.error(`Unknown operation: ${operation}`);
    process.exit(1);
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.log(JSON.stringify({ result: {}, error: errorMessage }));
    process.exit(1);
  }
}

async function createBitwardenClient(config: BitwardenConfig) {
  const settings: ClientSettings = {
    apiUrl: config.apiUrl || 'https://api.bitwarden.com',
    identityUrl: 'https://identity.bitwarden.com',
    userAgent: 'Nomad Bitwarden Provider',
    deviceType: DeviceType.SDK,
  };

  const client = new BitwardenClient(settings, 3);

  // Ensure state directory exists with correct permissions
  const statePath = config.stateFile || '';
  const stateDir = path.dirname(statePath);

  try {
    if (!fs.existsSync(stateDir)) {
      fs.mkdirSync(stateDir, { recursive: true, mode: 0o700 });
    }
    
    // Login using access token
    await client.auth().loginAccessToken(config.token, statePath || undefined);
  } catch (error) {
    throw new Error(`Failed to initialize Bitwarden client: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }

  return client;
}

async function fetch(secretName: string): Promise<FetchResponse> {
  const projectId = process.env.BITWARDEN_PROJECT_ID;
  const appId = process.env.BITWARDEN_ORG_ID;
  const token = process.env.BITWARDEN_MACHINE_ACCESS_TOKEN;
  const apiUrl = process.env.BITWARDEN_API_URL;
  const stateFile = process.env.BITWARDEN_STATE_FILE;

  if (!projectId || !appId || !token) {
    return {
      result: {},
      error: 'Missing required environment variables: BITWARDEN_PROJECT_ID, BITWARDEN_ORG_ID, BITWARDEN_MACHINE_ACCESS_TOKEN',
    };
  }

  try {
    const client = await createBitwardenClient({
      projectId,
      appId,
      token,
      apiUrl,
      stateFile,
    });

    // Fetch secret by name
    // Note: Adjust 'get' method based on actual SDK implementation
    const secret = await client.secrets().get(secretName);

    if (!secret || !secret.value) {
      return {
        result: {},
        error: `Secret '${secretName}' not found`,
      };
    }

    return {
      result: { [secretName]: secret.value },
    };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return {
      result: {},
      error: `Bitwarden API error: ${errorMessage}`,
    };
  }
}

main();
